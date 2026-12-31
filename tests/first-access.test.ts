import { afterEach, expect, test } from "bun:test";
import { MongoClient, type Db } from "mongodb";
import { createApp } from "../src/app";
import { createAuth } from "../src/auth";
import { PanelStore } from "../src/store";
import { createUsers } from "../src/users";

const uri = process.env.TEST_MONGO_URL;

const temporary = "senha-inicial-temporaria";
const personal = "minha-senha-pessoal";
let db: Db | undefined;

afterEach(async () => {
  if (!db) return;
  try {
    await db.dropDatabase();
  } finally {
    await db.client.close();
    db = undefined;
  }
});

async function firstAccess() {
  const client = await MongoClient.connect(uri!);
  db = client.db("teste_" + crypto.randomUUID().replaceAll("-", ""));
  const origin = "http://localhost:3100";
  const email = "primeiro@example.com";
  const auth = createAuth(client, db.databaseName, origin, crypto.randomUUID());
  const users = await createUsers(db, auth, [email]);
  await users.create({ name: "Primeiro", email, password: temporary });
  const app = createApp(
    auth,
    new PanelStore(client, db.databaseName),
    users,
    origin,
    { log: () => {} },
  );
  const call = (path: string, cookie = "", body?: object) =>
    app.handle(
      new Request(origin + path, {
        method: body ? "POST" : "GET",
        headers: { origin, cookie, "content-type": "application/json" },
        body: body && JSON.stringify(body),
      }),
    );
  const login = (password: string) =>
    call("/api/auth/sign-in/email", "", { email, password });
  const cookies = (r: Response) =>
    r.headers
      .getSetCookie()
      .map((c) => c.split(";")[0])
      .join("; ");
  const first = cookies(await login(temporary));
  const change = (
    currentPassword: string,
    newPassword: string,
    session = first,
  ) =>
    call("/api/auth/change-password", session, {
      currentPassword,
      newPassword,
      revokeOtherSessions: false,
    });
  return { first, call, change, login, cookies };
}

test.skipIf(!uri)("validação da senha temporária", async () => {
  const { first, change, call } = await firstAccess();
  expect((await change(temporary, personal, "")).status).toBe(401);
  expect((await change(temporary, temporary)).status).toBe(400);
  expect((await change(temporary, "curta")).status).toBe(400);
  expect((await call("/api/me", first)).status).toBe(403);
});

test.skipIf(!uri)(
  "troca de senha e encerramento das sessões anteriores",
  async () => {
    const { first, call, change, login, cookies } = await firstAccess();
    const second = cookies(await login(temporary));
    expect((await call("/", first)).headers.get("location")).toBe(
      "/atualizar-senha",
    );
    expect((await call("/atualizar-senha")).headers.get("location")).toBe("/");
    for (const path of [
      "/api/me",
      "/api/users",
      "/api/panel",
      "/api/panel/views/crm",
      "/api/panel/events",
      "/assets/example.js",
    ]) {
      expect((await call(path, first)).status).toBe(403);
    }
    expect((await call("/api/users", first, {})).status).toBe(403);
    expect((await change("senha-errada", personal)).status).toBe(400);
    expect((await call("/api/me", first)).status).toBe(403);
    const result = await change(temporary, personal);
    expect(result.status).toBe(200);
    const current = cookies(result);
    expect((await call("/api/users", current)).status).toBe(200);
    expect((await call("/api/me", first)).status).toBe(401);
    expect((await call("/api/me", second)).status).toBe(401);
    expect((await login(temporary)).status).toBe(401);
    expect(
      (await call("/atualizar-senha", current)).headers.get("location"),
    ).toBe("/");
    expect((await change(personal, temporary, current)).status).toBe(403);
  },
  20000,
);
