import { expect, test } from "bun:test";
import { seed } from "../web/data/seed";
import { merge } from "../web/data/migrate";
import { modules } from "../web/routes";
import { alerts, type AlertFields, type AlertMetrics } from "../web/shared/alerts";
import { compute } from "../src/calculations";
import { calculateViewMetrics } from "../src/view-metrics";
import {
  isPanelRoute,
  mongoViewProjection,
  panelViews,
  panelUpdatePolicy,
  projectViewState,
  viewInvalidated,
  type PanelRoute,
} from "../src/panel-views";

const state = merge(seed()) as Record<string, unknown>;

test("catálogo corresponde às vinte rotas e projeções são inclusivas", () => {
  expect(Object.keys(panelViews).sort()).toEqual(modules.map((m) => m.id).sort());
  expect(modules).toHaveLength(20);
  for (const { id } of modules) {
    expect(isPanelRoute(id)).toBe(true);
    const route = id as PanelRoute;
    const projection = mongoViewProjection(route);
    expect(projection._id).toBe(0);
    expect(projection.revision).toBe(1);
    const partial = projectViewState(route, state);
    for (const key of panelViews[route].fields) {
      expect(Object.hasOwn(state, key)).toBe(true);
      expect(partial[key]).toEqual(state[key]);
      expect(projection[`state.${key}`]).toBe(1);
      expect(viewInvalidated(route, [key])).toBe(true);
    }
    expect(viewInvalidated(route, ["*"])).toBe(true);
    expect(viewInvalidated(route, ["dominio-inexistente"])).toBe(route === "visao-geral");
  }
  expect(() => mongoViewProjection("__proto__" as PanelRoute)).toThrow();
});

test("telas simples excluem CRM, finanças e histórico; cópias são independentes", () => {
  for (const route of ["decisoes", "tarefas"] as const) {
    const result = projectViewState(route, state);
    for (const key of ["crm", "costs", "cash", "fees", "hist"])
      expect(result).not.toHaveProperty(key);
    expect(calculateViewMetrics(route, result)).toEqual({
      days: compute(state).days,
    });
  }
  expect(Object.keys(projectViewState("decisoes", state)).sort()).toEqual(
    ["decisions", "menu", "meta", "roles", "team"].sort(),
  );
  expect(panelViews.tarefas.fields).toContain("raci");
  expect(panelViews.patrocinadores.fields).toContain("decisions");
  expect(panelViews.funil.fields).toContain("lots");
  expect(panelViews.crm.fields).toContain("ambCfg");
  expect(panelViews.financeiro.fields).not.toContain("tasks");
  expect(panelViews.financeiro.fields).not.toContain("mkt");
  const projected = projectViewState("decisoes", state);
  expect(projected.decisions).not.toBe(state.decisions);
});

test("Riscos e Visão Geral mantêm os alertas de ocupação, caixa e pendências", () => {
  const expected = alerts(state as AlertFields, compute(state));
  for (const route of ["riscos", "visao-geral"] as const) {
    const view = projectViewState(route, state);
    expect(alerts(view as AlertFields, calculateViewMetrics(route, view) as AlertMetrics)).toEqual(
      expected,
    );
  }
});

test("métricas disponíveis por rota coincidem com o cálculo completo", () => {
  const full = compute(state) as Record<string, unknown>;
  for (const route of Object.keys(panelViews) as PanelRoute[]) {
    const partial = projectViewState(route, state);
    const result = calculateViewMetrics(route, partial) as Record<string, unknown>;
    for (const [key, value] of Object.entries(result)) {
      if (key === "costTotals") {
        const actual = value as ReturnType<typeof compute>["costTotals"];
        const expected = full[key] as typeof actual;
        expect(actual.realizedTotal).toBe(expected.realizedTotal);
        for (const kind of ["Despesa operacional", "Despesa comercial", "Custo fixo"]) {
          expect(actual.projected(kind)).toBe(expected.projected(kind));
          expect(actual.realized(kind)).toBe(expected.realized(kind));
        }
      } else if (key in full && typeof value !== "function") expect(value).toEqual(full[key]);
    }
  }
  expect(() => calculateViewMetrics("financeiro", {})).toThrow("Missing panel field");
});

test("política centralizada ativa SSE apenas nas telas colaborativas", () => {
  expect(
    Object.entries(panelUpdatePolicy)
      .filter(([, policy]) => policy === "live")
      .map(([route]) => route)
      .sort(),
  ).toEqual(["crm", "financeiro", "patrocinadores", "tarefas"]);
  expect(Object.keys(panelUpdatePolicy).sort()).toEqual(Object.keys(panelViews).sort());
});
