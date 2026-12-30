import * as calculations from "./calculations.js";
import { diff, type State } from "./domain";
type Panel = { state: State; revision: number };
async function request<T = any>(path: string, method = "GET", body?: unknown) {
  const response = await fetch(path, {
    method,
    headers: body === undefined ? {} : { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });
  const data: any = await response.json();
  if (!response.ok) throw new Error(data.error || "Falha de comunicação");
  return data as T;
}
const api = {
  me: () => request("/api/me"),
  read: (): Promise<Panel | null> => request<Panel | null>("/api/panel"),
  initialize: (state: State) => request("/api/panel", "POST", state),
  save: (base: Panel, state: State): Promise<Panel> =>
    request<Panel>("/api/panel", "PATCH", {
      revision: base.revision,
      changes: diff(base.state, state),
    }),
  replace: (base: Panel, state: State): Promise<Panel> =>
    request<Panel>("/api/panel", "PUT", { revision: base.revision, state }),
  logout: () => request("/api/auth/sign-out", "POST", {}),
};
Object.assign(window, { collab: api, calculations });
