import { useEffect, useRef } from "react";
import { panelUpdatePolicy, viewInvalidated, type PanelRoute } from "../../src/panel-views";
import type { PanelNotice } from "../../src/panel-events";

export function useLivePanel(
  route: PanelRoute,
  revision: number,
  blocked: boolean,
  refresh: () => Promise<void>,
) {
  const latest = useRef({ revision, blocked, refresh });
  latest.current = { revision, blocked, refresh };
  const resume = useRef<() => void>(() => {});

  useEffect(() => {
    if (panelUpdatePolicy[route] !== "live") return;
    let closed = false;
    let announced = -1;
    let running = false;
    const focused = () =>
      document.activeElement?.matches("input,textarea,select,[contenteditable=true]");

    async function sync() {
      if (closed || running || latest.current.blocked || focused()) return;
      if (announced <= latest.current.revision) return;
      const target = announced;
      running = true;
      try {
        await latest.current.refresh();
      } catch {
        // O erro é apresentado pelo editor. Uma reconexão ou o próximo aviso tenta novamente.
        return;
      } finally {
        running = false;
      }
      if (announced > target) void sync();
    }

    function announce(value: number) {
      if (!Number.isSafeInteger(value) || value < 0) return;
      announced = Math.max(announced, value);
      void sync();
    }

    resume.current = sync;
    const source = new EventSource("/api/panel/events");
    source.addEventListener("revision", (event) => announce(Number((event as MessageEvent).data)));
    source.addEventListener("panel", (event) => {
      const notice: PanelNotice = JSON.parse((event as MessageEvent).data);
      if (viewInvalidated(route, notice.domains)) announce(notice.revision);
    });
    const blur = () => {
      setTimeout(sync, 0);
    };
    document.addEventListener("focusout", blur);
    return () => {
      closed = true;
      source.close();
      document.removeEventListener("focusout", blur);
      resume.current = () => {};
    };
  }, [route]);

  useEffect(() => {
    if (!blocked) resume.current();
  }, [blocked, revision]);
}
