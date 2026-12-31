import type { UserService } from "./users";
import { UserConflict } from "./profiles";
import { Elysia } from "elysia";
import { z } from "zod";
import { ConflictError, type PanelStore } from "./store";
import type { createPanelEvents } from "./panel-events";
import { type PanelRoute, isPanelRoute, projectViewState } from "./panel-views";

export type PanelRepository = Pick<
  PanelStore,
  | "read"
  | "readCurrent"
  | "readRevision"
  | "readView"
  | "initialize"
  | "replace"
  | "save"
>;
type Dependencies = {
  store: PanelRepository;
  users: UserService;
  events: ReturnType<typeof createPanelEvents>;
  identify: (
    request: Request,
  ) => Promise<
    { user: string; admin: boolean } | { passwordRequired: true } | null
  >;
};

// O cliente migra arquivos antigos antes do envio. O armazenamento valida o estado completo.
const incomingPanel = z.looseObject({ v: z.literal(2) });
const changeSchema = z
  .object({
    module: z
      .string()
      .min(1)
      .max(100)
      .refine(
        (k) =>
          !["__proto__", "prototype", "constructor", "hist", "v"].includes(k),
      ),
    id: z.string().min(1).max(200).optional(),
    path: z.literal("leads").optional(),
    before: z.unknown().optional(),
    after: z.unknown().optional(),
    beforeExists: z.boolean(),
    afterExists: z.boolean(),
  })
  .strict()
  .refine((change) => !change.path || change.module === "sp");

const revision = z.number().int().nonnegative();
const replacement = z.object({ state: incomingPanel, revision }).strict();
const patch = z
  .object({
    changes: z.array(changeSchema).max(10000),
    revision,
    route: z.custom<PanelRoute>(
      (value) => typeof value === "string" && isPanelRoute(value),
    ),
  })
  .strict();
const restore = z.object({ revision, target: revision }).strict();

export function createPanelRoutes({
  store,
  users,
  events,
  identify,
}: Dependencies) {
  return new Elysia({ prefix: "/api" })
    .resolve(async ({ request, status, set }) => {
      const identity = await identify(request);
      if (!identity) return status(401, { error: "Sessão necessária" });
      set.headers["cache-control"] = "no-store";
      if ("passwordRequired" in identity)
        return status(403, {
          error: "Atualize sua senha para acessar o painel.",
        });
      return { identity };
    })
    .onError(({ error, code, status }) => {
      if (error instanceof UserConflict)
        return status(409, { error: error.message });
      if (error instanceof ConflictError)
        return status(409, {
          error: error.message,
          conflicts: error.conflicts,
        });
      if (error instanceof z.ZodError) {
        const issues = error.issues.map(
          (i) => i.path.join(".") + ": " + i.message,
        );
        return status(400, { error: "Dados inválidos: " + issues.join("; ") });
      }
      if (code === "PARSE") return status(400, { error: "JSON inválido" });
      if (code === "UNKNOWN") {
        console.error("[Painel] Falha na operação", error.name);
        return status(500, { error: "Não foi possível concluir a operação" });
      }
    })
    .get("/me", ({ identity }) => identity)
    .get("/users", async ({ identity, status }) => {
      if (!identity.admin)
        return status(403, { error: "Somente administradores" });
      return users.list();
    })
    .post("/users", async ({ identity, body, status }) => {
      if (!identity.admin)
        return status(403, { error: "Somente administradores" });
      await users.create(body);
      return status(201, await users.list());
    })
    .patch("/users", async ({ identity, body, status }) => {
      if (!identity.admin)
        return status(403, { error: "Somente administradores" });
      const stillAdmin = await users.changeProfile(identity.user, body);
      return stillAdmin ? users.list() : Response.json(null);
    })
    .get("/panel/events", ({ request }) =>
      events.stream(request.signal, () => store.readRevision()),
    )
    .get("/panel/views/:route", async ({ params, status }) => {
      if (!isPanelRoute(params.route))
        return status(404, { error: "Tela inválida" });
      return Response.json(await store.readView(params.route));
    })
    .get("/panel", async ({ identity, status }) => {
      if (!identity.admin)
        return status(403, { error: "Somente administradores" });
      const panel = await store.readCurrent();
      return Response.json(
        panel && { state: panel.state, revision: panel.revision },
      );
    })
    .post("/panel", async ({ body, identity, status }) => {
      if (!identity.admin)
        return status(403, { error: "Somente administradores" });
      await store.initialize(incomingPanel.parse(body), identity.user);
      events.publish({ revision: 0, domains: ["*"] });
      return { ok: true };
    })
    .put("/panel", async ({ body, identity, status }) => {
      if (!identity.admin)
        return status(403, { error: "Somente administradores" });
      const input = replacement.parse(body);
      const panel = await store.replace(
        input.state,
        input.revision,
        identity.user,
      );
      events.publish({ revision: panel.revision, domains: ["*"] });
      return { state: panel.state, revision: panel.revision };
    })
    .patch("/panel", async ({ body, identity }) => {
      const { changes, revision, route } = patch.parse(body);
      const panel = await store.save(changes, revision, identity.user);
      events.publish({
        revision: panel.revision,
        domains: [...new Set(changes.map((change) => change.module))],
      });
      return {
        state: projectViewState(route, panel.state),
        revision: panel.revision,
      };
    })
    .get("/history", async ({ identity, status }) => {
      if (!identity.admin)
        return status(403, { error: "Somente administradores" });
      const panel = await store.read();
      return (
        panel?.history.map(({ revision, author, at }) => ({
          revision,
          author,
          at,
        })) ?? []
      );
    })
    .post("/restore", async ({ body, identity, status }) => {
      if (!identity.admin)
        return status(403, { error: "Somente administradores" });
      const { target, revision } = restore.parse(body);
      const panel = await store.read();
      const entry = panel?.history.find((item) => item.revision === target);
      if (!entry) return status(404, { error: "Revisão não encontrada" });
      const restored = await store.replace(
        entry.state,
        revision,
        identity.user,
      );
      events.publish({ revision: restored.revision, domains: ["*"] });
      return { state: restored.state, revision: restored.revision };
    });
}
