import type { ReactNode } from "react";
import { useSearchParams } from "react-router";

type Props = {
  panels: Record<string, () => ReactNode>;
  beforePanel?: (active: string) => ReactNode;
};

export function ModuleTabs({ panels, beforePanel }: Props) {
  const [query, setQuery] = useSearchParams();
  const labels = Object.keys(panels);
  const requested = query.get("aba");
  const active = requested && labels.includes(requested) ? requested : labels[0];
  if (!active) return null;
  return (
    <>
      <div className="tabs" role="tablist">
        {labels.map((label) => (
          <button
            key={label}
            role="tab"
            aria-selected={label === active}
            className={label === active ? "on" : ""}
            onClick={() => setQuery({ aba: label })}
          >
            {label}
          </button>
        ))}
      </div>
      {beforePanel?.(active)}
      {panels[active]!()}
    </>
  );
}
