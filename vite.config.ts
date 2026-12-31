import { defineConfig } from "vite";

export default defineConfig({
  root: "web",
  publicDir: false,
  build: {
    outDir: "../dist",
    emptyOutDir: true,
    // Painel executado inteiramente no navegador, sem React Server Components.
    rolldownOptions: { checks: { moduleLevelDirective: false } },
  },
});
