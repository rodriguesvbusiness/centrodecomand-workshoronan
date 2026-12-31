import type { ChangeEvent } from "react";
import type { PanelState } from "../../src/client";
import type { State } from "../../src/changes";
import type { Metrics } from "../shared/page";
import type { ExportFile } from "../data/exportFiles";
type Props = {
  S: PanelState;
  P: Metrics;
  close: () => void;
  toast: (message: string) => void;
  onImport: (state: State) => void;
};
import { Field } from "../ui/Fields";
import { exportFiles } from "../data/exportFiles";

export function Exporter({ S, P, close, toast, onImport }: Props) {
  const files = exportFiles(S, P);
  const save = (f: ExportFile) => {
    const data = f[2]();
    try {
      const u = URL.createObjectURL(new Blob([data], { type: f[3] + ";charset=utf-8" })),
        a = document.createElement("a");
      a.href = u;
      a.download = f[1];
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(u), 1500);
      toast("Download iniciado: " + f[1]);
    } catch (e) {
      toast("Não foi possível baixar.");
    }
  };
  const imp = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    file.text().then((t) => {
      try {
        const d: State = JSON.parse(t);
        if (!d.meta || !d.lots || !d.costs) throw 0;
        onImport(d);
        close();
      } catch (x) {
        toast("Arquivo inválido: use um JSON exportado por este painel.");
      }
    });
  };
  return (
    <div className="modal" onClick={(e) => e.target === e.currentTarget && close()}>
      <div role="dialog" aria-label="Exportar e importar">
        <div className="row" style={{ justifyContent: "space-between" }}>
          <h3>Exportar e importar</h3>
          <button onClick={close}>Fechar</button>
        </div>
        <div className="stack-list">
          {files.map((f) => (
            <div
              key={f[1]}
              className="row"
              style={{
                justifyContent: "space-between",
                borderBottom: "1px solid var(--ln)",
                paddingBottom: "8px",
              }}
            >
              <span>{f[0]}</span>
              <div className="row">
                <button onClick={() => save(f)}>Baixar</button>
                <button
                  className="ghost"
                  onClick={() =>
                    navigator.clipboard.writeText(f[2]()).then(
                      () => toast("Copiado."),
                      () => toast("Cópia recusada pelo navegador."),
                    )
                  }
                >
                  Copiar
                </button>
              </div>
            </div>
          ))}
        </div>
        <Field l="Importar JSON exportado deste painel">
          <input type="file" accept="application/json,.json" onChange={imp} />
        </Field>
        <p className="small muted">
          A importação substitui os dados abertos. Não há integração ativa com checkout, CRM externo
          ou gerenciador de anúncios.
        </p>
      </div>
    </div>
  );
}
