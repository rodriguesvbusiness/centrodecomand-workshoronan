import type { CSSProperties, ReactNode } from "react";

type NumericValue = number | null | undefined;
interface NumberInputProps {
  v: NumericValue;
  on: (value: number | null) => void;
  step?: number | string;
  min?: number;
  max?: number;
  ph?: string;
  id?: string;
}
interface SliderProps {
  l: ReactNode;
  v: number;
  min: number;
  max: number;
  step?: number;
  on: (value: number) => void;
  fmt?: (value: number) => string;
  id?: string;
}
interface TextListProps {
  items: string[];
  on: (items: string[]) => void;
  ph?: string;
}
interface InlineInputProps {
  v: string | null | undefined;
  on: (value: string) => void;
  area?: boolean;
  style?: CSSProperties;
  ph?: string;
  label?: string;
}

import { num } from "../shared/format";

const NumberInput = ({ v, on, step, min, max, ph, id }: NumberInputProps) => (
  <input
    type="number"
    id={id}
    inputMode="decimal"
    value={v ?? ""}
    step={step || 1}
    min={min}
    max={max}
    placeholder={ph || ""}
    onChange={(e) => on(e.target.value === "" ? null : +e.target.value)}
  />
);
const Field = ({ l, children }: { l: ReactNode; children: ReactNode }) => (
  <label className="f">
    {l}
    {children}
  </label>
);
const Slider = ({ l, v, min, max, step, on, fmt, id }: SliderProps) => (
  <label className="sl">
    <span>
      {l}
      <b>{(fmt || num)(v)}</b>
    </span>
    <input
      type="range"
      id={id}
      min={min}
      max={max}
      step={step || 1}
      value={v ?? 0}
      onChange={(e) => on(+e.target.value)}
    />
  </label>
);
const TextList = ({ items, on, ph }: TextListProps) => (
  <div className="tlist">
    {items.map((t, i) => (
      <div className="row" key={i}>
        <input
          className="ti"
          aria-label="Item"
          value={t}
          placeholder={ph || ""}
          onChange={(e) => {
            const a = [...items];
            a[i] = e.target.value;
            on(a);
          }}
        />
        <button
          className="x"
          aria-label="Remover item"
          onClick={() => on(items.filter((_, j) => j !== i))}
        >
          ×
        </button>
      </div>
    ))}
    <button className="ghost" onClick={() => on([...items, ""])}>
      + Adicionar
    </button>
  </div>
);
const InlineInput = ({ v, on, area, style, ph, label }: InlineInputProps) =>
  area ? (
    <textarea
      className="ei"
      aria-label={label || "Texto"}
      value={v ?? ""}
      placeholder={ph || "Clique para escrever"}
      onChange={(e) => on(e.target.value)}
      style={style}
    />
  ) : (
    <input
      className="ei"
      aria-label={label || "Texto"}
      value={v ?? ""}
      placeholder={ph || "Clique para escrever"}
      onChange={(e) => on(e.target.value)}
      style={style}
    />
  );
export { NumberInput, Field, Slider, TextList, InlineInput };
