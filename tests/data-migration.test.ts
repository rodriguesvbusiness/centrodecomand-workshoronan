import { expect, test } from "bun:test";
import { merge } from "../web/data/migrate";
import { seed } from "../web/data/seed";

test("migração v1 preserva campos extras e leva vendas para o CRM", () => {
  const legacy = seed();
  const sales = [{ cat: "Prático", status: "Pago", qty: 2, price: 1200, buyer: "Cliente" }];
  const result = merge({ ...legacy, sales, extra: { origem: "arquivo" } });
  expect(result.v).toBe(2);
  expect(result.extra).toEqual({ origem: "arquivo" });
  expect(result.sales).toBeUndefined();
  expect(result.crm).toMatchObject([{ name: "Cliente", prod: "Prático", qty: 2, paid: 2400 }]);
  expect(result.cats).toMatchObject([{ id: "ingresso" }]);
});

test("merge v2 mantém vínculos e campos adicionais", () => {
  const panel = merge(seed());
  const crm = [{ id: "cliente", lot: "Lote personalizado", bsId: "lead", custom: "preservado" }];
  const leads = [{ id: "lead", crmId: "cliente" }];
  const current = { ...panel, crm, bsLeads: leads, extra: { valor: 42 } };
  const result = merge(current);
  expect(result.crm).toEqual(crm);
  expect(result.bsLeads).toEqual(leads);
  expect(result.extra).toEqual({ valor: 42 });
});
