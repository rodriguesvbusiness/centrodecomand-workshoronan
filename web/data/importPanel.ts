import type { State } from "../../src/changes";
import { merge } from "./migrate";

export function confirmImport(data: State) {
  const legacy = data.v === 1 || data.v === undefined;
  if (!legacy && data.v !== 2) throw new Error("Versão do arquivo não suportada.");
  const meta = data.meta as { name?: unknown } | undefined;
  if (
    legacy &&
    (![data.sales, data.costs, data.lots].every(Array.isArray) || typeof meta?.name !== "string")
  ) {
    throw new Error(
      "Arquivo antigo incompleto. Verifique os dados do evento, as vendas, os custos e os lotes.",
    );
  }
  const warning = legacy
    ? "A migração atualiza os lotes e o orçamento de referência. Preserve o arquivo original. "
    : "";
  if (
    !confirm(warning + "Substituir os dados compartilhados? A versão anterior ficará no histórico.")
  )
    return;
  return legacy ? (merge(data) as State) : data;
}
