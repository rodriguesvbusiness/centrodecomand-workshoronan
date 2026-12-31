import type { State } from "../../src/changes";

export type ImportMode = "initial" | "replace";

export async function confirmImport(file: File, mode: ImportMode): Promise<State | undefined> {
  const text = await file.text();
  let data: State;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("JSON inválido. Selecione o arquivo exportado pelo painel.");
  }
  if (!data?.meta || !Array.isArray(data.lots) || !Array.isArray(data.costs))
    throw new Error("Arquivo inválido. Selecione um JSON exportado pelo painel.");
  const legacy = data.v === 1 || data.v === undefined;
  if (!legacy && data.v !== 2) throw new Error("Versão do arquivo não suportada.");
  const meta = data.meta as { name?: unknown } | undefined;
  if (legacy && (!Array.isArray(data.sales) || typeof meta?.name !== "string")) {
    throw new Error(
      "Arquivo antigo incompleto. Verifique os dados do evento, as vendas, os custos e os lotes.",
    );
  }
  const warning = legacy
    ? "A conversão do formato antigo preenche campos ausentes e atualiza os lotes e o orçamento de referência. Preserve o original.\n\n"
    : "";
  const question =
    mode === "initial"
      ? "Importar este arquivo como a base compartilhada da equipe?"
      : "Substituir os dados compartilhados? A versão anterior ficará no histórico.";
  if (!confirm(file.name + "\n\n" + warning + question)) return;
  if (!legacy) return data;
  const { merge } = await import("./migrate");
  return merge(data);
}
