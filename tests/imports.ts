import { expect } from "bun:test";
import type { Page } from "@playwright/test";

import { seed } from "../web/data/seed";
import { migrate } from "../web/data/migrate";

function jsonFile(data: unknown) {
  return {
    name: "painel-teste.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(data)),
  };
}

export async function verifyFirstImport(admin: Page, editor: Page) {
  const read = async () => (await admin.request.get("/api/panel")).json();
  const origin = new URL(admin.url()).origin;
  const initial = migrate(seed());
  const data = {
    ...initial,
    meta: { ...(initial.meta as object), name: "Evento importado" },
  };
  const input = admin.locator('input[type="file"]');
  await admin.getByRole("heading", { name: /painel está vazio/ }).waitFor();
  await editor.getByText(/Aguarde um administrador/).waitFor();
  expect(await editor.locator('input[type="file"]').count()).toBe(0);
  expect(
    (
      await editor.request.post("/api/panel", { headers: { origin }, data })
    ).status(),
  ).toBe(403);
  expect(await read()).toBeNull();

  await input.setInputFiles({ ...jsonFile(null), buffer: Buffer.from("{") });
  await admin.getByText(/JSON inválido/).waitFor();
  admin.once("dialog", (dialog) => dialog.dismiss());
  await input.setInputFiles(jsonFile(data));
  await admin.getByRole("button", { name: "Importar JSON" }).waitFor();
  expect(await read()).toBeNull();

  admin.once("dialog", (dialog) => dialog.accept());
  await input.setInputFiles(jsonFile({ ...data, tasks: undefined }));
  await admin
    .getByRole("alert")
    .filter({ hasText: /Dados inválidos/ })
    .waitFor();
  expect(await read()).toBeNull();

  const chooser = admin.waitForEvent("filechooser");
  await admin.getByRole("button", { name: "Importar JSON" }).click();
  admin.once("dialog", (dialog) => dialog.accept());
  await (await chooser).setFiles(jsonFile(data));
  await admin.locator("nav").waitFor();
  expect(await read()).toEqual({ revision: 0, state: data });

  const repeated = await admin.request.post("/api/panel", {
    headers: { origin },
    data: initial,
  });
  expect(repeated.status()).toBe(409);
  expect(await read()).toEqual({ revision: 0, state: data });
  await editor.getByRole("button", { name: "Atualizar" }).click();
  await editor.locator("nav").waitFor();
  expect(
    await editor
      .getByRole("button", { name: /Configurações|Exportar|Importar/ })
      .count(),
  ).toBe(0);
}

async function openExports(page: Page) {
  await page.getByRole("button", { name: "Configurações" }).click();
  const dialog = page.getByRole("dialog", { name: "Configurações" });
  await dialog.getByRole("tab", { name: "Usuários", selected: true }).waitFor();
  await dialog.getByRole("tab", { name: "Exportar/Importar" }).click();
}

async function upload(page: Page, data: unknown, expectedStatus = 200) {
  await openExports(page);
  page.once("dialog", (dialog) => dialog.accept());
  const saved = page.waitForResponse(
    (response) =>
      response.url().endsWith("/api/panel") &&
      response.request().method() === "PUT",
    { timeout: 8000 },
  );
  await page.locator('input[type="file"]').setInputFiles(jsonFile(data));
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
  await openExports(page);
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
