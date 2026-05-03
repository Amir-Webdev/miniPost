import type { AuthConfig } from "@/types";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";

type AuthPanelProps = {
  auth: AuthConfig;
  onChange: (auth: AuthConfig) => void;
};

export function AuthPanel({ auth, onChange }: AuthPanelProps) {
  return (
    <div className="space-y-4">
      <div className="max-w-xs">
        <label className="mb-2 block text-sm font-medium text-zinc-300">
          Auth type
        </label>
        <Select
          value={auth.type}
          onChange={(event) =>
            onChange({
              type: event.target.value as AuthConfig["type"]
            })
          }
          className="w-full"
        >
          <option value="none">No Auth</option>
          <option value="bearer">Bearer Token</option>
          <option value="basic">Basic Auth</option>
        </Select>
      </div>

      {auth.type === "bearer" && (
        <div>
          <label className="mb-2 block text-sm font-medium text-zinc-300">
            Bearer token
          </label>
          <Input
            value={auth.token ?? ""}
            type="password"
            placeholder="{{token}} or raw token"
            onChange={(event) =>
              onChange({
                ...auth,
                token: event.target.value
              })
            }
          />
          <p className="mt-2 text-xs text-zinc-500">
            The token is stored only in your browser localStorage if you save this
            request.
          </p>
        </div>
      )}

      {auth.type === "basic" && (
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label className="mb-2 block text-sm font-medium text-zinc-300">
              Username
            </label>
            <Input
              value={auth.username ?? ""}
              placeholder="{{username}} or raw username"
              onChange={(event) =>
                onChange({
                  ...auth,
                  username: event.target.value
                })
              }
            />
          </div>

          <div>
            <label className="mb-2 block text-sm font-medium text-zinc-300">
              Password
            </label>
            <Input
              value={auth.password ?? ""}
              type="password"
              placeholder="{{password}} or raw password"
              onChange={(event) =>
                onChange({
                  ...auth,
                  password: event.target.value
                })
              }
            />
          </div>
        </div>
      )}
    </div>
  );
}
