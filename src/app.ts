import { Elysia } from "elysia";
import { z } from "zod";
import { type PanelStore, ConflictError } from "./store";
import { type createAuth } from "./auth";
import type { createSetup } from "./setup";

type Auth = ReturnType<typeof createAuth>;
const authRoutes = new Set(["/api/auth/sign-in/email", "/api/auth/sign-out"]);
const html = (file: string) =>
  new Response(Bun.file(file), {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
    },
  });
// O cliente migra arquivos antigos antes do envio. O armazenamento valida o estado completo.
const incomingPanel = z.looseObject({ v: z.literal(2) });
const changeSchema = z
  .object({
    module: z
      .string()
      .min(1)
      .max(100)
      .refine(
        (k) => !["__proto__", "prototype", "constructor", "hist"].includes(k),
      ),
    id: z.string().min(1).max(200).optional(),
    before: z.unknown().optional(),
    after: z.unknown().optional(),
    beforeExists: z.boolean(),
    afterExists: z.boolean(),
  })
  .strict();
export function createApp(
  auth: Auth,
  store: PanelStore,
  adminEmails: string[],
  origin: string,
  {
    setup,
    log = console.info,
  }: {
    setup?: ReturnType<typeof createSetup>;
    log?: (line: string) => void;
  } = {},
) {
  return new Elysia()
    .derive(() => ({ startedAt: performance.now() }))
    .onAfterResponse(
      ({ request, path, route, set, responseValue, startedAt }) => {
        const status =
          responseValue instanceof Response
            ? responseValue.status
            : (set.status ?? 200);
        if (
          Number(status) < 400 &&
          (route === "/client.js" ||
            route === "/theme.css" ||
            route === "/vendor/:name")
        )
          return;
        const duration =
          startedAt == null
            ? ""
            : ` ${Math.round(performance.now() - startedAt)} ms`;
        const label = authRoutes.has(path) ? path : route || "(sem rota)";
        log(`[HTTP] ${request.method} ${label} ${status}${duration}`);
      },
    )
    .onBeforeHandle(({ request, set }) => {
      const url = new URL(request.url);
      if (
        request.method !== "GET" &&
        request.method !== "HEAD" &&
        request.headers.get("origin") !== origin
      ) {
        set.status = 403;
        return "Origem inválida";
      }
      if (
        url.pathname.startsWith("/api/auth/") &&
        !authRoutes.has(url.pathname)
      ) {
        set.status = 403;
        return { error: "Operação indisponível" };
      }
    })
    .all("/api/auth/*", ({ request }) => auth.handler(request))
    .get("/api/me", async ({ request, set }) => {
      const session = await auth.api.getSession({ headers: request.headers });
      if (!session) {
        set.status = 401;
        return { error: "Sessão necessária" };
      }
      return {
        user: session.user.email,
        admin: adminEmails.includes(session.user.email.toLowerCase()),
      };
    })
    .all("/api/panel", async ({ request, set }) => {
      const session = await auth.api.getSession({ headers: request.headers });
      if (!session) {
        set.status = 401;
        return { error: "Sessão necessária" };
      }
      const admin = adminEmails.includes(session.user.email.toLowerCase());
      try {
        if (request.method === "GET") {
          const panel = await store.read();
          return panel
            ? { state: panel.state, revision: panel.revision }
            : new Response("null", {
                headers: { "content-type": "application/json" },
              });
        }
        if (!["POST", "PUT", "PATCH"].includes(request.method)) {
          set.status = 405;
          return { error: "Método inválido" };
        }
        const body = await request.json();
        if (request.method === "POST") {
          if (!admin) {
            set.status = 403;
            return { error: "Somente administradores" };
          }
          await store.initialize(incomingPanel.parse(body), session.user.email);
          return { ok: true };
        }
        if (request.method === "PUT") {
          if (!admin) {
            set.status = 403;
            return { error: "Somente administradores" };
          }
          const input = z
            .object({
              state: incomingPanel,
              revision: z.number().int().nonnegative(),
            })
            .strict()
            .parse(body);
          const panel = await store.replace(
            input.state,
            input.revision,
            session.user.email,
          );
          return { state: panel.state, revision: panel.revision };
        }
        const input = z
          .object({
            changes: z.array(changeSchema).max(10000),
            revision: z.number().int().nonnegative(),
          })
          .strict()
          .parse(body);
        if (input.changes.some((change) => change.module === "v")) {
          set.status = 400;
          return { error: "A versão do painel não pode ser alterada" };
        }
        const panel = await store.save(
          input.changes,
          input.revision,
          session.user.email,
        );
        return { state: panel.state, revision: panel.revision };
      } catch (error) {
        if (error instanceof ConflictError) {
          set.status = 409;
          return { error: "Conflito de edição", conflicts: error.conflicts };
        }
        if (error instanceof z.ZodError || error instanceof SyntaxError) {
          set.status = 400;
          return {
            error:
              error instanceof z.ZodError
                ? "Dados inválidos: " +
                  error.issues
                    .map((i) => `${i.path.join(".")}: ${i.message}`)
                    .join("; ")
                : "Dados inválidos",
          };
        }
        console.error(
          "[Painel] Falha na operação",
          error instanceof Error ? error.name : "erro desconhecido",
        );
        set.status = 500;
        return { error: "Não foi possível salvar os dados" };
      }
    })
    .get("/", async ({ request, server, redirect, set }) => {
      const session = await auth.api.getSession({ headers: request.headers });
      set.headers["cache-control"] = "no-store";
      if (session) return html("index.html");
      if (await setup?.available(request, server?.requestIP(request)?.address))
        return redirect("/setup");
      return html("login.html");
    })
    .get("/setup", async ({ request, server, redirect, set }) => {
      set.headers["cache-control"] = "no-store";
      if (
        !setup ||
        !(await setup.available(request, server?.requestIP(request)?.address))
      )
        return redirect("/");
      return new HTMLRewriter()
        .on("body", {
          element(el) {
            el.setAttribute("data-setup", setup.local ? "local" : "remote");
            if (setup.local) el.setAttribute("data-admin", adminEmails[0]!);
          },
        })
        .transform(html("login.html"));
    })
    .post("/api/setup", async ({ request, server, body, set }) => {
      set.headers["cache-control"] = "no-store";
      if (
        !setup ||
        !(await setup.available(request, server?.requestIP(request)?.address))
      ) {
        set.status = 409;
        return {
          error: "Configuração indisponível. Reabra o painel para entrar.",
        };
      }
      return setup.register(body, request.headers);
    })
    .get(
      "/theme.css",
      () =>
        new Response(Bun.file("theme.css"), {
          headers: { "content-type": "text/css; charset=utf-8" },
        }),
    )
    .get("/vendor/:name", ({ params, set }) => {
      const files: Record<string, string> = {
        "react.js": "node_modules/react/umd/react.production.min.js",
        "react-dom.js":
          "node_modules/react-dom/umd/react-dom.production.min.js",
        "htm.js": "node_modules/htm/dist/htm.umd.js",
      };
      const file = files[params.name];
      if (!file) {
        set.status = 404;
        return "Não encontrado";
      }
      return new Response(Bun.file(file), {
        headers: { "content-type": "text/javascript; charset=utf-8" },
      });
    })
    .get("/api/history", async ({ request, set }) => {
      const session = await auth.api.getSession({ headers: request.headers });
      if (!session || !adminEmails.includes(session.user.email.toLowerCase())) {
        set.status = 403;
        return { error: "Somente administradores" };
      }
      const panel = await store.read();
      return (
        panel?.history.map(({ revision, author, at }) => ({
          revision,
          author,
          at,
        })) ?? []
      );
    })
    .post("/api/restore", async ({ request, set }) => {
      const session = await auth.api.getSession({ headers: request.headers });
      if (!session || !adminEmails.includes(session.user.email.toLowerCase())) {
        set.status = 403;
        return { error: "Somente administradores" };
      }
      try {
        const input = z
          .object({
            revision: z.number().int().nonnegative(),
            target: z.number().int().nonnegative(),
          })
          .strict()
          .parse(await request.json());
        const panel = await store.read();
        const entry = panel?.history.find(
          (item) => item.revision === input.target,
        );
        if (!entry) {
          set.status = 404;
          return { error: "Revisão não encontrada" };
        }
        const restored = await store.replace(
          entry.state,
          input.revision,
          session.user.email,
        );
        return { state: restored.state, revision: restored.revision };
      } catch (e) {
        if (e instanceof ConflictError) {
          set.status = 409;
          return { error: "Painel alterado; atualize e tente novamente" };
        }
        set.status = 400;
        return { error: "Restauração inválida" };
      }
    })
    .get(
      "/client.js",
      () =>
        new Response(Bun.file("dist/client.js"), {
          headers: {
            "content-type": "text/javascript; charset=utf-8",
            "cache-control": "no-store",
          },
        }),
    );
}
