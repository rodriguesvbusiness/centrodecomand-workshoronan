import React, { type ReactNode } from "react";

const PageHeading = ({
  t,
  a,
  p,
  children,
}: {
  t: ReactNode;
  a?: ReactNode;
  p?: ReactNode;
  children?: ReactNode;
}) => (
  <div className="hd">
    <div>
      <h1>
        {t} <em>{a}</em>
      </h1>
      {p ? <p>{p}</p> : null}
    </div>
    {children}
  </div>
);
const Chain = ({ items }: { items: ReactNode[] }) => (
  <div className="chain">
    {items.filter(Boolean).map((s, i) => (
      <React.Fragment key={i}>
        {i ? <b>→</b> : null}
        <span>{s}</span>
      </React.Fragment>
    ))}
  </div>
);
export { PageHeading, Chain };
