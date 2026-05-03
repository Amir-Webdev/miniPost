export type HttpMethod = "GET" | "POST" | "PUT" | "PATCH" | "DELETE";

export type KeyValueRow = {
  id: string;
  key: string;
  value: string;
  enabled: boolean;
};

export type AuthConfig = {
  type: "none" | "bearer" | "basic";
  token?: string;
  username?: string;
  password?: string;
};

export type Environment = {
  id: string;
  name: string;
  variables: KeyValueRow[];
};

export type RequestConfig = {
  id: string;
  name: string;
  method: HttpMethod;
  url: string;
  params: KeyValueRow[];
  headers: KeyValueRow[];
  bodyType: "json";
  body: string;
  auth: AuthConfig;
  createdAt: string;
  updatedAt: string;
};

export type HistoryItem = RequestConfig & {
  sentAt: string;
  responseStatus?: number;
  durationMs?: number;
};

export type ProxyResponse = {
  ok: boolean;
  status: number;
  statusText: string;
  headers: Record<string, string>;
  body: string;
  contentType: string;
  durationMs: number;
  sizeBytes: number;
  error?: string;
};
