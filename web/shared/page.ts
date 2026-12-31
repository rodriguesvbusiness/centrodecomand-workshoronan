import type { PanelState } from "../../src/client";
import type { PanelRoute } from "../../src/panel-views";
import type { compute } from "../../src/calculations";

export type Metrics = ReturnType<typeof compute>;
export type PageProps<Fields extends object = object, Values extends object = object> = {
  S: PanelState & Fields;
  P: Values;
  mut: (edit: (state: PanelState & Fields) => void) => void;
  go: (route: PanelRoute) => void;
};
