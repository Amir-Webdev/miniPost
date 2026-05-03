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
const ALLOW_INSECURE_LOCAL_TLS =
  process.env.ALLOW_INSECURE_LOCAL_TLS === "true";

if (ALLOW_INSECURE_LOCAL_TLS) {
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";
}

const ALLOWED_METHODS = new Set<HttpMethod>([
  "GET",
  "POST",
  "PUT",
  "PATCH",
  "DELETE",
]);

const BLOCKED_REQUEST_HEADERS = new Set([
  "host",
  "connection",
  "content-length",
  "transfer-encoding",
  "upgrade",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailer",
]);

app.use(
  cors({
    origin: CLIENT_ORIGIN,
  }),
);

app.use(express.json({ limit: "10mb" }));

app.get("/health", (_req: Request, res: Response) => {
  res.json({
    ok: true,
    service: "mini-postman-proxy",
    port: PORT,
    insecureLocalTls: ALLOW_INSECURE_LOCAL_TLS,
  });
});

app.post("/api/proxy", async (req: Request, res: Response) => {
  const payload = req.body as Partial<ProxyRequestPayload>;

  if (!payload.url || typeof payload.url !== "string") {
    return res.status(400).json({
      ok: false,
      error: "Request URL is required.",
    });
  }

  if (!payload.method || !ALLOWED_METHODS.has(payload.method)) {
    return res.status(400).json({
      ok: false,
      error: "Unsupported HTTP method.",
    });
  }

  let targetUrl: URL;

  try {
    targetUrl = new URL(payload.url);
  } catch {
    return res.status(400).json({
      ok: false,
      error:
        "Invalid URL. Use an absolute URL such as https://api.example.com/users.",
    });
  }

  if (!["http:", "https:"].includes(targetUrl.protocol)) {
    return res.status(400).json({
      ok: false,
      error: "Only http and https URLs are allowed.",
    });
  }

  for (const param of payload.params ?? []) {
    if (param.enabled && param.key.trim()) {
      targetUrl.searchParams.set(param.key.trim(), param.value);
    }
  }

  const headers = buildHeaders(
    payload.headers ?? [],
    payload.auth ?? { type: "none" },
  );

  const hasBody =
    payload.method !== "GET" &&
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
      redirect: "follow",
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
      sizeBytes: buffer.byteLength,
    });
  } catch (error) {
    clearTimeout(timeout);

    return res.status(getErrorStatus(error)).json({
      ok: false,
      error: getReadableProxyError(error, targetUrl),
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

    if (BLOCKED_REQUEST_HEADERS.has(key.toLowerCase())) {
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

function getErrorStatus(error: unknown): number {
  if (error instanceof Error && error.name === "AbortError") {
    return 504;
  }

  return 502;
}

function getReadableProxyError(error: unknown, targetUrl: URL): string {
  if (error instanceof Error && error.name === "AbortError") {
    return `Request timed out while calling ${targetUrl.origin}.`;
  }

  if (error instanceof Error) {
    const message = error.message;

    if (message.toLowerCase().includes("fetch failed")) {
      if (
        targetUrl.hostname === "localhost" ||
        targetUrl.hostname === "127.0.0.1"
      ) {
        return [
          `The proxy could not reach ${targetUrl.origin}.`,
          "Make sure the target API is running.",
          "If it is a local HTTPS API with a self-signed certificate, set ALLOW_INSECURE_LOCAL_TLS=true in server/.env and restart the app.",
        ].join(" ");
      }

      return `The proxy could not reach ${targetUrl.origin}. The server may be down, blocked, or rejecting the request.`;
    }

    return message;
  }

  return "Unknown proxy error.";
}

app.listen(PORT, () => {
  console.log(`Mini Postman proxy running on http://localhost:${PORT}`);

  if (ALLOW_INSECURE_LOCAL_TLS) {
    console.log(
      "Warning: insecure local TLS is enabled. Use this only for local development.",
    );
  }
});
