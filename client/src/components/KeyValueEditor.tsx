import type { KeyValueRow } from "@/types";
import { uid } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type KeyValueEditorProps = {
  rows: KeyValueRow[];
  onChange: (rows: KeyValueRow[]) => void;
  keyPlaceholder?: string;
  valuePlaceholder?: string;
};

export function KeyValueEditor({
  rows,
  onChange,
  keyPlaceholder = "Key",
  valuePlaceholder = "Value"
}: KeyValueEditorProps) {
  function addRow() {
    onChange([
      ...rows,
      {
        id: uid(),
        key: "",
        value: "",
        enabled: true
      }
    ]);
  }

  function updateRow(id: string, patch: Partial<KeyValueRow>) {
    onChange(rows.map((row) => (row.id === id ? { ...row, ...patch } : row)));
  }

  function removeRow(id: string) {
    onChange(rows.filter((row) => row.id !== id));
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-[44px_1fr_1fr_80px] gap-2 text-xs font-medium uppercase tracking-wide text-zinc-500">
        <span>On</span>
        <span>Key</span>
        <span>Value</span>
        <span />
      </div>

      {rows.length === 0 ? (
        <div className="rounded-lg border border-dashed border-zinc-800 p-4 text-sm text-zinc-500">
          No rows yet.
        </div>
      ) : (
        rows.map((row) => (
          <div
            key={row.id}
            className="grid grid-cols-[44px_1fr_1fr_80px] gap-2"
          >
            <label className="flex items-center justify-center rounded-lg border border-zinc-800 bg-zinc-950">
              <input
                type="checkbox"
                checked={row.enabled}
                onChange={(event) =>
                  updateRow(row.id, { enabled: event.target.checked })
                }
                className="h-4 w-4 accent-orange-500"
              />
            </label>

            <Input
              value={row.key}
              placeholder={keyPlaceholder}
              onChange={(event) => updateRow(row.id, { key: event.target.value })}
            />

            <Input
              value={row.value}
              placeholder={valuePlaceholder}
              onChange={(event) =>
                updateRow(row.id, { value: event.target.value })
              }
            />

            <Button
              type="button"
              variant="ghost"
              onClick={() => removeRow(row.id)}
            >
              Remove
            </Button>
          </div>
        ))
      )}

      <Button type="button" variant="outline" onClick={addRow}>
        Add row
      </Button>
    </div>
  );
}
