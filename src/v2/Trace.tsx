import { useEffect, useRef, useState, type CSSProperties } from "react";
import { companies, duration, roles, schools, EPOCH, NOW, type Span } from "./content";

// The axis runs from the first role to at least six months past today, in whole years.
const TOTAL = Math.ceil((NOW - EPOCH + 6) / 12) * 12;
const FIRST_JAN = (12 - (EPOCH % 12)) % 12 || 12;
const TICKS = Array.from({ length: Math.ceil((TOTAL - FIRST_JAN) / 12) }, (_, i) => FIRST_JAN + i * 12);
// the newest role of each company carries the #span-<company> anchor the graph links to
const ANCHORS = new Set(companies.map((c) => roles.find((r) => r.service === c)!.key));
const stamp = (m: number) => `${Math.floor(m / 12)}-${String((m % 12) + 1).padStart(2, "0")}`;

function Details({ span }: { span: Span }) {
  return (
    <div className="detail"><div>
      <p className="period">{span.label} · {span.place}</p>
      {span.description && <p>{span.description}</p>}
      <ul className="logs">
        {span.logs.map((l) => <li key={l}>{l}</li>)}
        {span.awards.map((a) => <li key={a} className="award">{a}</li>)}
      </ul>
      {span.tags.length > 0 && <ul className="tags">{span.tags.map((t) => <li key={t}>{t}</li>)}</ul>}
    </div></div>
  );
}

export function Trace() {
  const table = useRef<HTMLDivElement>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    // bars draw once, when the table first scrolls into view
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { threshold: 0.15 });
    io.observe(table.current!);
    return () => io.disconnect();
  }, []);

  return (
    <section className="trace-sec" id="experience"><div className="wrap">
      <p className="kicker">GET /experience</p>
      <h2>Experience<em>One long-running request.</em></h2>
      <p className="meta">
        trace <b>{stamp(EPOCH)} → now</b> · duration <b>{duration(NOW - EPOCH)}</b> · <b>{companies.length}</b> services · <b>{roles.length}</b> spans · most recent span first · <i className="mk" />award
      </p>

      <div ref={table} className={"trace" + (seen ? " in" : "")} style={{ "--t": TOTAL, "--o": `${(FIRST_JAN / (TOTAL - 12)) * 100}%` } as CSSProperties}>
        <div className="row axis">
          <span className="who" style={{ visibility: "hidden" }}>service</span>
          <div className="ticks" aria-hidden="true">
            {TICKS.map((m) => <span key={m} style={{ "--m": m } as CSSProperties}>{Math.floor((EPOCH + m) / 12)}</span>)}
          </div>
          <span className="dur">duration</span>
        </div>

        {roles.map((r, i) => {
          const start = r.start - EPOCH;
          return (
            <details key={r.key} id={ANCHORS.has(r.key) ? `span-${r.service}` : undefined} className={"span" + (r.current ? " live" : "")} open={i === 0}
              style={{ "--c": `var(--${r.service}, var(--dim))`, "--s": start, "--d": r.current ? TOTAL - start : Math.max(1, r.end - r.start), "--i": i } as CSSProperties}>
              <summary className="row">
                <span className="who"><span className="svc">{r.service}</span><span className="op">{r.operation}</span></span>
                <span className="lane"><i />{r.marks.map((k) => <b key={k.title} className="mk" style={{ "--m": k.at - EPOCH } as CSSProperties} title={k.title} />)}</span>
                <span className="dur">{r.current ? "in flight" : duration(r.end - r.start)}</span>
              </summary>
              <Details span={r} />
            </details>
          );
        })}

        <div className="sep">before the first request</div>
        {schools.map((s) => (
          <details key={s.key} className="span pre" style={{ "--c": "var(--dim)" } as CSSProperties}>
            <summary className="row">
              <span className="who"><span className="svc">{s.service}</span><span className="op">{s.operation}</span></span>
              <span className="lane">{s.label}</span>
              <span className="dur">{duration(s.end - s.start)}</span>
            </summary>
            <Details span={s} />
          </details>
        ))}
      </div>
    </div></section>
  );
}
