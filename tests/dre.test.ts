import { expect, test } from "bun:test";
import { dreCostTotals } from "../src/dre";

test("DRE inclui despesa paga mesmo em estimativa e mantém excesso apenas no projetado", () => {
  const totals = dreCostTotals(
    [
      { tipo: "Despesa operacional", status: "Estimativa", val: 100, pago: 100 },
      { tipo: "Despesa operacional", status: "Estimativa", val: 30, pago: 0 },
      { tipo: "Custo fixo", status: "Contratado", val: 20, pago: 0 },
    ],
    10,
  );
  expect(totals.projected("Despesa operacional")).toBe(130);
  expect(totals.realized("Despesa operacional")).toBe(100);
  expect(totals.realized("Custo fixo")).toBe(20);
  expect(totals.realizedTotal).toBe(120);
  expect(totals.projected("Custo variável")).toBe(10);
  expect(totals.realized("Custo variável")).toBe(0);
});
