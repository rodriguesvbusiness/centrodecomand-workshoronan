import type { PricingProps } from "./pricing/types";
import { ModuleTabs } from "../ui/ModuleTabs";
import { PageHeading } from "../ui/Layout";
import { Lots } from "./pricing/Lots";
import { Occupancy } from "./pricing/Occupancy";
import { Practical } from "./pricing/Practical";

function Pricing({ S, P, mut }: PricingProps) {
  return (
    <>
      <PageHeading
        t="Ingressos"
        a="e precificação."
        p="Categoria única com lotes progressivos. Os lotes dividem um estoque global limitado pelas vagas comercializáveis."
      />
      <ModuleTabs
        panels={{
          Lotes: () => <Lots S={S} P={P} mut={mut} />,
          Ocupação: () => <Occupancy S={S} P={P} mut={mut} />,
          "Imersão prática": () => <Practical S={S} P={P} mut={mut} />,
        }}
      />
    </>
  );
}
export default Pricing;
