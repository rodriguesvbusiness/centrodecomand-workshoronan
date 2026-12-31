import { build } from "vite";

const watcher = await build({ mode: "development", build: { watch: {} } });
if (!("on" in watcher)) throw new Error("O Vite não iniciou em modo de observação.");

// Só anuncie o endereço quando o primeiro build do frontend estiver pronto.
await new Promise<void>((resolve) => {
  watcher.on("event", (event) => {
    if (event.code === "BUNDLE_END") resolve();
  });
});
await import("./index");
