import { verifyUserRegistration } from "./settings";
import { createUsers } from "../src/users";
import { compute } from "../src/calculations";
import { test, expect } from "bun:test";
import { chromium } from "@playwright/test";
import { MongoClient } from "mongodb";
import { createAuth } from "../src/auth";
import { createApp } from "../src/app";
import { PanelStore } from "../src/store";
import { createSetup } from "../src/setup";
import { verifyFirstImport, verifyImports } from "./imports";
import { verifyViewRequests } from "./view-requests";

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
        await createUsers(client.db(database), auth, [admin]),
        origin,
        { setup, log: () => {} },
      ).listen({ hostname: "127.0.0.1", port });
      const a = await browser.newContext({
          baseURL: origin,
          colorScheme: "dark",
        }),
        b = await browser.newContext({ baseURL: origin, colorScheme: "light" });
      const pa = await a.newPage(),
        pb = await b.newPage();
      const pageErrors: string[] = [];
      for (const page of [pa, pb])
        page.on("pageerror", (error) => pageErrors.push(error.message));
      expect((await pa.request.get("/assets/example.js")).status()).toBe(401);
      async function expectWhiteTheme(page: typeof pa) {
        for (const selector of ["body", ".side, main.card"]) {
          const background = await page
            .locator(selector)
            .evaluate((element) => getComputedStyle(element).backgroundColor);
          expect(background).toBe("rgb(255, 255, 255)");
        }
      }
      async function login(
        page: typeof pa,
        email: string,
        password = "Teste#08",
      ) {
        await page.goto(origin);
        await expectWhiteTheme(page);
        await page.getByLabel("E-mail").fill(email);
        await page.getByLabel("Senha", { exact: true }).fill(password);
        await page.getByRole("button", { name: "Entrar" }).click();
        await page
          .getByRole("button", { name: "Sair" })
          .waitFor({ timeout: 15000 });
      }
      await pa.goto(origin);
      expect(new URL(pa.url()).pathname).toBe("/setup");
      await expectWhiteTheme(pa);
      expect(await pa.getByLabel("E-mail").inputValue()).toBe(admin);
      await pa.getByLabel("Seu nome").fill("Admin");
      expect(await pa.locator("#minimum").textContent()).toBe(
        "Use de 8 a 128 caracteres.",
      );
      expect(await pa.locator("#password").getAttribute("minlength")).toBe("8");
      await pa.getByLabel("Senha", { exact: true }).fill("Teste#08");
      await pa.getByLabel("Confirme a senha").fill("senha-diferente");
      await pa.getByRole("button", { name: "Criar conta e entrar" }).click();
      await pa.getByText("As senhas não coincidem.").waitFor({ timeout: 3000 });
      await pa.getByLabel("Confirme a senha").fill("Teste#08");
      const signup = pa.waitForResponse((response) =>
        response.url().endsWith("/api/setup"),
      );
      await pa.getByRole("button", { name: "Criar conta e entrar" }).click();
      const created = await signup;
      expect(created.status()).toBe(200);
      expect((await created.headerValue("set-cookie")) !== null).toBe(true);
      await pa.getByRole("button", { name: "Sair" }).waitFor({ timeout: 5000 });
      await expectWhiteTheme(pa);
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
      await verifyUserRegistration(pa);
      expect(
        await client.db(database).collection("user").countDocuments(),
      ).toBe(4);
      await login(pb, "editor@example.com");
      await pb.waitForURL("**/atualizar-senha");
      await expectWhiteTheme(pb);
      const desktop = pb.viewportSize()!;
      await pb.setViewportSize({ width: 375, height: 700 });
      expect(
        await pb.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      await pb.getByRole("button", { name: "Sair" }).click();
      await pb
        .getByRole("button", { name: "Entrar" })
        .waitFor({ timeout: 5000 });
      await login(pb, "editor@example.com");
      await pb.waitForURL("**/atualizar-senha");
      await pb.reload();
      await pb.getByLabel("Senha temporária").fill("Teste#08");
      expect(await pb.locator("#confirm").getAttribute("minlength")).toBe("8");
      await pb.getByLabel("Nova senha", { exact: true }).fill("Outra#08");
      await pb.getByLabel("Confirme a nova senha").fill("diferente");
      const change = pb.getByRole("button", {
        name: "Atualizar senha e entrar",
      });
      await change.click();
      await pb.getByText("As senhas não coincidem.").waitFor({ timeout: 3000 });
      await pb.getByLabel("Confirme a nova senha").fill("Outra#08");
      await change.click();
      await pb.waitForURL("**/#/visao-geral", { timeout: 5000 });
      await pb.setViewportSize(desktop);
      await pb.getByRole("button", { name: "Sair" }).click();
      await pb.getByRole("button", { name: "Entrar" }).waitFor();
      await login(pb, "editor@example.com", "Outra#08");
      expect(new URL(pb.url()).pathname).toBe("/");
      await expectWhiteTheme(pb);
      await verifyFirstImport(pa, pb);
      await verifyViewRequests(a, origin);
      expect(
        (
          await (
            await browser.newContext({ baseURL: origin })
          ).request.get("/api/panel/events")
        ).status(),
      ).toBe(401);
      // Observe actual streamed messages in a second authenticated session.
      await pb.evaluate(() => {
        const source = new EventSource("/api/panel/events");
        (window as any).testEvents = [];
        (window as any).testSource = source;
        source.addEventListener("panel", (event) =>
          (window as any).testEvents.push(
            JSON.parse((event as MessageEvent).data),
          ),
        );
      });
      await pb.waitForFunction(
        () => (window as any).testSource.readyState === EventSource.OPEN,
      );
      await Promise.all(
        [pa, pb].map(async (page) => {
          await page.locator('a[href="#/financeiro"]').click();
          await page
            .locator("main tbody tr")
            .first()
            .getByRole("spinbutton")
            .first()
            .waitFor();
        }),
      );
      const fieldA = pa
        .locator("main tbody tr")
        .first()
        .getByRole("spinbutton")
        .first();
      const fieldB = pb
        .locator("main tbody tr")
        .nth(1)
        .getByRole("spinbutton")
        .first();
      await fieldB.fill("34567");
      await fieldA.fill("23456");
      await pa.getByRole("button", { name: "Salvar", exact: true }).click();
      await pa.getByText("Alterações salvas.").waitFor();
      await pb.waitForFunction(() => (window as any).testEvents.length > 0);
      const notices = await pb.evaluate(() => (window as any).testEvents);
      expect(notices.at(-1).domains).toContain("costs");
      expect(Object.keys(notices.at(-1)).sort()).toEqual([
        "domains",
        "revision",
      ]);
      expect(await fieldB.inputValue()).toBe("34567");
      await pb.getByRole("button", { name: "Salvar", exact: true }).click();
      await pb.getByText("Alterações salvas.").waitFor();
      await pa.waitForFunction(() => {
        const inputs = document.querySelectorAll<HTMLInputElement>(
          "main tbody tr input[type=number]",
        );
        return Array.from(inputs).some((input) => input.value === "34567");
      });
      // Disconnect a client, change the server, and reconcile on EventSource reconnect.
      await b.setOffline(true);
      await fieldA.fill("45678");
      await pa.getByRole("button", { name: "Salvar", exact: true }).click();
      await pa.getByText("Altera\u00e7\u00f5es salvas.").waitFor();
      await b.setOffline(false);
      await pb.waitForFunction(
        () =>
          Array.from(
            document.querySelectorAll<HTMLInputElement>(
              "main tbody tr input[type=number]",
            ),
          ).some((input) => input.value === "45678"),
        null,
        { timeout: 15000 },
      );
      await pb.evaluate(() => (window as any).testSource.close());
      const initial = await pa.evaluate(async () =>
        (await fetch("/api/panel")).json(),
      );
      expect(initial.state.meta).toBeDefined();
      // Both sessions start from the same revision and edit separate expenses.
      const baseA = initial;
      const baseB = await pb.evaluate(async () =>
        (await fetch("/api/panel/views/financeiro")).json(),
      );
      expect(baseB.revision).toBe(baseA.revision);
      const pastDay = "2000-01-01";
      // Seed a historical point through the exact-snapshot replacement endpoint.
      await pa.evaluate(
        async ({ base, pastDay }) => {
          base.state.hist = { ...base.state.hist, [pastDay]: 12345 };
          const response = await fetch("/api/panel", {
            method: "PUT",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({
              revision: base.revision,
              state: base.state,
            }),
          });
          if (!response.ok)
            throw new Error("Não foi possível preparar os dados do teste");
        },
        { base: baseA, pastDay },
      );
      async function editExpense(page: typeof pa, row: number, value: string) {
        await page.reload();
        await page.locator('a[href="#/financeiro"]').click();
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
      await pa.locator('a[href="#/caixa"]').click();
      await pa.locator('main[data-module="caixa"] h1').first().waitFor();
      await pa.goBack();
      expect(
        await pa
          .locator("main tbody tr")
          .first()
          .getByRole("spinbutton")
          .first()
          .inputValue(),
      ).toBe("31001");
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
      const panel = await (await pa.request.get("/api/panel")).json();
      const merged = { panel, profit: Math.round(compute(panel.state).profit) };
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
      await pb.getByRole("button", { name: "Editar menu" }).click();
      await pb.getByLabel("Nome no menu").first().fill("Edição conflitante");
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

      await pa.reload();
      expect(initial.state.menu).toHaveLength(20);
      let totalTabs = 0;
      for (const { id } of initial.state.menu) {
        const link = pa.locator(`nav a[href="#/${id}"]`);
        await link.click({ timeout: 3000 });
        await pa
          .locator(`nav a[href="#/${id}"][aria-current=page]`)
          .waitFor({ timeout: 3000 });
        await pa
          .locator(`main[data-module="${id}"] h1`)
          .first()
          .waitFor({ timeout: 4000 });
        const tabs = pa.getByRole("tab");
        const tabCount = await tabs.count();
        totalTabs += tabCount;
        for (let i = 1; i < tabCount; i++) {
          await tabs.nth(i).click({ timeout: 3000 });
          await tabs
            .nth(i)
            .and(pa.locator('[aria-selected="true"]'))
            .waitFor({ timeout: 3000 });
        }
        expect(pageErrors).toEqual([]);
      }
      expect(totalTabs).toBe(21);
      await pa.goto(origin + "/#gestao");
      await pa
        .locator('main[data-module="tarefas"] h1')
        .first()
        .waitFor({ timeout: 4000 });
      await pa.goto(origin + "/#financeiro");
      await pa
        .locator('main[data-module="financeiro"] h1')
        .first()
        .waitFor({ timeout: 4000 });
      expect(pageErrors).toEqual([]);
      await pa.getByRole("tab", { name: "DRE gerencial" }).click();
      await pa.reload();
      await pa
        .getByRole("tab", { selected: true, name: "DRE gerencial" })
        .waitFor({ timeout: 4000 });
      const settings = pa.getByRole("button", { name: "Configurações" });
      await settings.click();
      pa.on("dialog", (prompt) => prompt.accept());
      await pa.getByLabel("Perfil de editor@example.com").selectOption("admin");
      await pa.getByText("Perfil atualizado.").waitFor();
      await pa.getByLabel("Perfil de admin@example.com").selectOption("editor");
      await settings.waitFor({ state: "detached", timeout: 5000 });
      expect((await pa.request.get("/api/users")).status()).toBe(403);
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
