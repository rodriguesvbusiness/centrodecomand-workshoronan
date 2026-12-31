import { useState } from "react";
import { NavLink } from "react-router";
import type { MenuItem } from "../../src/client";
import type { Mutate } from "../hooks/usePanel";
import { modules } from "../routes";
import { MenuEditor } from "./MenuEditor";

const known = new Set(modules.map(({ id }) => id));
export function Sidebar({
  items,
  mutate,
  close,
}: {
  items: MenuItem[];
  mutate: Mutate;
  close: () => void;
}) {
  const [editing, setEditing] = useState(false);
  return (
    <aside className="side" id="menu" aria-label="Menu de módulos">
      <button className="close" aria-label="Fechar menu" onClick={close}>
        ×
      </button>
      <div className="brand">
        <b>Over Barber Academy</b>
        <span>Command Center</span>
      </div>
      <div className="logo-slot">
        Espaço reservado: logos da Over Barber Academy e de Ronan Mendes
      </div>
      {editing ? (
        <MenuEditor items={items} mutate={mutate} done={() => setEditing(false)} />
      ) : (
        <>
          <nav className="nav" aria-label="Módulos">
            {items
              .filter((item) => !item.hidden && known.has(item.id))
              .map(({ id, label }, i) => (
                <NavLink
                  key={id}
                  to={"/" + id}
                  onClick={close}
                  className={({ isActive }) => (isActive ? "on" : "")}
                >
                  <i>{String(i + 1).padStart(2, "0")}</i>
                  {label}
                </NavLink>
              ))}
          </nav>
          <button className="menu-edit" onClick={() => setEditing(true)}>
            Editar menu
          </button>
        </>
      )}
      <small>Visagismo Classe A · modelo reutilizável para próximas edições.</small>
    </aside>
  );
}
