import { createUsers } from "./src/users";
import { adminEmailsSchema, ProfileConfigError } from "./src/profiles";
import { MongoClient } from "mongodb";
import { z } from "zod";
import { createAuth } from "./src/auth";
import { createApp } from "./src/app";
import { PanelStore } from "./src/store";
import { createSetup } from "./src/setup";

const startedAt = performance.now();
console.info(`[Painel] Iniciando com Bun ${Bun.version} e Elysia...`);

const config = z
  .object({
    SETUP_TOKEN: z
      .union([z.literal(""), z.string().min(32).max(256)])
      .optional(),
    MONGO_URL: z.string().min(1),
    MONGO_DATABASE: z.string().trim().min(1).default("painel"),
    BASE_URL: z.url({ protocol: /^https?$/ }),
    BETTER_AUTH_SECRET: z.string().min(32),
    ADMIN_EMAILS: adminEmailsSchema,
    PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  })
  .safeParse(process.env);

if (!config.success) {
  const fields = config.error.issues.map((issue) => issue.path[0]);
  console.error(
    `[Config] Confira no .env as variáveis ausentes ou inválidas: ${fields.join(", ")}`,
  );
  if (fields.includes("BETTER_AUTH_SECRET")) {
    console.error(
      "[Config] BETTER_AUTH_SECRET exige pelo menos 32 caracteres. Veja o comando no README.",
    );
  }
  process.exit(1);
}

const {
  MONGO_URL,
  MONGO_DATABASE,
  BASE_URL,
  BETTER_AUTH_SECRET,
  ADMIN_EMAILS,
  PORT,
} = config.data;
const origin = new URL(BASE_URL).origin;
if (!(await Bun.file("dist/index.html").exists())) {
  console.error("[Frontend] Falta dist/index.html. Execute bun run build.");
  process.exit(1);
}
let client: MongoClient | undefined;
let stage = "MongoDB";
try {
  console.info("[MongoDB] Conectando...");
  client = new MongoClient(MONGO_URL);
  await client.connect();
  await client.db(MONGO_DATABASE).command({ ping: 1 });
  console.info(`[MongoDB] Conectado ao banco ${MONGO_DATABASE}`);

  stage = "Aplicação";
  const auth = createAuth(client, MONGO_DATABASE, BASE_URL, BETTER_AUTH_SECRET);
  const users = await createUsers(
    client.db(MONGO_DATABASE),
    auth,
    ADMIN_EMAILS,
  );
  const setup = users.firstAdmin
    ? createSetup(
        client.db(MONGO_DATABASE),
        auth,
        origin,
        users.firstAdmin,
        config.data.SETUP_TOKEN,
      )
    : undefined;
  const needsSetup = await setup?.pending();
  const app = createApp(
    auth,
    new PanelStore(client, MONGO_DATABASE),
    users,
    origin,
    { setup },
  );
  stage = "HTTP";
  app.listen(PORT, (server) => {
    const elapsed = Math.round(performance.now() - startedAt);
    console.info(
      `[HTTP] Servidor pronto na porta ${server.port} em ${elapsed} ms`,
    );
    console.info(
      needsSetup
        ? `[Painel] Primeiro acesso em ${origin}/setup`
        : `[Painel] Acesse ${origin}/`,
    );
    if (process.stdout.isTTY)
      console.info("[Painel] Pressione Ctrl+C para encerrar.");
  });
} catch (error) {
  const code =
    error instanceof Error && "code" in error ? error.code : undefined;
  if (stage === "MongoDB") {
    console.error(
      code === 18
        ? "[MongoDB] Autenticação recusada. Confira as credenciais de MONGO_URL."
        : "[MongoDB] Falha na conexão. Confira MONGO_URL e, em ambiente local, execute docker compose ps.",
    );
  } else if (error instanceof ProfileConfigError) {
    console.error("[Config]", error.message);
  } else if (code === "EADDRINUSE") {
    console.error(
      `[HTTP] Porta ${PORT} ocupada. Encerre a outra instância ou ajuste PORT e BASE_URL no .env.`,
    );
  } else {
    console.error(
      `[${stage}] Falha ao iniciar (${error instanceof Error ? error.name : "erro desconhecido"}). Confira a configuração do servidor.`,
    );
  }
  await client?.close();
  process.exit(1);
}
