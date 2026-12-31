import { createUsers } from "../src/users";
import { expect, test } from "bun:test";
import { MongoClient } from "mongodb";
import { createAuth } from "../src/auth";
import { createApp } from "../src/app";
import { PanelStore } from "../src/store";
import { createSetup } from "../src/setup";
const uri = process.env.TEST_MONGO_URL;
test.skipIf(!uri)(
  "login, sessão, autorização e importação",
  async () => {
    const client = new MongoClient(uri!);
    await client.connect();
    const db = `teste_${crypto.randomUUID().replaceAll("-", "")}`,
      origin = "http://localhost:3000";
    try {
      const auth = createAuth(
        client,
        db,
        origin,
        "segredo-de-teste-nao-usar-em-producao-123456",
      );
      await auth.api.signUpEmail({
        body: {
          email: "admin@example.com",
          password: "senha-de-teste-forte",
          name: "Admin",
        },
      });
      await auth.api.signUpEmail({
        body: {
          email: "editor@example.com",
          password: "senha-de-teste-forte",
          name: "Editor",
        },
      });
      const logs: string[] = [];
      const store = new PanelStore(client, db);
      const app = createApp(
        auth,
        store,
        await createUsers(client.db(db), auth, [
          "admin@example.com",
          "outra@example.com",
        ]),
        origin,
        {
          log: (message) => logs.push(message),
        },
      );
      const call = (
        path: string,
        method = "GET",
        body?: unknown,
        cookie?: string,
      ) =>
        app.handle(
          new Request(origin + path, {
            method,
            headers: {
              origin,
              ...(body ? { "content-type": "application/json" } : {}),
              ...(cookie ? { cookie } : {}),
            },
            body: body ? JSON.stringify(body) : undefined,
          }),
        );
      expect((await call("/api/users")).status).toBe(401);
      expect((await call("/api/panel")).status).toBe(401);
      expect((await call("/api/panel/views/decisoes")).status).toBe(401);
      expect(
        (
          await call("/api/auth/sign-up/email", "POST", {
            email: "x@example.com",
            password: "password123456",
            name: "x",
          })
        ).status,
      ).toBe(403);
      const login = await call("/api/auth/sign-in/email", "POST", {
        email: "admin@example.com",
        password: "senha-de-teste-forte",
      });
      expect(login.status).toBe(200);
      const cookie = login.headers
        .getSetCookie()
        .map((x) => x.split(";")[0])
        .join("; ");
      expect(cookie).toContain("session_token");
      const emptyView = await call(
        "/api/panel/views/decisoes",
        "GET",
        undefined,
        cookie,
      );
      expect(emptyView.status).toBe(200);
      expect(await emptyView.json()).toBeNull();
      const wrongOrigin = await app.handle(
        new Request(origin + "/api/panel", {
          method: "PATCH",
          headers: {
            cookie,
            origin: "https://other.example.com",
            "content-type": "application/json",
          },
          body: "{}",
        }),
      );
      expect(wrongOrigin.status).toBe(403);
      const initial = {
        meta: { name: "Fictício" },
        lots: [],
        costs: [],
        crm: [],
      };
      expect((await call("/api/panel", "POST", initial, cookie)).status).toBe(
        400,
      );
      await store.initialize(
        { ...initial, decisions: [], secretField: "não projetar" },
        "admin",
      );
      const projected = await call(
        "/api/panel/views/decisoes",
        "GET",
        undefined,
        cookie,
      );
      expect(projected.status).toBe(200);
      const projectedBody = await projected.json();
      expect(projectedBody.state.decisions).toEqual([]);
      expect(projectedBody.state).not.toHaveProperty("secretField");
      expect(
        (await call("/api/panel/views/__proto__", "GET", undefined, cookie))
          .status,
      ).toBe(404);
      const savedView = await call(
        "/api/panel",
        "PATCH",
        {
          revision: 0,
          route: "decisoes",
          changes: [
            {
              module: "decisions",
              before: [],
              after: [{ id: "d" }],
              beforeExists: true,
              afterExists: true,
            },
          ],
        },
        cookie,
      );
      expect(savedView.status).toBe(200);
      const savedBody = await savedView.json();
      expect(savedBody.state.decisions).toEqual([{ id: "d" }]);
      expect(savedBody.state).not.toHaveProperty("secretField");
      const editor = await call("/api/auth/sign-in/email", "POST", {
        email: "editor@example.com",
        password: "senha-de-teste-forte",
      });
      const editorCookie = editor.headers
        .getSetCookie()
        .map((x) => x.split(";")[0])
        .join("; ");
      const nextUser = {
        name: "Outra pessoa",
        email: "outra@example.com",
        password: "Teste#08",
      };
      expect(
        (await call("/api/users", "GET", undefined, editorCookie)).status,
      ).toBe(403);
      expect(
        (await call("/api/users", "POST", nextUser, editorCookie)).status,
      ).toBe(403);
      const register = (fields: Record<string, unknown>) =>
        call("/api/users", "POST", { ...nextUser, ...fields }, cookie);
      expect((await register({ role: "admin" })).status).toBe(400);
      expect((await register({ password: "Teste#7" })).status).toBe(400);
      expect((await register({ email: "EDITOR@example.com" })).status).toBe(
        409,
      );
      const results = await Promise.all([
        register({}),
        register({ email: "other@example.com" }),
      ]);
      expect(results.map((r) => r.status)).toEqual([201, 201]);
      const created = results.find((r) => r.status === 201)!;
      expect(created.headers.has("set-cookie")).toBe(false);
      const list = await (
        await call("/api/users", "GET", undefined, cookie)
      ).json();
      expect(list).not.toHaveProperty("limit");
      expect(list.users).toHaveLength(4);
      for (const user of list.users)
        expect(Object.keys(user).sort()).toEqual(["admin", "email", "name"]);
      expect(list.users[0].admin).toBe(true);
      expect(
        list.users.filter((u: { admin: boolean }) => u.admin),
      ).toHaveLength(1);
      const duplicate = () => register({ email: "mesmo@example.com" });
      const simultaneous = await Promise.all([duplicate(), duplicate()]);
      expect(simultaneous.map((r) => r.status).sort()).toEqual([201, 409]);
      expect(await client.db(db).collection("user").countDocuments()).toBe(5);
      expect((await call("/api/panel", "GET", undefined, cookie)).status).toBe(
        200,
      );
      expect(
        (await call("/api/panel", "GET", undefined, editorCookie)).status,
      ).toBe(403);
      expect(
        (
          await call(
            "/api/panel",
            "PATCH",
            { revision: 1, changes: [] },
            editorCookie,
          )
        ).status,
      ).toBe(400);
      expect(
        (
          await call(
            "/api/panel",
            "PUT",
            { state: initial, revision: 0 },
            editorCookie,
          )
        ).status,
      ).toBe(403);
      expect(
        (await call("/api/panel", "PUT", { state: {}, revision: 0 }, cookie))
          .status,
      ).toBe(400);
      const change = (session: string, email: string, admin: unknown) =>
        call("/api/users", "PATCH", { email, admin }, session);
      const first = "admin@example.com",
        second = "editor@example.com";
      expect((await change(editorCookie, second, true)).status).toBe(403);
      expect((await change(cookie, second, "true")).status).toBe(400);
      expect(
        (await change(cookie, "nao-existe@example.com", true)).status,
      ).toBe(409);
      expect((await change(cookie, first, false)).status).toBe(409);
      expect((await change(cookie, second, true)).status).toBe(200);
      expect(
        (await call("/api/panel", "GET", undefined, editorCookie)).status,
      ).toBe(200);
      expect((await change(cookie, second, false)).status).toBe(200);
      expect(
        (await call("/api/panel", "GET", undefined, editorCookie)).status,
      ).toBe(403);
      expect((await change(cookie, second, true)).status).toBe(200);
      const demotions = await Promise.all([
        change(cookie, first, false),
        change(editorCookie, second, false),
      ]);
      expect(demotions.map((response) => response.status).sort()).toEqual([
        200, 409,
      ]);
      const remaining = demotions[0]!.ok ? second : first;
      const restarted = await createUsers(client.db(db), auth, [
        first,
        second,
        nextUser.email,
      ]);
      expect(
        (await restarted.list()).users
          .filter((u) => u.admin)
          .map((u) => u.email),
      ).toEqual([remaining]);
      expect(
        await (await createUsers(client.db(db), auth, [])).isAdmin(remaining),
      ).toBe(true);
      expect(
        (await call("/api/auth/sign-out", "POST", {}, cookie)).status,
      ).toBe(200);
      expect((await call("/api/panel", "GET", undefined, cookie)).status).toBe(
        401,
      );
      await call("/api/me?private=do-not-print");
      await Bun.sleep(0);
      expect(
        logs.some((line) =>
          /^\[HTTP\] POST \/api\/auth\/sign-in\/email 200 \d+ ms$/.test(line),
        ),
      ).toBe(true);
      expect(logs.join("\n")).not.toMatch(
        /@example|do-not-print|session_token|senha-de-teste|NaN/,
      );
    } finally {
      await client.db(db).dropDatabase();
      await client.close();
    }
  },
  30000,
);

test.skipIf(!uri)(
  "primeiro acesso externo exige HTTPS, código e o e-mail do administrador",
  async () => {
    const client = await MongoClient.connect(uri!);
    const db = client.db("teste_" + crypto.randomUUID().replaceAll("-", ""));
    try {
      const origin = "https://painel.example.org";
      const admin = "admin@example.com";
      const token = crypto.randomUUID();
      const auth = createAuth(
        client,
        db.databaseName,
        origin,
        crypto.randomUUID(),
      );
      expect(createSetup(db, auth, origin, admin)).toBeUndefined();
      expect(
        createSetup(db, auth, "http://painel.example.org", admin, token),
      ).toBeUndefined();
      const setup = createSetup(db, auth, origin, admin, token);
      const app = createApp(
        auth,
        new PanelStore(client, db.databaseName),
        await createUsers(db, auth, [admin]),
        origin,
        { setup, log: () => {} },
      );
      const send = (email: string, code?: string, password = "Teste#08") =>
        app.handle(
          new Request(origin + "/api/setup", {
            method: "POST",
            headers: { origin, "content-type": "application/json" },
            body: JSON.stringify({
              name: "Teste",
              email,
              password,
              code,
            }),
          }),
        );
      expect((await send(admin)).status).toBe(403);
      expect((await send("outro@example.org", token)).status).toBe(403);
      expect((await send(admin, token, "Teste#7")).status).toBe(400);
      expect((await send(admin, token)).status).toBe(200);
      expect((await send(admin, token)).status).toBe(409);
      expect(await db.collection("user").countDocuments()).toBe(1);
      const migrated = await createUsers(db, auth, []);
      expect(await migrated.isAdmin(admin)).toBe(true);
    } finally {
      await db.dropDatabase();
      await client.close();
    }
  },
  30000,
);
