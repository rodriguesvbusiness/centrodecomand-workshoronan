import { useEffect, useRef, useState, type ReactNode } from "react";
import type { PanelApi } from "../../src/client";
import { TabBar } from "../ui/ModuleTabs";
import { Users } from "./Users";
import "./settings.css";

const tabs = ["Usuários", "Exportar/Importar"] as const;
type Props = {
  api: Pick<PanelApi, "listUsers" | "createUser">;
  children: (close: () => void) => ReactNode;
};

export function Settings({ api, children }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)}>Configurações</button>
      {open && (
        <SettingsDialog api={api} close={() => setOpen(false)}>
          {children}
        </SettingsDialog>
      )}
    </>
  );
}

function SettingsDialog({ api, children, close }: Props & { close: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [tab, setTab] = useState<(typeof tabs)[number]>("Usuários");
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  return (
    <dialog className="settings" ref={dialog} aria-labelledby="settings-title" onClose={close}>
      <div className="row settings-heading">
        <h2 id="settings-title">Configurações</h2>
        <button onClick={close}>Fechar</button>
      </div>
      <TabBar labels={tabs} active={tab} onSelect={setTab} />
      <section role="tabpanel" aria-label={tab}>
        {tab === "Usuários" ? <Users api={api} /> : children(close)}
      </section>
    </dialog>
  );
}
