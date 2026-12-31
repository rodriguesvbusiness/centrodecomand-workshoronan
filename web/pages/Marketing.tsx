import type { MarketingProps } from "./marketing/types";
import { ModuleTabs } from "../ui/ModuleTabs";
import { PageHeading } from "../ui/Layout";
import { brl } from "../shared/format";
import { sum, N } from "../../src/calculations";
import { Media } from "./marketing/Media";
import { LaunchPh } from "./marketing/LaunchPh";
import { Perf } from "./marketing/Perf";
import { Channels } from "./marketing/Channels";
import { Traffic } from "./marketing/Traffic";

function Marketing({ S, P, mut }: MarketingProps) {
  return (
    <>
      <PageHeading
        t="Marketing"
        a="e tráfego."
        p={
          "Investimento proposto de " +
          brl(sum(S.traffic.months, (m) => N(m.cap) + N(m.rem))) +
          ", sujeito a ajustes conforme a performance."
        }
      />
      <ModuleTabs
        panels={{
          "Plano de mídia": () => <Media S={S} mut={mut} />,
          Lançamento: () => <LaunchPh S={S} P={P} mut={mut} />,
          Desempenho: () => <Perf S={S} P={P} mut={mut} />,
          Canais: () => <Channels S={S} P={P} mut={mut} />,
          "Simulador de aquisição": () => <Traffic S={S} P={P} mut={mut} only="sim" />,
          Criativos: () => <Traffic S={S} P={P} mut={mut} only="cr" />,
        }}
      />
    </>
  );
}
export default Marketing;
