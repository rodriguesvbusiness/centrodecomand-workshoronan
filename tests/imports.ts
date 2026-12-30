import { expect } from "bun:test";
import type { Page } from "@playwright/test";

async function upload(page: Page, data: unknown, expectedStatus = 200) {
  await page.getByRole("button", { name: "Exportar", exact: true }).click();
  page.once("dialog", (dialog) => dialog.accept());
  const saved = page.waitForResponse(
    (response) =>
      response.url().endsWith("/api/panel") &&
      response.request().method() === "PUT",
    { timeout: 8000 },
  );
  await page.locator('input[type="file"]').setInputFiles({
    name: "painel-teste.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(data)),
  });
  const response = await saved;
  expect(response.status()).toBe(expectedStatus);
  return response.json();
}

export async function verifyImports(page: Page) {
  const read = async () => (await page.request.get("/api/panel")).json();
  const before = await read();
  const original = structuredClone(before.state);
  original.cash.push({
    id: "parcela-teste",
    type: "Saída",
    st: "Realizado",
    ref: original.costs[0].id,
    v: 0,
    date: "2027-01-14",
  });
  const imported = await upload(page, original);
  expect(imported.state).toEqual(original);
  await page.getByRole("button", { name: "Exportar", exact: true }).click();
  const download = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Baixar", exact: true })
    .first()
    .click();
  const file = await download;
  expect(JSON.parse(await Bun.file(await file.path()).text())).toEqual(
    original,
  );
  await page.getByRole("button", { name: "Fechar", exact: true }).click();

  await upload(
    page,
    { ...original, cash: [{ ...original.cash[0], ref: "ausente" }] },
    400,
  );
  await upload(page, { ...original, tasks: undefined }, 400);
  await upload(page, { ...original, menu: undefined }, 400);
  await upload(page, { ...original, meta: {} }, 400);
  expect(await read()).toEqual(imported);

  // Formato anterior à criação do CRM. O painel migrava vendas pagas para registros confirmados.
  const migrated = await upload(page, {
    v: 1,
    meta: { name: "Evento legado" },
    lots: [{ id: "antigo", name: "1º lote", pq: 20, pp: 500, oq: 0, op: 0 }],
    costs: [{ id: "ronan", prov: 1500, neg: 1000, pago: 0 }],
    sales: [
      {
        id: "venda",
        buyer: "Exemplo",
        cat: "Prata",
        lot: "1º lote",
        qty: 2,
        price: 500,
        status: "Pago",
      },
    ],
  });
  expect(migrated.state.v).toBe(2);
  expect(migrated.state.crm[0]).toMatchObject({
    name: "Exemplo",
    paid: 1000,
    stage: "Venda confirmada",
  });
  expect(
    migrated.state.costs.find((row: { id: string }) => row.id === "ronan"),
  ).toMatchObject({ contr: 1000, pago: 0 });
  const restore = (revision: number) =>
    page.request.post("/api/restore", {
      headers: { origin: new URL(page.url()).origin },
      data: { revision, target: before.revision },
    });
  expect((await restore(imported.revision)).status()).toBe(409);
  expect((await restore(migrated.revision)).status()).toBe(200);
  expect((await read()).state).toEqual(before.state);
}
