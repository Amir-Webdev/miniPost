import { useState } from "react";
import type { ProxyResponse } from "@/types";
import { formatBytes, tryFormatJson } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Tabs } from "@/components/ui/tabs";

type ResponseViewerProps = {
  response: ProxyResponse | null;
  error: string | null;
};

export function ResponseViewer({ response, error }: ResponseViewerProps) {
  const [activeTab, setActiveTab] = useState("body");

  async function copyBody() {
    if (!response) return;
    await navigator.clipboard.writeText(response.body);
  }

  if (error) {
    return (
      <Card>
        <CardHeader>
          <h2 className="font-semibold text-white">Response</h2>
        </CardHeader>
        <CardContent>
          <div className="rounded-lg border border-red-900 bg-red-950/50 p-4 text-sm text-red-300">
            {error}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (!response) {
    return (
      <Card>
        <CardHeader>
          <h2 className="font-semibold text-white">Response</h2>
        </CardHeader>
        <CardContent>
          <div className="rounded-lg border border-dashed border-zinc-800 p-8 text-center text-sm text-zinc-500">
            Send a request to see the response here.
          </div>
        </CardContent>
      </Card>
    );
  }

  const formattedBody = tryFormatJson(response.body);
  const isSuccess = response.status >= 200 && response.status < 300;

  return (
    <Card>
      <CardHeader className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h2 className="font-semibold text-white">Response</h2>
          <div className="mt-2 flex flex-wrap gap-2 text-xs">
            <span
              className={
                isSuccess
                  ? "rounded bg-emerald-950 px-2 py-1 text-emerald-300"
                  : "rounded bg-orange-950 px-2 py-1 text-orange-300"
              }
            >
              {response.status} {response.statusText}
            </span>
            <span className="rounded bg-zinc-800 px-2 py-1 text-zinc-300">
              {response.durationMs}ms
            </span>
            <span className="rounded bg-zinc-800 px-2 py-1 text-zinc-300">
              {formatBytes(response.sizeBytes)}
            </span>
            {response.contentType && (
              <span className="rounded bg-zinc-800 px-2 py-1 text-zinc-300">
                {response.contentType}
              </span>
            )}
          </div>
        </div>

        <Button type="button" variant="outline" onClick={copyBody}>
          Copy body
        </Button>
      </CardHeader>

      <Tabs
        value={activeTab}
        onValueChange={setActiveTab}
        items={[
          {
            value: "body",
            label: "Body",
            content: (
              <pre className="max-h-[520px] overflow-auto rounded-lg bg-black p-4 font-mono text-sm leading-relaxed text-zinc-100">
                {formattedBody}
              </pre>
            ),
          },
          {
            value: "headers",
            label: "Headers",
            content: (
              <div className="overflow-auto rounded-lg border border-zinc-800">
                <table className="w-full text-left text-sm">
                  <thead className="bg-zinc-900 text-xs uppercase text-zinc-500">
                    <tr>
                      <th className="w-1/3 px-3 py-2">Header</th>
                      <th className="px-3 py-2">Value</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(response.headers).map(([key, value]) => (
                      <tr key={key} className="border-t border-zinc-800">
                        <td className="px-3 py-2 font-mono text-zinc-300">
                          {key}
                        </td>
                        <td className="px-3 py-2 font-mono text-zinc-400">
                          {value}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ),
          },
        ]}
      />
    </Card>
  );
}
