import type { ReactNode } from "react";

interface KanbanProps<Row extends { id: string }, Key extends keyof Row> {
  items: Row[];
  stages: string[];
  k: Key;
  move: (id: string, stage: string) => void;
  card: (item: Row) => ReactNode;
  open?: (id: string) => void;
  add?: (stage: string) => void;
}

function Kanban<Row extends { id: string }, Key extends keyof Row>({
  items,
  stages,
  k,
  move,
  card,
  open,
  add,
}: KanbanProps<Row, Key>) {
  return (
    <div className="kb">
      {stages.map((st) => {
        const it = items.filter((x) => x[k] === st);
        return (
          <section
            className="col"
            key={st}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const id = e.dataTransfer.getData("text/plain");
              id && move(id, st);
            }}
          >
            <header>
              {st}
              <span>
                {it.length}
                {add ? (
                  <button
                    title={"Novo em " + st}
                    aria-label={"Novo em " + st}
                    onClick={() => add(st)}
                  >
                    +
                  </button>
                ) : null}
              </span>
            </header>
            {it.map((x) => (
              <article
                key={x.id}
                draggable="true"
                onDragStart={(e) => e.dataTransfer.setData("text/plain", x.id)}
                onClick={() => open && open(x.id)}
              >
                {card(x)}
                <select
                  aria-label="Mover para etapa"
                  value={x[k] as string}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) => move(x.id, e.target.value)}
                >
                  {stages.map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              </article>
            ))}
          </section>
        );
      })}
    </div>
  );
}
export { Kanban };
