import type { CSSProperties, ReactNode } from "react";

type ChartValue = number | null | undefined;
type Formatter = (value: ChartValue) => string;
interface ChartItem {
  l: string;
  v: ChartValue;
  m?: ChartValue;
  c?: string;
}
interface ChartProps {
  items: ChartItem[];
  fmt?: Formatter;
}
type ColorStyle = CSSProperties & { "--c"?: string };

import { INFOC } from "../shared/options";
import { brl, pct, num } from "../shared/format";
import { N, sum } from "../../src/calculations";

const Tag = ({ s }: { s: string }) => (
  <span className={"tag t-" + ((INFOC as Record<string, string>)[s] || "mut")}>{s}</span>
);
const Kpi = ({
  l,
  v,
  sub,
  tone,
}: {
  l: ReactNode;
  v: ReactNode;
  sub?: ReactNode;
  tone?: string;
}) => (
  <div className={"kpi " + (tone || "")}>
    <span>{l}</span>
    <b>{v}</b>
    {sub ? <small>{sub}</small> : null}
  </div>
);
const ProgressBar = ({ v, max, c }: { v: number; max: number; c?: string }) => (
  <div className="prog">
    <i
      style={{
        width: Math.max(0, Math.min(100, max ? (v / max) * 100 : 0)) + "%",
        background: c || undefined,
      }}
    />
  </div>
);
const Bars = ({ items, fmt, max }: ChartProps & { max?: number }) => {
  const m = max || Math.max(1, ...items.map((i) => Math.max(N(i.v), N(i.m))));
  return (
    <div className="bars">
      {items.map((i) => (
        <div className="bar" key={i.l}>
          <span>{i.l}</span>
          <div className="tr">
            {i.m != null ? <u style={{ width: (N(i.m) / m) * 100 + "%" }} /> : null}
            <i style={{ width: Math.min(100, (N(i.v) / m) * 100) + "%", background: i.c }} />
          </div>
          <em>
            {(fmt || brl)(i.v)}
            {i.m != null ? " / " + (fmt || brl)(i.m) : ""}
          </em>
        </div>
      ))}
    </div>
  );
};
const StackedBar = ({ items, fmt }: ChartProps) => {
  const t = sum(items, (i) => i.v) || 1;
  return (
    <div>
      <div className="stk">
        {items.map((i) => (
          <i key={i.l} title={i.l} style={{ width: (N(i.v) / t) * 100 + "%", background: i.c }} />
        ))}
      </div>
      <div className="lg">
        {items.map((i) => (
          <span key={i.l} style={{ "--c": i.c } as ColorStyle}>
            {i.l}: {(fmt || brl)(i.v)} ({pct((N(i.v) / t) * 100)})
          </span>
        ))}
      </div>
    </div>
  );
};
const ColumnChart = ({ items, fmt, legend }: ChartProps & { legend?: [string, string][] }) => {
  const m = Math.max(1, ...items.map((i) => Math.max(N(i.v), N(i.m))));
  return (
    <div>
      <div className="cols">
        {items.map((i) => (
          <div key={i.l} title={i.l + ": " + (fmt || num)(i.v)}>
            <small>{N(i.v) ? (fmt || num)(i.v) : ""}</small>
            <span
              style={{
                display: "flex",
                gap: "2px",
                alignItems: "flex-end",
                width: "100%",
                justifyContent: "center",
                height: "100%",
              }}
            >
              {i.m != null ? (
                <i className="m" style={{ height: (N(i.m) / m) * 100 + "%" }} />
              ) : null}
              <i style={{ height: (N(i.v) / m) * 100 + "%" }} />
            </span>
            <span>{i.l}</span>
          </div>
        ))}
      </div>
      {legend ? (
        <div className="lg">
          {legend.map(([l, c]) => (
            <span key={l} style={{ "--c": c } as ColorStyle}>
              {l}
            </span>
          ))}
        </div>
      ) : null}
    </div>
  );
};
const Empty = ({ t }: { t: ReactNode }) => (
  <p className="muted small" style={{ margin: "6px 0" }}>
    {t}
  </p>
);
const chartColors = ["var(--az)", "var(--c2)", "var(--c3)", "var(--c4)", "#B07A00", "#7A7870"];
const StatusLabel = ({ t }: { t: string }) => (
  <span
    className={
      "tag t-" +
      ((
        { Realizado: "ok", Projeção: "warn", Meta: "az", Simulação: "warn" } as Record<
          string,
          string
        >
      )[t] || "mut")
    }
  >
    {t}
  </span>
);
export { Tag, Kpi, ProgressBar, Bars, StackedBar, ColumnChart, Empty, chartColors, StatusLabel };
