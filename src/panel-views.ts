/** Top-level fields are also the change domains emitted by the panel. */
const layout = ["menu", "meta", "team", "roles"] as const;
const finance = [
  "cats",
  "lots",
  "prac",
  "crm",
  "sp",
  "otherRev",
  "occ",
  "ambCfg",
  "amb",
  "costs",
  "cash",
  "fees",
] as const;
const marketing = [...finance, "tasks", "mkt"] as const;
const alertFields = ["traffic", "pend", "risks"] as const;
type MetricGroup = "none" | "crm" | "sponsor" | "occupancy" | "finance" | "marketing";
function view(metrics: MetricGroup, fields: readonly string[]) {
  return { metrics, fields: [...new Set([...layout, ...fields])] } as const;
}
/** Explicit allowlist: no request-supplied projection paths are accepted. */
export const panelViews = {
  "visao-geral": view("marketing", [...marketing, "hist", ...alertFields]),
  estrategia: view("none", ["strategy"]),
  financeiro: view("finance", [...finance, "vastoAlt"]),
  simulador: view("marketing", [...marketing, "sim", "scens"]),
  caixa: view("finance", finance),
  precificacao: view("occupancy", [
    "cats",
    "lots",
    "prac",
    "crm",
    "sp",
    "occ",
    "ambCfg",
    "amb",
    "pracInfo",
  ]),
  crm: view("crm", [
    "cats",
    "lots",
    "prac",
    "crm",
    "amb",
    "ambCfg",
    "fees",
    "occ",
    "channels",
    "checkout",
    "bsLeads",
  ]),
  patrocinadores: view("sponsor", ["sp", "otherRev", "costs", "spProfiles", "decisions"]),
  embaixadores: view("occupancy", ["cats", "lots", "prac", "crm", "sp", "occ", "ambCfg", "amb"]),
  marketing: view("marketing", [...marketing, "traffic", "creatives", "phases", "channels"]),
  calendario: view("none", ["posts"]),
  funil: view("none", ["crm", "lots", "bsLeads", "bowtie", "funnels"]),
  tarefas: view("none", ["tasks", "frentes", "raci"]),
  operacao: view("none", ["ops", "suppliers", "contracts"]),
  ecossistema: view("finance", [...finance, "eco"]),
  riscos: view("finance", [...finance, ...alertFields]),
  decisoes: view("none", ["decisions"]),
  barberscore: view("none", ["bsq", "bsText", "bs"]),
  inteligencia: view("none", ["intel", "interviews"]),
  indicadores: view("marketing", [...marketing, "traffic", "kpis", "weekly"]),
} as const;
export type PanelRoute = keyof typeof panelViews;
export type UpdatePolicy = "live" | "manual" | "entry";
/** A route owns its update policy; tab changes do not reload it. */
export const panelUpdatePolicy: Record<PanelRoute, UpdatePolicy> = {
  "visao-geral": "manual",
  estrategia: "entry",
  financeiro: "live",
  simulador: "manual",
  caixa: "manual",
  precificacao: "manual",
  crm: "live",
  patrocinadores: "live",
  embaixadores: "manual",
  marketing: "manual",
  calendario: "entry",
  funil: "manual",
  tarefas: "live",
  operacao: "manual",
  ecossistema: "manual",
  riscos: "manual",
  decisoes: "entry",
  barberscore: "entry",
  inteligencia: "manual",
  indicadores: "manual",
};
export function isPanelRoute(value: string): value is PanelRoute {
  return Object.hasOwn(panelViews, value);
}
function getView(route: PanelRoute) {
  if (!isPanelRoute(route)) throw new Error(`Unknown panel route: ${route}`);
  return panelViews[route];
}
export function mongoViewProjection(route: PanelRoute): Record<string, 0 | 1> {
  return Object.fromEntries([
    ["_id", 0],
    ["revision", 1],
    ...getView(route).fields.map((field) => [`state.${field}`, 1] as const),
  ]);
}
export function projectViewState(
  route: PanelRoute,
  state: Record<string, unknown>,
): Record<string, unknown> {
  return Object.fromEntries(
    getView(route)
      .fields.filter((field) => Object.hasOwn(state, field))
      .map((field) => [field, structuredClone(state[field])]),
  );
}
export function viewInvalidated(route: PanelRoute, domains: readonly string[]): boolean {
  const fields: readonly string[] = getView(route).fields;
  // Every successful patch can update the daily history point.
  return (
    domains.includes("*") ||
    (route === "visao-geral" && domains.length > 0) ||
    domains.some((domain) => fields.includes(domain))
  );
}
