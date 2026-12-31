import { test, expect } from "bun:test";
import { MongoClient } from "mongodb";
import { PanelStore, ConflictError } from "../src/store";
import { diff } from "../src/domain";
const uri = process.env.TEST_MONGO_URL;
test.skipIf(!uri)(
  "MongoDB standalone: concorrência e substituição obsoleta",
  async () => {
    const client = new MongoClient(uri!);
    await client.connect();
    const database = `teste_${crypto.randomUUID().replaceAll("-", "")}`;
    try {
      const store = new PanelStore(client, database),
        base = {
          meta: { name: "Fictício" },
          lots: [],
          costs: [],
          crm: [
            { id: "a", v: 0 },
            { id: "b", v: 0 },
          ],
        };
      await store.initialize(base, "admin");
      const a = structuredClone(base),
        b = structuredClone(base);
      a.crm[0]!.v = 1;
      b.crm[1]!.v = 2;
      await Promise.all([
        store.save(diff(base, a), 0, "a"),
        store.save(diff(base, b), 0, "b"),
      ]);
      expect((await store.read())?.state.crm).toEqual([
        { id: "a", v: 1 },
        { id: "b", v: 2 },
      ]);
      await expect(store.save(diff(base, a), 0, "a")).rejects.toBeInstanceOf(
        ConflictError,
      );
      await expect(store.replace(base, 0, "admin")).rejects.toBeInstanceOf(
        ConflictError,
      );
      expect((await store.read())?.history).toHaveLength(3);
    } finally {
      await client.db(database).dropDatabase();
      await client.close();
    }
  },
);

test.skipIf(!uri)(
  "rotação preserva a revisão anterior e rejeita revisão expirada",
  async () => {
    const client = new MongoClient(uri!);
    await client.connect();
    const database = `teste_${crypto.randomUUID().replaceAll("-", "")}`;
    try {
      const store = new PanelStore(client, database);
      const initial = {
        meta: { name: "Teste" },
        lots: [],
        costs: [],
        crm: [],
        payload: "x".repeat(120000),
      };
      await store.initialize(initial, "admin");
      for (let i = 0; i < 105; i++) {
        const panel = (await store.read())!;
        const next = { ...panel.state, counter: i };
        await store.save(diff(panel.state, next), panel.revision, "editor");
      }
      const panel = (await store.read())!;
      expect(panel.history.length).toBeLessThan(100);
      expect(panel.history.at(-2)?.revision).toBe(104);
      await expect(
        store.save(diff(initial, { ...initial, counter: 1000 }), 0, "editor"),
      ).rejects.toBeInstanceOf(ConflictError);
      const restored = await store.replace(
        panel.history.at(-2)!.state,
        panel.revision,
        "admin",
      );
      expect(restored.state.counter).toBe(103);
    } finally {
      await client.db(database).dropDatabase();
      await client.close();
    }
  },
  60000,
);

test.skipIf(!uri)(
  "MongoDB mescla leads distintos e rejeita conflito no mesmo lead",
  async () => {
    const client = new MongoClient(uri!);
    await client.connect();
    const database = `teste_${crypto.randomUUID().replaceAll("-", "")}`;
    try {
      const store = new PanelStore(client, database);
      const base = {
        meta: {},
        lots: [],
        costs: [],
        sp: {
          quotas: [],
          leads: [
            { id: "a", value: 0 },
            { id: "b", value: 0 },
          ],
        },
      };
      await store.initialize(base, "admin");
      const a = structuredClone(base),
        b = structuredClone(base);
      a.sp.leads[0]!.value = 1;
      b.sp.leads[1]!.value = 2;
      await Promise.all([
        store.save(diff(base, a), 0, "a"),
        store.save(diff(base, b), 0, "b"),
      ]);
      expect(
        ((await store.read())!.state.sp as typeof base.sp).leads.map(
          (lead) => lead.value,
        ),
      ).toEqual([1, 2]);
      await expect(store.save(diff(base, a), 0, "a")).rejects.toBeInstanceOf(
        ConflictError,
      );
      expect(await store.readCurrent()).not.toHaveProperty("history");
    } finally {
      await client.db(database).dropDatabase();
      await client.close();
    }
  },
);

test.skipIf(!uri)("MongoDB projeta somente os campos da tela", async () => {
  const client = new MongoClient(uri!);
  await client.connect();
  const database = `teste_${crypto.randomUUID().replaceAll("-", "")}`;
  try {
    const store = new PanelStore(client, database);
    await store.initialize(
      {
        meta: { name: "Teste" },
        lots: [],
        costs: [],
        decisions: [{ id: "d" }],
        crm: [{ id: "c" }],
      },
      "admin",
    );
    const view = await store.readView("decisoes");
    expect(view?.revision).toBe(0);
    expect(view?.state.decisions).toEqual([{ id: "d" }]);
    expect(view?.state).not.toHaveProperty("crm");
    expect(view?.state).not.toHaveProperty("costs");
    expect(view).not.toHaveProperty("history");
    expect(view).not.toHaveProperty("_id");
  } finally {
    await client.db(database).dropDatabase();
    await client.close();
  }
});
