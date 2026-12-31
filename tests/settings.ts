import { expect } from "bun:test";
import type { Page, Request } from "@playwright/test";

export async function verifyUserRegistration(page: Page) {
  const reads: string[] = [];
  const onRequest = (request: Request) => {
    if (request.method() === "GET") reads.push(new URL(request.url()).pathname);
  };
  page.on("request", onRequest);
  await page.getByRole("button", { name: "Configurações" }).click();
  const dialog = page.getByRole("dialog", { name: "Configurações" });
  expect(await dialog.getByRole("tab").allTextContents()).toEqual([
    "Usuários",
    "Exportar/Importar",
  ]);
  await dialog.getByRole("tab", { name: "Usuários", selected: true }).waitFor();
  await dialog.getByText("1 de 3 contas").waitFor();
  page.off("request", onRequest);
  expect(reads).toContain("/api/users");
  expect(reads).not.toContain("/api/panel");
  await dialog.getByLabel("Nome", { exact: true }).fill("Editor");
  await dialog.getByLabel("E-mail").fill("editor@example.com");
  await dialog
    .getByLabel("Senha", { exact: true })
    .fill("senha-de-teste-forte");
  const confirm = dialog.getByLabel("Confirme a senha");
  const create = dialog.getByRole("button", { name: "Cadastrar usuário" });
  await confirm.fill("senha-incorreta");
  await create.click();
  await dialog.getByText("As senhas não coincidem.").waitFor();
  await confirm.fill("senha-de-teste-forte");
  await create.click();
  await dialog.getByText("2 de 3 contas").waitFor();
  await dialog.getByText("editor@example.com").waitFor();
  expect(await confirm.inputValue()).toBe("");
  expect(await (await page.request.get("/api/me")).json()).toEqual({
    user: "admin@example.com",
    admin: true,
  });
  const desktop = page.viewportSize()!;
  await page.setViewportSize({ width: 375, height: 700 });
  expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
    true,
  );
  await dialog.getByLabel("Nome", { exact: true }).fill("Equipe");
  await dialog.getByLabel("E-mail").fill("equipe@example.com");
  await dialog
    .getByLabel("Senha", { exact: true })
    .fill("senha-de-teste-forte");
  await confirm.fill("senha-de-teste-forte");
  await create.click();
  await dialog.getByText("3 de 3 contas").waitFor();
  await dialog.getByText("Limite de contas atingido.").waitFor();
  expect(await create.count()).toBe(0);
  await page.setViewportSize(desktop);
  await dialog.getByRole("tab", { name: "Exportar/Importar" }).click();
  await dialog.getByRole("button", { name: "Importar JSON" }).waitFor();
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "detached" });
}
