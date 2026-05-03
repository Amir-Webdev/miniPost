import "dotenv/config";
import express, { type Request, type Response } from "express";
import cors from "cors";

type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

type KeyValueRow = {
  id: string;
  key: string;
  value: string;
  enabled: boolean;
};

type AuthConfig = {
  type: "none" | "bearer" | "basic";
  token?: string;
  username?: string;
  password?: string;
};

type ProxyRequestPayload = {
  method: HttpMethod;
  url: string;
  params: KeyValueRow[];
  headers: KeyValueRow[];
  body?: string;
  bodyType: "json";
  auth: AuthConfig;
  timeoutMs?: number;
};

const app = express();

const PORT = Number(process.env.PORT ?? 4000);
const CLIENT_ORIGIN = process.env.CLIENT_ORIGIN ?? "http://localhost:5173";
const DEFAULT_TIMEOUT_MS = Number(process.env.REQUEST_TIMEOUT_MS ?? 30000);

const ALLOWED_METHODS = new Set<HttpMethod>([
  "GET",
  "POST",
  "PUT",
  "PATCH",
  "DELETE"
]);

app.use(
  cors({
    origin: CLIENT_ORIGIN
  })
);

app.use(express.json({ limit: "5mb" }));

app.get("/health", (_req: Request, res: Response) => {
  res.json({
    ok: true,
    service: "mini-postman-proxy"
  });
});

app.post("/api/proxy", async (req: Request, res: Response) => {
  const payload = req.body as Partial<ProxyRequestPayload>;

  if (!payload.url || typeof payload.url !== "string") {
    return res.status(400).json({
      ok: false,
      error: "Request URL is required."
    });
  }

  if (!payload.method || !ALLOWED_METHODS.has(payload.method)) {
    return res.status(400).json({
      ok: false,
      error: "Unsupported HTTP method."
    });
  }

  let targetUrl: URL;

  try {
    targetUrl = new URL(payload.url);
  } catch {
    return res.status(400).json({
      ok: false,
      error: "Invalid URL. Use an absolute URL such as https://api.example.com/users."
    });
  }

  if (!["http:", "https:"].includes(targetUrl.protocol)) {
    return res.status(400).json({
      ok: false,
      error: "Only http and https URLs are allowed."
    });
  }

  for (const param of payload.params ?? []) {
    if (param.enabled && param.key.trim()) {
      targetUrl.searchParams.set(param.key.trim(), param.value);
    }
  }

  const headers = buildHeaders(payload.headers ?? [], payload.auth ?? { type: "none" });

  const hasBody =
    !["GET"].includes(payload.method) &&
    typeof payload.body === "string" &&
    payload.body.trim().length > 0;

  if (hasBody && !headers.has("content-type")) {
    headers.set("content-type", "application/json");
  }

  const timeoutMs = clampTimeout(payload.timeoutMs ?? DEFAULT_TIMEOUT_MS);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  const startedAt = Date.now();

  try {
    const upstreamResponse = await fetch(targetUrl.toString(), {
      method: payload.method,
      headers,
      body: hasBody ? payload.body : undefined,
      signal: controller.signal,
      redirect: "follow"
    });

    const arrayBuffer = await upstreamResponse.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const responseBody = buffer.toString("utf8");

    clearTimeout(timeout);

    return res.json({
      ok: true,
      status: upstreamResponse.status,
      statusText: upstreamResponse.statusText,
      headers: Object.fromEntries(upstreamResponse.headers.entries()),
      body: responseBody,
      contentType: upstreamResponse.headers.get("content-type") ?? "",
      durationMs: Date.now() - startedAt,
      sizeBytes: buffer.byteLength
    });
  } catch (error) {
    clearTimeout(timeout);

    const isAbort =
      error instanceof Error && error.name.toLowerCase().includes("abort");

    return res.status(isAbort ? 504 : 502).json({
      ok: false,
      error: isAbort
        ? `Request timed out after ${timeoutMs}ms.`
        : error instanceof Error
          ? error.message
          : "Unknown proxy error."
    });
  }
});

function buildHeaders(rows: KeyValueRow[], auth: AuthConfig): Headers {
  const headers = new Headers();

  for (const row of rows) {
    const key = row.key.trim();

    if (!row.enabled || !key) {
      continue;
    }

    headers.set(key, row.value);
  }

  if (auth.type === "bearer" && auth.token?.trim()) {
    headers.set("authorization", `Bearer ${auth.token.trim()}`);
  }

  if (auth.type === "basic" && auth.username) {
    const rawValue = `${auth.username}:${auth.password ?? ""}`;
    const encodedValue = Buffer.from(rawValue).toString("base64");
    headers.set("authorization", `Basic ${encodedValue}`);
  }

  return headers;
}

function clampTimeout(timeoutMs: number): number {
  if (!Number.isFinite(timeoutMs)) {
    return DEFAULT_TIMEOUT_MS;
  }

  return Math.min(Math.max(timeoutMs, 1000), 120000);
}

app.listen(PORT, () => {
  console.log(`Mini Postman proxy running on http://localhost:${PORT}`);
});
