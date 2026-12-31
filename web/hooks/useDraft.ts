import { useEffect, useState } from "react";
import type { Panel } from "../../src/client";

type Draft = { base: Panel; json: string; at: number };

function readDraft(key: string, saved: string): Draft | null {
  try {
    const draft: Draft | null = JSON.parse(localStorage.getItem(key) || "null");
    if (!draft?.base?.state || draft.json === saved || !JSON.parse(draft.json)?.meta) return null;
    return draft;
  } catch {
    return null;
  }
}

export function useDraft(user: string, base: Panel, json: string, saved: string) {
  const key = "obwrm27-draft:" + user + ":evento";
  const [draft, setDraft] = useState(() => readDraft(key, saved));
  useEffect(() => {
    if (draft) return;
    if (json === saved) {
      try {
        localStorage.removeItem(key);
      } catch {
        /* Armazenamento indisponível. */
      }
      return;
    }
    function store() {
      try {
        localStorage.setItem(key, JSON.stringify({ base, json, at: Date.now() }));
      } catch {
        /* A edição continua em memória se o navegador bloquear o armazenamento. */
      }
    }
    function beforeUnload(event: BeforeUnloadEvent) {
      store();
      event.preventDefault();
      event.returnValue = "";
    }
    const timer = setTimeout(store, 600);
    window.addEventListener("beforeunload", beforeUnload);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("beforeunload", beforeUnload);
    };
  }, [key, base, json, saved, draft]);
  return { draft, clearDraft: () => setDraft(null) };
}
