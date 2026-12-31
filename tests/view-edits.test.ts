import { expect, test } from "bun:test";
import { diff } from "../src/changes";
import type { PanelState } from "../src/client";
import { type PanelRoute, projectViewState } from "../src/panel-views";
import { migrate } from "../web/data/migrate";
import { seed } from "../web/data/seed";
import { mergeView, overlay } from "../web/data/viewEdits";

const full = migrate(seed()) as Record<string, unknown> & { costs: { orc: number | null }[]; crm: unknown };
function view(route: PanelRoute, revision: number) {
  return { state: projectViewState(route, full) as PanelState, revision };
}

test("navegar sem edição libera os dados exclusivos da tela anterior", () => {
  const previous = view("financeiro", 4);
  const incoming = view("decisoes", 5);
  const next = mergeView(previous, previous.state, incoming);
  expect(next.base).toEqual(incoming);
  expect(next.state).toEqual(incoming.state);
  expect(next.state).not.toHaveProperty("costs");
  expect(diff(next.base.state, next.state)).toEqual([]);
});

test("salvar e exportar de outra tela preserva edições sem apagar campos não carregados", () => {
  const previous = view("financeiro", 4);
  const costs = structuredClone(full.costs);
  costs[0]!.orc = 35000;
  const next = mergeView(
    previous,
    { ...previous.state, costs },
    view("decisoes", 5),
  );
  expect(next.base.revision).toBe(4);
  expect(next.state).not.toHaveProperty("crm");
  const changes = diff(next.base.state, next.state);
  expect(changes.map((change) => change.module)).toEqual(["costs"]);
  const remote = structuredClone(full);
  remote.costs[1]!.orc = 725;
  const exported = overlay(remote, changes);
  expect(exported.crm).toEqual(full.crm);
  expect(exported.costs).toMatchObject([
    { orc: 35000 },
    { orc: 725 },
    ...full.costs.slice(2),
  ]);
  expect(remote.costs[0]!.orc).toBe(full.costs[0]!.orc);
});
