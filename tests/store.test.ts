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
