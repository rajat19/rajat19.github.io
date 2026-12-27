import type { CSSProperties } from "react";
import { companies, duration, sideStack, skills } from "./content";

const TOP = 12;
const color = (company: string) => ({ "--c": `var(--${company}, var(--dim))` }) as CSSProperties;

export function Skills() {
  const top = skills.slice(0, TOP), rest = skills.slice(TOP), max = top[0].months;
  return (
    <section className="sec" id="skills"><div className="wrap">
      <p className="kicker">GET /skills</p>
      <h2>Skills<em>By time in production.</em></h2>
      <p className="meta">computed from the roles above · no self-rated percentages</p>

      <div className="panel">
        <div className="dep h"><span>technology</span><span>time in production</span><span /><span className="at">used at</span><span className="last">last</span></div>
        {top.map((s) => (
          <div key={s.name} className="dep">
            <span>{s.name}</span>
            <span className="bar"><i style={{ "--w": s.months / max } as CSSProperties} /></span>
            <span className="yr">{duration(s.months)}</span>
            <span className="at">{s.at.map((c) => <i key={c} style={color(c)} title={c} />)}</span>
            <span className="last">{s.last}</span>
          </div>
        ))}
      </div>
      <p className="legend">{companies.map((c) => <span key={c}><i className="sq" style={color(c)} />{c}</span>)}</p>
      {rest.length > 0 && <p className="also">also: {rest.map((s) => s.name).join(" · ")}</p>}
      <p className="also" style={{ marginTop: 4 }}>in side projects: {sideStack.map(([name, n]) => `${name.toLowerCase()} ×${n}`).join(" · ")}</p>
    </div></section>
  );
}
