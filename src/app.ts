import type { UserService } from "./users";
import { Elysia } from "elysia";
import { createPanelRoutes, type PanelRepository } from "./panel-routes";
import { type createAuth } from "./auth";
import type { createSetup } from "./setup";
import { createPanelEvents } from "./panel-events";
import { passwordLengthText, passwordLimits } from "./password-policy";

type Auth = ReturnType<typeof createAuth>;
const authRoutes = new Set([
  "/api/auth/sign-in/email",
  "/api/auth/sign-out",
  "/api/auth/change-password",
]);
const html = (file: string) =>
  new Response(Bun.file(file), {
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
    },
  });

function passwordForm() {
  return new HTMLRewriter()
    .on("#password, #confirm", {
      element(el) {
        el.setAttribute("minlength", String(passwordLimits.minLength));
        el.setAttribute("maxlength", String(passwordLimits.maxLength));
      },
    })
    .on("#minimum", {
      element(el) {
        el.setInnerContent(`Use ${passwordLengthText}.`);
      },
    });
}

export function createApp(
  auth: Auth,
  store: PanelRepository,
  users: UserService,
  origin: string,
  {
    setup,
    log = console.info,
    events = createPanelEvents(),
  }: {
    setup?: ReturnType<typeof createSetup>;
    log?: (line: string) => void;
    events?: ReturnType<typeof createPanelEvents>;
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
          (route === "/theme.css" || route === "/assets/:file")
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
    .use(
      createPanelRoutes({
        store,
        users,
        events,
        async identify(request) {
          const session = await auth.api.getSession({
            headers: request.headers,
          });
          if (!session) return null;
          if (session.user.mustChangePassword)
            return { passwordRequired: true as const };
          const user = session.user.email;
          return { user, admin: await users.isAdmin(user) };
        },
      }),
    )
    .get("/", async ({ request, server, redirect, set }) => {
      const session = await auth.api.getSession({ headers: request.headers });
      set.headers["cache-control"] = "no-store";
      if (session?.user.mustChangePassword) return redirect("/atualizar-senha");
      if (session) return html("dist/index.html");
      if (await setup?.available(request, server?.requestIP(request)?.address))
        return redirect("/setup");
      return html("login.html");
    })
    .get("/atualizar-senha", async ({ request, redirect, set }) => {
      set.headers["cache-control"] = "no-store";
      const session = await auth.api.getSession({ headers: request.headers });
      if (!session?.user.mustChangePassword) return redirect("/");
      return passwordForm()
        .on("body", {
          element(el) {
            el.setAttribute("data-change-password", "true");
          },
        })
        .transform(html("login.html"));
    })
    .get("/setup", async ({ request, server, redirect, set }) => {
      set.headers["cache-control"] = "no-store";
      if (
        !setup ||
        !(await setup.available(request, server?.requestIP(request)?.address))
      )
        return redirect("/");
      return passwordForm()
        .on("body", {
          element(el) {
            el.setAttribute("data-setup", setup.local ? "local" : "remote");
            if (setup.local) el.setAttribute("data-admin", setup.admin);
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
      const response = await setup.register(body, request.headers);
      if (response.ok) await users.initialize();
      return response;
    })
    .get(
      "/theme.css",
      () =>
        new Response(Bun.file("theme.css"), {
          headers: { "content-type": "text/css; charset=utf-8" },
        }),
    )

    .get("/assets/:file", async ({ request, params }) => {
      const session = await auth.api.getSession({ headers: request.headers });
      if (!session) return new Response(null, { status: 401 });
      if (session.user.mustChangePassword)
        return new Response(null, { status: 403 });
      if (!/^[\w-][\w.-]*\.(js|css)$/.test(params.file))
        return new Response(null, { status: 404 });
      const asset = Bun.file("dist/assets/" + params.file);
      if (!(await asset.exists())) return new Response(null, { status: 404 });
      return new Response(asset, {
        headers: { "cache-control": "private, no-cache" },
      });
    });
}
