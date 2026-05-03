import type { HistoryItem, RequestConfig } from "@/types";
import { Button } from "@/components/ui/button";

type SidebarProps = {
  savedRequests: RequestConfig[];
  history: HistoryItem[];
  onLoadRequest: (request: RequestConfig) => void;
  onLoadHistoryItem: (historyItem: HistoryItem) => void;
  onDeleteSavedRequest: (id: string) => void;
  onClearHistory: () => void;
};

export function Sidebar({
  savedRequests,
  history,
  onLoadRequest,
  onLoadHistoryItem,
  onDeleteSavedRequest,
  onClearHistory
}: SidebarProps) {
  return (
    <aside className="flex h-screen w-80 shrink-0 flex-col border-r border-zinc-800 bg-zinc-950">
      <div className="border-b border-zinc-800 p-4">
        <h1 className="text-lg font-semibold text-white">Mini Postman</h1>
        <p className="mt-1 text-xs text-zinc-500">Personal API testing client</p>
      </div>

      <div className="flex-1 overflow-y-auto p-3">
        <SectionTitle title="Saved Requests" count={savedRequests.length} />

        <div className="mb-6 space-y-2">
          {savedRequests.length === 0 ? (
            <EmptyText text="No saved requests yet." />
          ) : (
            savedRequests.map((request) => (
              <button
                key={request.id}
                type="button"
                onClick={() => onLoadRequest(request)}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-900/40 p-3 text-left transition hover:bg-zinc-900"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm font-medium text-zinc-100">
                    {request.name || "Untitled Request"}
                  </span>
                  <span className="rounded bg-zinc-800 px-2 py-1 text-[10px] font-bold text-orange-400">
                    {request.method}
                  </span>
                </div>

                <p className="mt-1 truncate text-xs text-zinc-500">{request.url}</p>

                <div className="mt-3">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={(event) => {
                      event.stopPropagation();
                      onDeleteSavedRequest(request.id);
                    }}
                  >
                    Delete
                  </Button>
                </div>
              </button>
            ))
          )}
        </div>

        <div className="flex items-center justify-between">
          <SectionTitle title="History" count={history.length} />
          {history.length > 0 && (
            <Button type="button" size="sm" variant="ghost" onClick={onClearHistory}>
              Clear
            </Button>
          )}
        </div>

        <div className="space-y-2">
          {history.length === 0 ? (
            <EmptyText text="No requests sent yet." />
          ) : (
            history.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onLoadHistoryItem(item)}
                className="w-full rounded-lg border border-zinc-800 bg-zinc-900/30 p-3 text-left transition hover:bg-zinc-900"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded bg-zinc-800 px-2 py-1 text-[10px] font-bold text-zinc-300">
                    {item.method}
                  </span>
                  {item.responseStatus && (
                    <span className="text-xs text-zinc-400">
                      {item.responseStatus} · {item.durationMs}ms
                    </span>
                  )}
                </div>

                <p className="mt-2 truncate text-xs text-zinc-300">{item.url}</p>
                <p className="mt-1 text-[11px] text-zinc-600">
                  {new Date(item.sentAt).toLocaleString()}
                </p>
              </button>
            ))
          )}
        </div>
      </div>
    </aside>
  );
}

function SectionTitle({ title, count }: { title: string; count: number }) {
  return (
    <div className="mb-2 flex items-center gap-2">
      <h2 className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
        {title}
      </h2>
      <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-400">
        {count}
      </span>
    </div>
  );
}

function EmptyText({ text }: { text: string }) {
  return (
    <div className="rounded-lg border border-dashed border-zinc-800 p-3 text-xs text-zinc-600">
      {text}
    </div>
  );
}
