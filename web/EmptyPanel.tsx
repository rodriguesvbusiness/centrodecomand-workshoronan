import { useRevalidator } from "react-router";
import type { Identity, PanelApi } from "../src/client";
import { ImportJson } from "./ui/ImportJson";

type Props = { api: Pick<PanelApi, "initialize" | "logout">; identity: Identity };

export function EmptyPanel({ api, identity }: Props) {
  const { revalidate, state } = useRevalidator();
  return (
    <div className="first-import">
      <main className="card">
        <div className="row">
          <div className="brand">
            <b>Over Barber Academy</b>
            <span>Command Center</span>
          </div>
          <button
            className="ghost"
            onClick={async () => {
              await api.logout();
              location.reload();
            }}
          >
            Sair
          </button>
        </div>
        <div>
          <h1>
            Seu painel está <em>vazio.</em>
          </h1>
          <p className="muted">
            {identity.admin
              ? "Selecione o JSON exportado do painel anterior. Depois da confirmação, os dados ficarão disponíveis para toda a equipe."
              : "Aguarde um administrador importar os dados do evento. Depois, clique em Atualizar."}
          </p>
        </div>
        <div className="row">
          {identity.admin && (
            <ImportJson
              mode="initial"
              onImport={async (data) => {
                await api.initialize(data);
                await revalidate();
              }}
            />
          )}
          <button disabled={state === "loading"} onClick={() => revalidate()}>
            {state === "loading" ? "Atualizando…" : "Atualizar"}
          </button>
        </div>
      </main>
    </div>
  );
}
