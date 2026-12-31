import { useEffect, useRef, useState } from "react";

export function useToast() {
  const [message, setMessage] = useState("");
  const timeout = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timeout.current), []);
  function toast(text: string) {
    setMessage(text);
    window.clearTimeout(timeout.current);
    timeout.current = window.setTimeout(() => setMessage(""), 4200);
  }
  return { message, toast };
}
