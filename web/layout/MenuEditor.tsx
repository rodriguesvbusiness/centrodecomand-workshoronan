import type { MenuItem } from "../../src/client";
import type { Mutate } from "../hooks/usePanel";
import { defaultMenu } from "../routes";

export function MenuEditor({
  items,
  mutate,
  done,
}: {
  items: MenuItem[];
  mutate: Mutate;
  done: () => void;
}) {
  function move(index: number, offset: number) {
    mutate(({ menu }) => {
      const [item] = menu.splice(index, 1);
      if (item) menu.splice(index + offset, 0, item);
    });
  }
  function update(index: number, values: Partial<MenuItem>) {
    mutate(({ menu }) => Object.assign(menu[index]!, values));
  }
  return (
    <div className="nav-edit">
      {items.map(({ id, label, hidden }, i) => (
        <div key={id} className={hidden ? "ne off" : "ne"}>
          <input
            aria-label="Nome no menu"
            value={label}
            onChange={(e) => update(i, { label: e.target.value })}
          />
          <button aria-label="Subir" disabled={i === 0} onClick={() => move(i, -1)}>
            ↑
          </button>
          <button aria-label="Descer" disabled={i === items.length - 1} onClick={() => move(i, 1)}>
            ↓
          </button>
          <button
            title={hidden ? "Mostrar no menu" : "Ocultar do menu"}
            onClick={() => update(i, { hidden: !hidden })}
          >
            {hidden ? "Mostrar" : "Ocultar"}
          </button>
        </div>
      ))}
      <div className="row">
        <button className="menu-edit" onClick={done}>
          Concluir
        </button>
        <button
          className="menu-edit"
          onClick={() =>
            mutate((next) => {
              next.menu = defaultMenu();
            })
          }
        >
          Restaurar padrão
        </button>
      </div>
    </div>
  );
}
