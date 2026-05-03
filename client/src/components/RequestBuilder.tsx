import { useState, type Dispatch, type SetStateAction } from "react";
import type { Environment, HttpMethod, RequestConfig } from "@/types";
import { isValidJson, tryFormatJson } from "@/lib/utils";
import { AuthPanel } from "@/components/AuthPanel";
import { EnvironmentEditor } from "@/components/EnvironmentEditor";
import { KeyValueEditor } from "@/components/KeyValueEditor";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Tabs } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";

type RequestBuilderProps = {
  request: RequestConfig;
  setRequest: Dispatch<SetStateAction<RequestConfig>>;
  environments: Environment[];
  selectedEnvironmentId: string;
  setSelectedEnvironmentId: (id: string) => void;
  setEnvironments: Dispatch<SetStateAction<Environment[]>>;
  onSend: () => void;
  onSave: () => void;
  onNew: () => void;
  loading: boolean;
};

export function RequestBuilder({
  request,
  setRequest,
  environments,
  selectedEnvironmentId,
  setSelectedEnvironmentId,
  setEnvironments,
  onSend,
  onSave,
  onNew,
  loading
}: RequestBuilderProps) {
  const [activeTab, setActiveTab] = useState("params");
  const [bodyError, setBodyError] = useState<string | null>(null);

  const selectedEnvironment =
    environments.find((environment) => environment.id === selectedEnvironmentId) ??
    environments[0];

  function updateRequest(patch: Partial<RequestConfig>) {
    setRequest((previous) => ({
      ...previous,
      ...patch,
      updatedAt: new Date().toISOString()
    }));
  }

  function formatBody() {
    if (!request.body.trim()) {
      updateRequest({ body: "{\n  \n}" });
      setBodyError(null);
      return;
    }

    if (!isValidJson(request.body)) {
      setBodyError("Invalid JSON. Fix the body before formatting.");
      return;
    }

    updateRequest({
      body: tryFormatJson(request.body)
    });

    setBodyError(null);
  }

  return (
    <Card>
      <CardContent className="space-y-4">
        <div className="grid gap-3 lg:grid-cols-[1fr_auto_auto]">
          <Input
            value={request.name}
            placeholder="Request name, e.g. Login"
            onChange={(event) => updateRequest({ name: event.target.value })}
          />

          <Button type="button" variant="outline" onClick={onNew}>
            New
          </Button>

          <Button type="button" variant="secondary" onClick={onSave}>
            Save
          </Button>
        </div>

        <div className="grid gap-3 lg:grid-cols-[130px_1fr_auto]">
          <Select
            value={request.method}
            onChange={(event) =>
              updateRequest({ method: event.target.value as HttpMethod })
            }
          >
            <option value="GET">GET</option>
            <option value="POST">POST</option>
            <option value="PUT">PUT</option>
            <option value="PATCH">PATCH</option>
            <option value="DELETE">DELETE</option>
          </Select>

          <Input
            value={request.url}
            placeholder="{{baseUrl}}/api/users"
            onChange={(event) => updateRequest({ url: event.target.value })}
          />

          <Button type="button" onClick={onSend} disabled={loading}>
            {loading ? "Sending..." : "Send"}
          </Button>
        </div>

        <Tabs
          value={activeTab}
          onValueChange={setActiveTab}
          items={[
            {
              value: "params",
              label: "Params",
              content: (
                <KeyValueEditor
                  rows={request.params}
                  onChange={(params) => updateRequest({ params })}
                  keyPlaceholder="page"
                  valuePlaceholder="1"
                />
              )
            },
            {
              value: "headers",
              label: "Headers",
              content: (
                <KeyValueEditor
                  rows={request.headers}
                  onChange={(headers) => updateRequest({ headers })}
                  keyPlaceholder="Content-Type"
                  valuePlaceholder="application/json"
                />
              )
            },
            {
              value: "auth",
              label: "Auth",
              content: (
                <AuthPanel
                  auth={request.auth}
                  onChange={(auth) => updateRequest({ auth })}
                />
              )
            },
            {
              value: "body",
              label: "Body",
              content: (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-medium text-zinc-200">
                        JSON Body
                      </h3>
                      <p className="text-xs text-zinc-500">
                        Supported body format in version 1: JSON.
                      </p>
                    </div>

                    <Button type="button" variant="outline" onClick={formatBody}>
                      Format JSON
                    </Button>
                  </div>

                  {bodyError && (
                    <div className="rounded-lg border border-red-900 bg-red-950/50 p-3 text-sm text-red-300">
                      {bodyError}
                    </div>
                  )}

                  <Textarea
                    value={request.body}
                    placeholder={'{\n  "name": "Amir"\n}'}
                    onChange={(event) => {
                      updateRequest({ body: event.target.value });
                      setBodyError(null);
                    }}
                    className="min-h-64"
                  />
                </div>
              )
            },
            {
              value: "environment",
              label: "Environment",
              content: (
                <EnvironmentEditor
                  environments={environments}
                  selectedEnvironmentId={selectedEnvironment?.id ?? ""}
                  onSelectedEnvironmentIdChange={setSelectedEnvironmentId}
                  onEnvironmentsChange={setEnvironments}
                />
              )
            }
          ]}
        />
      </CardContent>
    </Card>
  );
}
