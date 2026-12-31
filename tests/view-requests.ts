import { expect } from "bun:test";
import type { BrowserContext } from "@playwright/test";

export async function verifyViewRequests(
  context: BrowserContext,
  origin: string,
) {
  const page = await context.newPage();
  page.setDefaultTimeout(6000);
  const reads: string[] = [];
  page.on("request", (request) => {
    const path = new URL(request.url()).pathname;
    if (request.method() === "GET" && path.startsWith("/api/panel"))
      reads.push(path);
  });
  // Observe real browser connections, including cleanup during navigation.
  await page.addInitScript(() => {
    const sources = new Set<EventSource>();
    Object.defineProperty(window, "activeStreams", { get: () => sources.size });
    window.EventSource = class extends EventSource {
      constructor(url: string | URL, options?: EventSourceInit) {
        super(url, options);
        sources.add(this);
      }
      override close() {
        sources.delete(this);
        super.close();
      }
    };
  });
  const active = (count: number) =>
    page.waitForFunction(
      (expected) => Reflect.get(window, "activeStreams") === expected,
      count,
    );
  const open = async (route: string) => {
    await page.locator(`nav a[href="#/${route}"]`).click();
    await page.locator(`main[data-module="${route}"] h1`).first().waitFor();
  };
  const refresh = page.getByRole("button", { name: "Atualizar", exact: true });
  try {
    await page.goto(origin + "/#/decisoes");
    await page.locator('main[data-module="decisoes"] h1').first().waitFor();
    expect(reads).toEqual(["/api/panel/views/decisoes"]);
    expect(await refresh.count()).toBe(0);
    await active(0);

    await open("caixa");
    await refresh.waitFor();
    const update = page.waitForResponse(origin + "/api/panel/views/caixa");
    await refresh.click();
    expect((await update).ok()).toBe(true);
    expect(reads.slice(1)).toEqual([
      "/api/panel/views/caixa",
      "/api/panel/views/caixa",
    ]);
    await active(0);

    await open("financeiro");
    await active(1);
    expect(await refresh.count()).toBe(0);
    await page.getByRole("tab", { name: "DRE gerencial" }).click();
    await page
      .getByRole("tab", { name: "DRE gerencial", selected: true })
      .waitFor();
    await open("decisoes");
    await active(0);
    expect(reads.filter((path) => path === "/api/panel/events")).toHaveLength(
      1,
    );
    expect(
      reads.filter((path) => path === "/api/panel/views/financeiro"),
    ).toHaveLength(1);
    expect(reads.at(-1)).toBe("/api/panel/views/decisoes");
    expect(reads).not.toContain("/api/panel");
  } finally {
    await page.close();
  }
}
