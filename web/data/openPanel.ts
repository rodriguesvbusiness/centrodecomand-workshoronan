import type { PanelApi } from "../../src/client";
import type { PanelRoute } from "../../src/panel-views";
import { migrate } from "./migrate";
import { seed } from "./seed";

export async function openPanel(api: PanelApi, route: PanelRoute) {
  let initial = await api.readView(route);
  if (initial) return initial;
  const identity = await api.me();
  if (!identity.admin) throw new Error("O administrador ainda não inicializou o painel.");
  try {
    await api.initialize(migrate(seed()));
  } catch (error) {
    initial = await api.readView(route);
    if (initial) return initial;
    throw error;
  }
  initial = await api.readView(route);
  if (!initial) throw new Error("Não foi possível inicializar o painel.");
  return initial;
}
