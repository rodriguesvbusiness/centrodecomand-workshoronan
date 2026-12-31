import type { ComponentType } from "react";
import type { PageProps } from "./shared/page";
import { Suspense, useEffect } from "react";
import { useNavigate } from "react-router";
import { modules } from "./routes";
import type { PanelState } from "../src/client";
import type { calculateViewMetrics } from "../src/view-metrics";
import type { PanelRoute } from "../src/panel-views";
import type { Mutate } from "./hooks/usePanel";

type Props = {
  route: PanelRoute;
  state: PanelState;
  metrics: ReturnType<typeof calculateViewMetrics>;
  mutate: Mutate;
};
export function PanelRoutes({ route, state, metrics, mutate }: Props) {
  const navigate = useNavigate();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [route]);
  // A rota determina os campos e as métricas disponíveis para o componente carregado.
  const Page = modules.find((item) => item.id === route)?.Page as
    ComponentType<PageProps> | undefined;
  if (!Page) return null;
  const props = { S: state, P: metrics, mut: mutate, go: (id: string) => navigate("/" + id) };
  return (
    <Suspense fallback={<main aria-busy="true">Carregando…</main>}>
      <main data-module={route}>
        <Page {...props} />
      </main>
    </Suspense>
  );
}
