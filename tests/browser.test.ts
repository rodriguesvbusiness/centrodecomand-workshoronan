import { test, expect } from "bun:test";
import { chromium } from "@playwright/test";
import { MongoClient } from "mongodb";
import { createAuth } from "../src/auth";
import { createApp } from "../src/app";
import { PanelStore } from "../src/store";
import { createSetup } from "../src/setup";
import { verifyImports } from "./imports";

const uri = process.env.TEST_MONGO_URL;
test.skipIf(!uri)(
  "duas sessões Chromium abrem, editam, recuperam rascunho e saem",
  async () => {
    const client = new MongoClient(uri!);
    await client.connect();
    const database = `teste_${crypto.randomUUID().replaceAll("-", "")}`;
    const port = 32000 + (process.pid % 10000);
    const origin = `http://127.0.0.1:${port}`;
    const auth = createAuth(
      client,
      database,
      origin,
      "segredo-de-teste-nao-usar-em-producao-123456",
    );
    const browser = await chromium.launch({ headless: true });
    let server: ReturnType<typeof createApp> | undefined;
    try {
      const admin = "admin@example.com";
      const setup = createSetup(client.db(database), auth, origin, admin);
      server = createApp(
        auth,
        new PanelStore(client, database),
        [admin],
        origin,
        { setup, log: () => {} },
      ).listen({ hostname: "127.0.0.1", port });
      const a = await browser.newContext({ baseURL: origin }),
        b = await browser.newContext({ baseURL: origin });
      const pa = await a.newPage(),
        pb = await b.newPage();
      async function login(page: typeof pa, email: string) {
        await page.goto(origin);
        await page.getByLabel("E-mail").fill(email);
        await page
          .getByLabel("Senha", { exact: true })
          .fill("senha-de-teste-forte");
        await page.getByRole("button", { name: "Entrar" }).click();
        await page
          .getByRole("button", { name: "Sair" })
          .waitFor({ timeout: 15000 });
      }
      await pa.goto(origin);
      expect(new URL(pa.url()).pathname).toBe("/setup");
      expect(await pa.getByLabel("E-mail").inputValue()).toBe(admin);
      await pa.getByLabel("Seu nome").fill("Admin");
      await pa
        .getByLabel("Senha", { exact: true })
        .fill("senha-de-teste-forte");
      await pa.getByLabel("Confirme a senha").fill("senha-diferente");
      await pa.getByRole("button", { name: "Criar conta e entrar" }).click();
      await pa.getByText("As senhas não coincidem.").waitFor({ timeout: 3000 });
      await pa.getByLabel("Confirme a senha").fill("senha-de-teste-forte");
      const signup = pa.waitForResponse((response) =>
        response.url().endsWith("/api/setup"),
      );
      await pa.getByRole("button", { name: "Criar conta e entrar" }).click();
      const created = await signup;
      expect(created.status()).toBe(200);
      expect((await created.headerValue("set-cookie")) !== null).toBe(true);
      await pa.getByRole("button", { name: "Sair" }).waitFor({ timeout: 5000 });
      await pb.goto(origin + "/setup");
      expect(new URL(pb.url()).pathname).toBe("/");
      expect(
        (
          await pb.request.post("/api/setup", { headers: { origin }, data: {} })
        ).status(),
      ).toBe(409);
      expect(
        await client.db(database).collection("user").countDocuments(),
      ).toBe(1);
      await auth.api.signUpEmail({
        body: {
          email: "editor@example.com",
          password: "senha-de-teste-forte",
          name: "Editor",
        },
      });
      await login(pb, "editor@example.com");
      const initial = await pa.evaluate(async () =>
        (await fetch("/api/panel")).json(),
      );
      expect(initial.state.meta).toBeDefined();
      // Both sessions start from the same revision and edit separate expenses.
      const baseA = initial;
      const baseB = await pb.evaluate(async () =>
        (await fetch("/api/panel")).json(),
      );
      expect(baseB.revision).toBe(baseA.revision);
      const pastDay = "2000-01-01";
      // Seed a historical point through the exact-snapshot replacement endpoint.
      await pa.evaluate(
        async ({ base, pastDay }) => {
          base.state.hist = { ...base.state.hist, [pastDay]: 12345 };
          return (window as any).collab.replace(base, base.state);
        },
        { base: baseA, pastDay },
      );
      async function editExpense(page: typeof pa, row: number, value: string) {
        await page.reload();
        await page.locator('a[href="#financeiro"]').click();
        await page
          .locator("main tbody tr")
          .nth(row)
          .getByRole("spinbutton")
          .first()
          .fill(value);
      }
      await Promise.all([
        editExpense(pa, 0, "31001"),
        editExpense(pb, 1, "32002"),
      ]);
      await Promise.all(
        [pa, pb].map(async (page) => {
          await page
            .getByRole("button", { name: "Salvar", exact: true })
            .click();
          await page.getByText("Alterações salvas.").waitFor({ timeout: 5000 });
        }),
      );
      await pa.reload();
      await pb.reload();
      await pa.getByRole("button", { name: "Sair" }).waitFor();
      await pb.getByRole("button", { name: "Sair" }).waitFor();
      const merged = await pa.evaluate(async () => {
        const panel = await (await fetch("/api/panel")).json();
        return {
          panel,
          profit: Math.round(
            (window as any).calculations.compute(panel.state).profit,
          ),
        };
      });
      const day = new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/Fortaleza",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(new Date());
      expect(merged.panel.state.costs[0].orc).toBe(31001);
      expect(merged.panel.state.costs[1].orc).toBe(32002);
      expect(merged.panel.state.hist[day]).toBe(merged.profit);
      expect(merged.panel.state.hist[pastDay]).toBe(12345);
      await pa.getByRole("button", { name: "Editar menu" }).click();
      await pa.getByLabel("Nome no menu").first().fill("Teste fictício");
      await pa.waitForTimeout(900);
      await pa.reload();
      await pa
        .getByRole("button", { name: "Restaurar", exact: true })
        .waitFor();
      await pa.getByRole("button", { name: "Restaurar", exact: true }).click();
      await pa.getByRole("button", { name: "Salvar", exact: true }).click();
      await pa.getByText("Alterações salvas.").waitFor();
      const saved = await pa.evaluate(async () =>
        (await fetch("/api/panel")).json(),
      );
      expect(saved.state.menu[0].label).toBe("Teste fictício");
      await pb.getByRole("button", { name: "Editar menu" }).click();
      await pb.getByLabel("Nome no menu").first().fill("Edição conflitante");
      await pb.getByRole("button", { name: "Salvar", exact: true }).click();
      await pb.getByText(/Conflito de edição/).waitFor();
      await pb.waitForTimeout(800);
      await pb.reload();
      await pb
        .getByRole("button", { name: "Restaurar", exact: true })
        .waitFor();
      await pb.getByRole("button", { name: "Restaurar", exact: true }).click();
      await pb.getByRole("button", { name: "Editar menu" }).click();
      expect(await pb.getByLabel("Nome no menu").first().inputValue()).toBe(
        "Edição conflitante",
      );
      await pb.getByRole("button", { name: "Sair" }).click();
      await pb.getByRole("button", { name: "Entrar" }).waitFor();
      await verifyImports(pa);
      const pageErrors: string[] = [];
      pa.on("pageerror", (error) => pageErrors.push(error.message));
      await pa.reload();
      for (const { id } of initial.state.menu) {
        const link = pa.locator(`nav a[href="#${id}"]`);
        await link.click({ timeout: 3000 });
        await pa
          .locator(`nav a[href="#${id}"][aria-current=page]`)
          .waitFor({ timeout: 3000 });
        expect(pageErrors).toEqual([]);
      }
      await a.close();
      await b.close();
    } finally {
      await browser.close();
      server?.stop();
      await client.db(database).dropDatabase();
      await client.close();
    }
  },
  60000,
);
