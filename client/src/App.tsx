import { useState } from "react";
import type {
  Environment,
  HistoryItem,
  ProxyResponse,
  RequestConfig,
} from "@/types";
import { resolveAuth, resolveRows, resolveTemplate } from "@/lib/environment";
import { uid } from "@/lib/utils";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { RequestBuilder } from "@/components/RequestBuilder";
import { ResponseViewer } from "@/components/ResponseViewer";
import { Sidebar } from "@/components/Sidebar";

const HISTORY_LIMIT = 50;

function createEmptyRequest(): RequestConfig {
  const now = new Date().toISOString();

  return {
    id: uid(),
    name: "",
    method: "GET",
    url: "{{baseUrl}}",
    params: [],
    headers: [
      {
        id: uid(),
        key: "Accept",
        value: "application/json",
        enabled: true,
      },
    ],
    bodyType: "json",
    body: "",
    auth: {
      type: "none",
    },
    createdAt: now,
    updatedAt: now,
  };
}

function createDefaultEnvironment(): Environment {
  return {
    id: uid(),
    name: "Local",
    variables: [
      {
        id: uid(),
        key: "baseUrl",
        value: "https://jsonplaceholder.typicode.com",
        enabled: true,
      },
    ],
  };
}

export default function App() {
  const [savedRequests, setSavedRequests] = useLocalStorage<RequestConfig[]>(
    "mini-postman.saved-requests",
    [],
  );

  const [history, setHistory] = useLocalStorage<HistoryItem[]>(
    "mini-postman.history",
    [],
  );

  const [environments, setEnvironments] = useLocalStorage<Environment[]>(
    "mini-postman.environments",
    [createDefaultEnvironment()],
  );

  const [selectedEnvironmentId, setSelectedEnvironmentId] =
    useLocalStorage<string>(
      "mini-postman.selected-environment-id",
      environments[0]?.id ?? "",
    );

  const [request, setRequest] = useLocalStorage<RequestConfig>(
    "mini-postman.current-request",
    createEmptyRequest(),
  );

  const [response, setResponse] = useLocalStorage<ProxyResponse | null>(
    "mini-postman.last-response",
    null,
  );

  const [error, setError] = useLocalStorage<string | null>(
    "mini-postman.last-error",
    null,
  );

  const [loading, setLoading] = useState(false);

  const selectedEnvironment =
    environments.find(
      (environment) => environment.id === selectedEnvironmentId,
    ) ?? environments[0];

  function newRequest() {
    setRequest(createEmptyRequest());
    setResponse(null);
    setError(null);
  }

  function saveRequest() {
    const now = new Date().toISOString();

    const normalizedRequest: RequestConfig = {
      ...request,
      name: request.name.trim() || `${request.method} ${request.url}`,
      updatedAt: now,
    };

    setRequest(normalizedRequest);

    setSavedRequests((previous) => {
      const exists = previous.some((item) => item.id === normalizedRequest.id);

      if (exists) {
        return previous.map((item) =>
          item.id === normalizedRequest.id ? normalizedRequest : item,
        );
      }

      return [normalizedRequest, ...previous];
    });
  }

  function deleteSavedRequest(id: string) {
    setSavedRequests((previous) => previous.filter((item) => item.id !== id));
  }

  function loadSavedRequest(savedRequest: RequestConfig) {
    setRequest(savedRequest);
    setResponse(null);
    setError(null);
  }

  function loadHistoryItem(item: HistoryItem) {
    const loadedRequest: RequestConfig = {
      ...item,
      id: uid(),
      updatedAt: new Date().toISOString(),
    };

    setRequest(loadedRequest);
    setResponse(null);
    setError(null);
  }

  async function checkProxyHealth() {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 3000);

    try {
      const healthResponse = await fetch("/health", {
        signal: controller.signal,
      });

      window.clearTimeout(timeout);

      if (!healthResponse.ok) {
        throw new Error("Proxy health check failed.");
      }

      return true;
    } catch {
      window.clearTimeout(timeout);
      return false;
    }
  }

  async function sendRequest() {
    setLoading(true);
    setError(null);
    setResponse(null);

    const resolvedUrl = resolveTemplate(request.url, selectedEnvironment);
    const resolvedBody = resolveTemplate(request.body, selectedEnvironment);

    if (!resolvedUrl.trim()) {
      setLoading(false);
      setError("Request URL is required.");
      return;
    }

    try {
      const parsedUrl = new URL(resolvedUrl);

      if (!["http:", "https:"].includes(parsedUrl.protocol)) {
        throw new Error("Only http and https URLs are supported.");
      }
    } catch {
      setLoading(false);
      setError(
        "Invalid URL. Use an absolute URL, for example {{baseUrl}}/posts or https://api.example.com/users.",
      );
      return;
    }

    if (request.body.trim() && request.method !== "GET") {
      try {
        JSON.parse(resolvedBody);
      } catch {
        setLoading(false);
        setError("Invalid JSON body. Fix the body before sending the request.");
        return;
      }
    }

    const proxyIsHealthy = await checkProxyHealth();

    if (!proxyIsHealthy) {
      setLoading(false);
      setError(
        "The local proxy server is not reachable. Make sure the backend is running with npm run dev and that http://localhost:4000/health works.",
      );
      return;
    }

    try {
      const proxyResponse = await fetch("/api/proxy", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          method: request.method,
          url: resolvedUrl,
          params: resolveRows(request.params, selectedEnvironment),
          headers: resolveRows(request.headers, selectedEnvironment),
          body: request.method === "GET" ? "" : resolvedBody,
          bodyType: request.bodyType,
          auth: resolveAuth(request.auth, selectedEnvironment),
        }),
      });

      let data: ProxyResponse & { error?: string };

      try {
        data = await proxyResponse.json();
      } catch {
        const rawText = await proxyResponse.text();

        throw new Error(
          rawText ||
            "The proxy returned a non-JSON response. Check the server terminal for errors.",
        );
      }

      if (!proxyResponse.ok || !data.ok) {
        setError(data.error ?? "Proxy request failed.");
        return;
      }

      setResponse(data);

      const now = new Date().toISOString();

      const historyItem: HistoryItem = {
        ...request,
        id: uid(),
        name: request.name.trim() || `${request.method} ${request.url}`,
        sentAt: now,
        responseStatus: data.status,
        durationMs: data.durationMs,
      };

      setHistory((previous) =>
        [historyItem, ...previous].slice(0, HISTORY_LIMIT),
      );
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unknown request error.",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen bg-zinc-950 text-zinc-100">
      <Sidebar
        savedRequests={savedRequests}
        history={history}
        onLoadRequest={loadSavedRequest}
        onLoadHistoryItem={loadHistoryItem}
        onDeleteSavedRequest={deleteSavedRequest}
        onClearHistory={() => setHistory([])}
      />

      <main className="h-screen flex-1 overflow-y-auto">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 p-4">
          <div className="flex flex-col justify-between gap-2 rounded-xl border border-zinc-800 bg-zinc-900/50 p-4 lg:flex-row lg:items-center">
            <div>
              <h2 className="text-xl font-semibold text-white">
                API Workspace
              </h2>
              <p className="text-sm text-zinc-500">
                Active environment:{" "}
                <span className="text-zinc-300">
                  {selectedEnvironment?.name ?? "None"}
                </span>
              </p>
            </div>

            <div className="rounded-lg border border-zinc-800 bg-zinc-950 px-3 py-2 text-xs text-zinc-500">
              Proxy: <span className="text-emerald-400">/api/proxy</span>
            </div>
          </div>

          <RequestBuilder
            request={request}
            setRequest={setRequest}
            environments={environments}
            selectedEnvironmentId={selectedEnvironment?.id ?? ""}
            setSelectedEnvironmentId={setSelectedEnvironmentId}
            setEnvironments={setEnvironments}
            onSend={sendRequest}
            onSave={saveRequest}
            onNew={newRequest}
            loading={loading}
          />

          <ResponseViewer response={response} error={error} />
        </div>
      </main>
    </div>
  );
}
