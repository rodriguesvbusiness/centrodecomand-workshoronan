export interface DreCost {
  tipo: string;
  status: string;
  val: number;
  pago?: number | string | null;
}

export const BCOMMIT = ["Valor negociado confirmado", "Contratado", "Pago parcialmente", "Pago"];
const committed = new Set(BCOMMIT);

export function dreCostTotals(costs: readonly DreCost[], excess: number) {
  const projectedByType = new Map<string, number>();
  const realizedByType = new Map<string, number>();
  let realizedTotal = 0;
  for (const cost of costs) {
    projectedByType.set(cost.tipo, (projectedByType.get(cost.tipo) ?? 0) + cost.val);
    if (committed.has(cost.status) || Number(cost.pago) > 0) {
      realizedByType.set(cost.tipo, (realizedByType.get(cost.tipo) ?? 0) + cost.val);
      realizedTotal += cost.val;
    }
  }
  return {
    projected: (type: string) =>
      (projectedByType.get(type) ?? 0) + (type === "Custo variável" ? excess : 0),
    realized: (type: string) => realizedByType.get(type) ?? 0,
    realizedTotal,
  };
}
