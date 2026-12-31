import { useEffect, useRef, useState, type CSSProperties } from "react";
import { companies, duration, employers, roles, schools, EPOCH, NOW, type Employer, type Span } from "./content";

// The axis runs from the first role to at least six months past today, in whole years.
const TOTAL = Math.ceil((NOW - EPOCH + 6) / 12) * 12;
const FIRST_JAN = (12 - (EPOCH % 12)) % 12 || 12;
const TICKS = Array.from({ length: Math.ceil((TOTAL - FIRST_JAN) / 12) }, (_, i) => FIRST_JAN + i * 12);
const stamp = (m: number) => `${Math.floor(m / 12)}-${String((m % 12) + 1).padStart(2, "0")}`;

/** Opened employer: the facts on the left; figures, each role and the stack on the right. */
function EmployerDetails({ e }: { e: Employer }) {
  const many = e.roles.length > 1; // a single role is already named in the row, so it gets no heading
  return (
    <div className="detail">
      <dl className="kv">
        <dt>where</dt><dd>{e.place}</dd>
        <dt>when</dt><dd>{e.label}</dd>
        {e.marks.length > 0 && <><dt>awards</dt><dd>{e.marks.map((k) => <span key={k.title}><i className="mk" />{k.title}</span>)}</dd></>}
        {e.shipped.length > 0 && <><dt>shipped</dt><dd>{e.shipped.map((p) => <a key={p.id} href={`#${p.id}`}>{p.owner}/{p.name}</a>)}</dd></>}
      </dl>
      <div>
        {e.figures.length > 0 && <ul className="stats">{e.figures.map((f) => <li key={f.label}><b>{f.value}</b><span>{f.label}</span></li>)}</ul>}
        {e.roles.map((r, i) => (
          <section key={r.key} className={many ? "role" : undefined}>
            {many && <h3>{r.operation}<span>{r.label} · {duration(r.end - r.start)}</span>{i < e.roles.length - 1 && <em>↑ promoted</em>}</h3>}
            {r.description && <p>{r.description}</p>}
            <ul className="logs">{r.logs.map((l) => <li key={l}>{l}</li>)}</ul>
          </section>
        ))}
        <ul className="tags">{[...new Set(e.roles.flatMap((r) => r.tags))].map((t) => <li key={t}>{t}</li>)}</ul>
      </div>
    </div>
  );
}

/** Opened education row. */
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

        {employers.map((e, i) => (
          <details key={e.id} id={`span-${e.id}`} className={"span" + (e.current ? " live" : "")} open={i === 0}
            style={{ "--c": `var(--${e.id}, var(--dim))`, "--i": i } as CSSProperties}>
            <summary className="row">
              <span className="who"><span className="svc">{e.id}</span><span className="op">{e.roles[0].operation}</span></span>
              <span className="lane">
                {/* one segment per role, oldest first, each placed from its own start month */}
                {[...e.roles].reverse().map((r, j, all) => {
                  const start = r.start - EPOCH;
                  return (
                    <i key={r.key} className={(j < all.length - 1 ? "was" : "") + (j > 0 && r.start <= all[j - 1].end ? " next" : "") || undefined}
                      style={{ "--s": start, "--d": r.current ? TOTAL - start : Math.max(1, r.end - r.start) } as CSSProperties} />
                  );
                })}
                {e.marks.map((k) => <b key={k.title} className="mk" style={{ "--m": k.at - EPOCH } as CSSProperties} title={k.title} />)}
              </span>
              <span className="dur">{e.current ? "in flight" : duration(e.months)}{e.roles.length > 1 && <> <small>{e.roles.length} roles</small></>}</span>
            </summary>
            <EmployerDetails e={e} />
          </details>
        ))}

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
