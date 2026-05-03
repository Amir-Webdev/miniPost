import type { AuthConfig, Environment, KeyValueRow } from "@/types";

export function resolveTemplate(input: string, environment?: Environment): string {
  if (!environment) return input;

  const values = new Map<string, string>();

  for (const variable of environment.variables) {
    if (variable.enabled && variable.key.trim()) {
      values.set(variable.key.trim(), variable.value);
    }
  }

  return input.replace(/\{\{\s*([a-zA-Z0-9_.-]+)\s*\}\}/g, (match, name) => {
    return values.get(name) ?? match;
  });
}

export function resolveRows(
  rows: KeyValueRow[],
  environment?: Environment
): KeyValueRow[] {
  return rows.map((row) => ({
    ...row,
    key: resolveTemplate(row.key, environment),
    value: resolveTemplate(row.value, environment)
  }));
}

export function resolveAuth(auth: AuthConfig, environment?: Environment): AuthConfig {
  return {
    ...auth,
    token: auth.token ? resolveTemplate(auth.token, environment) : auth.token,
    username: auth.username
      ? resolveTemplate(auth.username, environment)
      : auth.username,
    password: auth.password
      ? resolveTemplate(auth.password, environment)
      : auth.password
  };
}
