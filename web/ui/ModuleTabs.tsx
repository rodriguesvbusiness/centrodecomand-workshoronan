import type { ReactNode } from "react";
import { useSearchParams } from "react-router";

type Props = {
  panels: Record<string, () => ReactNode>;
  beforePanel?: (active: string) => ReactNode;
};

export function TabBar<T extends string>({
  labels,
  active,
  onSelect,
}: {
  labels: readonly T[];
  active: T;
  onSelect: (tab: T) => void;
}) {
  return (
    <div className="tabs" role="tablist">
      {labels.map((label) => (
        <button
          key={label}
          type="button"
          role="tab"
          aria-selected={label === active}
          className={label === active ? "on" : ""}
          onClick={() => onSelect(label)}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

export function ModuleTabs({ panels, beforePanel }: Props) {
  const [query, setQuery] = useSearchParams();
  const labels = Object.keys(panels);
  const requested = query.get("aba");
  const active = requested && labels.includes(requested) ? requested : labels[0];
  if (!active) return null;
  return (
    <>
      <TabBar labels={labels} active={active} onSelect={(aba) => setQuery({ aba })} />
      {beforePanel?.(active)}
      {panels[active]!()}
    </>
  );
}
