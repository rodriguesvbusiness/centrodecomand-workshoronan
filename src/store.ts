import { compute } from "./calculations.js";
import { BSON, MongoClient, type Collection } from "mongodb";
import {
  applyChanges,
  diff,
  type Change,
  type State,
  stateSchema,
} from "./domain";

interface Revision {
  state: State;
  author: string;
  at: Date;
  revision: number;
}
interface Panel {
  _id: string;
  revision: number;
  state: State;
  history: Revision[];
}
const MAX_HISTORY_BYTES = 10_000_000;
const MAX_HISTORY_ENTRIES = 100;
function retainHistory(history: Revision[], state: State): Revision[] {
  const retained = history.slice(-MAX_HISTORY_ENTRIES);
  while (
    retained.length > 2 &&
    BSON.calculateObjectSize({ state, history: retained }) > MAX_HISTORY_BYTES
  )
    retained.shift();
  if (BSON.calculateObjectSize({ state, history: retained }) > 15_000_000)
    throw new Error("Painel excede o limite de armazenamento");
  return retained;
}
export class PanelStore {
  private panels: Collection<Panel>;
  constructor(client: MongoClient, database: string) {
    this.panels = client.db(database).collection<Panel>("panels");
  }
  async read(): Promise<Panel | null> {
    return this.panels.findOne({ _id: "evento" });
  }
  async initialize(state: State, author: string): Promise<void> {
    stateSchema.parse(state);
    await this.panels.insertOne({
      _id: "evento",
      revision: 0,
      state,
      history: [{ state, author, at: new Date(), revision: 0 }],
    });
  }
  async save(
    changes: Change[],
    baseRevision: number,
    author: string,
  ): Promise<Panel> {
    for (let tries = 0; tries < 10; tries++) {
      const panel = await this.read();
      if (!panel) throw new Error("Painel não inicializado");
      const baseIndex = panel.history.findIndex(
        (entry) => entry.revision === baseRevision,
      );
      if (baseIndex < 0) throw new ConflictError(["revisão"]);
      const baseline = applyChanges(panel.history[baseIndex]!.state, changes);
      if (baseline.conflicts.length)
        throw new ConflictError(baseline.conflicts);
      stateSchema.parse(baseline.state);
      const touched = panel.history
        .slice(baseIndex + 1)
        .flatMap((entry, i) =>
          diff(panel.history[baseIndex + i]!.state, entry.state),
        );
      const conflicts = changes
        .filter((change) =>
          touched.some(
            (other) =>
              change.module === other.module &&
              (change.id === undefined ||
                other.id === undefined ||
                change.id === other.id),
          ),
        )
        .map((change) =>
          change.id === undefined
            ? change.module
            : `${change.module}/${change.id}`,
        );
      if (conflicts.length) throw new ConflictError(conflicts);
      const result = applyChanges(panel.state, changes);
      if (result.conflicts.length) throw new ConflictError(result.conflicts);
      stateSchema.parse(result.state);

      const state = result.state;
      if (state.v === 2) {
        const day = new Intl.DateTimeFormat("en-CA", {
          timeZone: "America/Fortaleza",
          year: "numeric",
          month: "2-digit",
          day: "2-digit",
        }).format(new Date());
        state.hist = {
          ...(state.hist as Record<string, unknown> | undefined),
          [day]: Math.round(compute(state).profit),
        };
      }
      const revision = panel.revision + 1;
      const history = retainHistory(
        [
          ...panel.history,
          { state: result.state, author, at: new Date(), revision },
        ],
        result.state,
      );
      const updated = await this.panels.findOneAndUpdate(
        { _id: "evento", revision: panel.revision },
        { $set: { state: result.state, revision, history } },
        { returnDocument: "after" },
      );
      if (updated) return updated;
    }
    throw new Error("Muitas alterações simultâneas. Tente novamente.");
  }
  async replace(
    state: State,
    expectedRevision: number,
    author: string,
  ): Promise<Panel> {
    stateSchema.parse(state);
    const panel = await this.read();
    if (!panel || panel.revision !== expectedRevision)
      throw new ConflictError(["painel"]);
    const revision = panel.revision + 1;
    const history = retainHistory(
      [...panel.history, { state, author, at: new Date(), revision }],
      state,
    );
    const updated = await this.panels.findOneAndUpdate(
      { _id: "evento", revision: expectedRevision },
      { $set: { state, revision, history } },
      { returnDocument: "after" },
    );
    if (!updated) throw new ConflictError(["painel"]);
    return updated;
  }
}
export class ConflictError extends Error {
  constructor(public conflicts: string[]) {
    super("Alteração conflitante");
  }
}
