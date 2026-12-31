import type { FinanceProps } from "./finance/types";
import { ModuleTabs } from "../ui/ModuleTabs";
import { PageHeading } from "../ui/Layout";
import { Budget } from "./finance/Budget";
import { DRE } from "./finance/DRE";
import { Fees } from "./finance/Fees";
import { OtherRev } from "./finance/OtherRev";

function Finance({ S, P, mut }: FinanceProps) {
  return (
    <>
      <PageHeading
        t="Gestão"
        a="financeira."
        p="Orçamento de referência, DRE gerencial, taxas e outras receitas. Tudo recalcula o painel inteiro."
      />
      <ModuleTabs
        panels={{
          Orçamento: () => <Budget S={S} P={P} mut={mut} />,
          "DRE gerencial": () => <DRE S={S} P={P} />,
          "Taxas e impostos": () => <Fees S={S} P={P} mut={mut} />,
          "Outras receitas": () => <OtherRev S={S} P={P} mut={mut} />,
        }}
      />
    </>
  );
}
export default Finance;
