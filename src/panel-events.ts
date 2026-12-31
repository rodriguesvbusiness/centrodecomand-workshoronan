export type PanelNotice = { revision: number; domains: string[] };

/** Per-process broadcaster; messages never include panel data. */
export function createPanelEvents() {
  const listeners = new Set<(notice: PanelNotice) => void>();
  return {
    publish(notice: PanelNotice) {
      for (const listener of listeners) listener(notice);
    },
    stream(signal: AbortSignal, readRevision: () => Promise<number>) {
      const encoder = new TextEncoder();
      let cleanup = () => {};
      const body = new ReadableStream<Uint8Array>({
        start(controller) {
          let closed = false;
          const send = (text: string) => {
            if (!closed) {
              try {
                controller.enqueue(encoder.encode(text));
              } catch {
                cleanup();
              }
            }
          };
          const listener = (notice: PanelNotice) =>
            send(`event: panel\ndata: ${JSON.stringify(notice)}\n\n`);
          const timer = setInterval(() => send(": keepalive\n\n"), 25000);
          cleanup = () => {
            if (closed) return;
            closed = true;
            clearInterval(timer);
            listeners.delete(listener);
            signal.removeEventListener("abort", cleanup);
            try {
              controller.close();
            } catch {
              /* Already closed. */
            }
          };
          listeners.add(listener);
          signal.addEventListener("abort", cleanup, { once: true });
          if (signal.aborted) return cleanup();
          // Assine antes da consulta para não perder gravações durante a conexão.
          send(": connected\n\n");
          void readRevision().then(
            (revision) => send(`event: revision\ndata: ${revision}\n\n`),
            () => cleanup(),
          );
        },
        cancel() {
          cleanup();
        },
      });
      return new Response(body, {
        headers: {
          "content-type": "text/event-stream; charset=utf-8",
          "cache-control": "no-cache, no-transform",
          "x-accel-buffering": "no",
        },
      });
    },
  };
}
