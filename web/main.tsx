import { createRoot } from "react-dom/client";
import {
  createHashRouter,
  redirect,
  RouterProvider,
  useMatches,
  useRouteError,
} from "react-router";
import { api, type Identity, type Panel } from "../src/client";
import { isPanelRoute, type PanelRoute } from "../src/panel-views";
import { EmptyPanel } from "./EmptyPanel";
import { modules } from "./routes";
import { App } from "./App";
import "../theme.css";
import "./styles/layout.css";
import "./styles/forms.css";
import "./styles/charts.css";
import "./styles/controls.css";
import "./styles/modules.css";
import "./styles/responsive.css";

function Shell() {
  const matches = useMatches();
  const identity = matches[0]?.loaderData as Identity;
  const data = matches[1]?.loaderData as { route: PanelRoute; panel: Panel | null };
  if (!data.panel) return <EmptyPanel api={api} identity={identity} />;
  return <App api={api} identity={identity} route={data.route} initial={data.panel} />;
}
function RouteError() {
  const error = useRouteError();
  return (
    <main role="alert">
      {error instanceof Error ? error.message : "Não foi possível abrir o painel."}{" "}
      <a href="/">Tentar novamente</a>
    </main>
  );
}
const router = createHashRouter([
  {
    id: "root",
    path: "/",
    loader: () => api.me(),
    Component: Shell,
    ErrorBoundary: RouteError,
    shouldRevalidate: ({ currentUrl, nextUrl }) => currentUrl.href === nextUrl.href,
    children: [
      ...modules.map(({ id }) => ({
        path: id,
        loader: async () => {
          if (!isPanelRoute(id)) throw new Error("Tela inválida");
          return { route: id, panel: await api.readView(id) };
        },
        shouldRevalidate: ({ currentUrl, nextUrl }: { currentUrl: URL; nextUrl: URL }) =>
          currentUrl.pathname !== nextUrl.pathname || currentUrl.search === nextUrl.search,
      })),
      ...Object.entries({ lancamento: "marketing", trafego: "marketing", gestao: "tarefas" }).map(
        ([from, to]) => ({ path: from, loader: () => redirect("/" + to) }),
      ),
      { index: true, loader: () => redirect("/visao-geral") },
      { path: "*", loader: () => redirect("/visao-geral") },
    ],
  },
]);
createRoot(document.getElementById("root")!).render(<RouterProvider router={router} />);
