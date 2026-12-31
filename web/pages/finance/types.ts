import type { PageProps, Metrics } from "../../shared/page";
import type { PanelCalculations } from "../../../src/calculation-types";
type Num = number | null;
type Cost = PanelCalculations["costs"][number] & {
  cat: string;
  desc: string;
  forn: string;
  resp: string;
  venc: string;
  forma: string;
  obs: string;
  ref: string;
  orc: Num;
  contr: Num;
  pago: Num;
};
export type FinanceFields = {
  costs: Cost[];
  vastoAlt: { sem: Num; almoco: Num };
  meta: { extraCost: Num; feeOnSponsor: boolean };
  fees: {
    mode: string;
    total: Num;
    validated: boolean;
    src: Record<"ws" | "pr" | "sp" | "ot", { imp: Num; tax: Num }>;
    methods: { id: string; name: string; rate: Num }[];
  };
  otherRev: { id: string; desc: string; v: Num; recv: Num; date: string; status: string }[];
};
export type FinanceProps = Omit<
  PageProps<
    FinanceFields,
    Pick<
      Metrics,
      | "O"
      | "cC"
      | "cP"
      | "costTot"
      | "costTotals"
      | "costs"
      | "excessLine"
      | "margin"
      | "orcTot"
      | "plan"
      | "profit"
      | "real"
      | "realMargin"
      | "realProfit"
    >
  >,
  "go"
>;
