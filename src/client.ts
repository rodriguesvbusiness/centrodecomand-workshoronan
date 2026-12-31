import type { NewUser, UserList } from "./users";
import type { ProfileChange } from "./profiles";
import { diff, type State } from "./changes";
import type { PanelRoute } from "./panel-views";
import type { PanelHeader } from "./panel-schema";
export type MenuItem = PanelHeader["menu"][number];
export type PanelState = State &
  Omit<PanelHeader, "hist"> & {
    hist?: PanelHeader["hist"];
    meta: PanelHeader["meta"] & { dateStatus?: string };
    team: { name: string }[];
    roles: string[];
  };
export type Identity = { user: string; admin: boolean };
export type Panel = { state: PanelState; revision: number };
async function request<T = unknown>(
  path: string,
  method = "GET",
  body?: unknown,
) {
  const response = await fetch(path, {
    method,
    headers: body === undefined ? {} : { "content-type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
  });
  const data = (await response.json()) as { error?: string } | null;
  if (!response.ok) throw new Error(data?.error || "Falha de comunicação");
  return data as T;
}
export const api = {
  listUsers: () => request<UserList>("/api/users"),
  createUser: (data: NewUser) => request<UserList>("/api/users", "POST", data),
  changeProfile: (data: ProfileChange) => request<UserList | null>("/api/users", "PATCH", data),
  me: () => request<Identity>("/api/me"),
  read: (): Promise<Panel | null> => request<Panel | null>("/api/panel"),
  readView: (route: PanelRoute): Promise<Panel | null> =>
    request<Panel | null>("/api/panel/views/" + route),
  initialize: (state: State) => request("/api/panel", "POST", state),
  save: (base: Panel, state: State, route: PanelRoute): Promise<Panel> =>
    request<Panel>("/api/panel", "PATCH", {
      revision: base.revision,
      route,
      changes: diff(base.state, state),
    }),
  replace: (base: Panel, state: State): Promise<Panel> =>
    request<Panel>("/api/panel", "PUT", { revision: base.revision, state }),
  logout: () => request("/api/auth/sign-out", "POST", {}),
};
export type PanelApi = typeof api;
