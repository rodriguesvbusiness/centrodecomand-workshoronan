import type { PageProps, Metrics } from "../../shared/page";
import type { PanelCalculations } from "../../../src/calculation-types";
import type { Simulation } from "../../shared/simulation";
import type { FinanceFields } from "../finance/types";
type Num = number | null;
type Lot = PanelCalculations["lots"][number] & {
  q: Record<string, Num>;
  p: Record<string, Num>;
  disc: Num;
  open: string;
  close: string;
  status: string;
  crit: string;
};
type Occ = PanelCalculations["occ"]["cats"][number] & { qty: Num; note: string };
export type PricingFields = Omit<
  PanelCalculations,
  "lots" | "prac" | "occ" | "meta" | "fees" | "costs"
> &
  FinanceFields & {
    lots: Lot[];
    prac: { id: string; name: string; q: Num; p: Num; turn: string }[];
    occ: { cats: Occ[]; overlap: Num };
    meta: PanelCalculations["meta"] &
      FinanceFields["meta"] & {
        physLimit: Num;
        foodLimit: Num;
        extraCost: Num;
        pracCap: Num;
        extraStatus: string;
      };
    pracInfo: Record<"local" | "food" | "court" | "second", string>;
  };
export type PricingProps = Omit<
  PageProps<
    PricingFields,
    Pick<
      Metrics,
      | "O"
      | "avgPr"
      | "avgWs"
      | "both"
      | "catP"
      | "lotStat"
      | "lotsDisc"
      | "lotsQ"
      | "lotsRev"
      | "prQ"
      | "prRev"
      | "resvPr"
      | "resvWs"
      | "soldPr"
      | "soldWs"
    >
  >,
  "go"
>;
export type SimulatorProps = Omit<
  PageProps<
    PricingFields & {
      sim: Simulation & { preset: string };
      scens: { id: string; name: string; vals: Simulation }[];
    },
    Metrics
  >,
  "go"
>;
