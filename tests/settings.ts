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
  const adminRole = dialog.getByLabel("Perfil de admin@example.com");
  await adminRole.waitFor();
  expect(await adminRole.isDisabled()).toBe(true);
  page.off("request", onRequest);
  expect(reads).toContain("/api/users");
  expect(reads).not.toContain("/api/panel");
  await dialog.getByLabel("Nome", { exact: true }).fill("Editor");
  await dialog.getByLabel("E-mail").fill("editor@example.com");
  expect(
    await dialog
      .getByLabel("Senha temporária", { exact: true })
      .getAttribute("minlength"),
  ).toBe("8");
  await dialog.getByLabel("Senha temporária", { exact: true }).fill("Teste#08");
  const confirm = dialog.getByLabel("Confirme a senha temporária");
  const create = dialog.getByRole("button", { name: "Cadastrar usuário" });
  await confirm.fill("senha-incorreta");
  await create.click();
  await dialog.getByText("As senhas não coincidem.").waitFor();
  await confirm.fill("Teste#08");
  await create.click();
  await dialog.getByText("editor@example.com").waitFor();
  const editorRole = dialog.getByLabel("Perfil de editor@example.com");
  expect(await editorRole.inputValue()).toBe("editor");
  page.once("dialog", (prompt) => prompt.dismiss());
  await editorRole.selectOption("admin");
  expect(await editorRole.inputValue()).toBe("editor");
  for (const role of ["admin", "editor"]) {
    page.once("dialog", (prompt) => prompt.accept());
    const saved = page.waitForResponse(
      (r) => r.request().method() === "PATCH" && r.url().endsWith("/api/users"),
    );
    await editorRole.selectOption(role);
    expect((await saved).ok()).toBe(true);
    await dialog.getByText("Perfil atualizado.").waitFor();
    expect(await editorRole.inputValue()).toBe(role);
    expect(await adminRole.isDisabled()).toBe(role === "editor");
  }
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
  for (const name of ["Equipe", "Quarta"]) {
    const email = name.toLowerCase() + "@example.com";
    await dialog.getByLabel("Nome", { exact: true }).fill(name);
    await dialog.getByLabel("E-mail").fill(email);
    await dialog
      .getByLabel("Senha temporária", { exact: true })
      .fill("Teste#08");
    await confirm.fill("Teste#08");
    await create.click();
    await dialog.getByText(email).waitFor();
  }
  expect(await create.isEnabled()).toBe(true);
  expect(await dialog.getByText(/de 3 contas/).count()).toBe(0);
  await page.setViewportSize(desktop);
  await dialog.getByRole("tab", { name: "Exportar/Importar" }).click();
  await dialog.getByRole("button", { name: "Importar JSON" }).waitFor();
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "detached" });
}
