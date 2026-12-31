import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { FILTERS, projects } from "./content";

const pinned = projects.filter((p) => p.image);
const host = (url: string) => url.replace(/^https?:\/\//, "").replace(/\/$/, "");

export function Projects() {
  const [filter, setFilter] = useState("all");
  const shown = projects.filter((p) => filter === "all" || p.tags.includes(filter));
  useEffect(() => {
    // a link to a row the filter hides (Experience → shipped) clears the filter, so the row can be reached
    const reveal = () => {
      const row = document.getElementById(location.hash.slice(1));
      if (!row?.hidden) return;
      flushSync(() => setFilter("all"));
      row.scrollIntoView();
    };
    addEventListener("hashchange", reveal);
    return () => removeEventListener("hashchange", reveal);
  }, []);

  return (
    <section className="sec" id="projects"><div className="wrap">
      <p className="kicker">GET /projects</p>
      <h2>Projects<em>Everything I've deployed.</em></h2>
      <p className="meta">
        <b>{projects.length}</b> registered · <b>{projects.filter((p) => p.status === "live").length}</b> live · namespaced by owner · {pinned.length} pinned
      </p>

      <div className="pins">
        {pinned.map((p) => (
          <a key={p.id} className="pin" href={p.live ?? p.source}>
            <div className="tab">{host(p.live ?? p.source ?? "")}</div>
            <img src={p.image} alt={`Screenshot of ${p.name}`} loading="lazy" width="1400" height="875" />
            <div className="b">
              <b><span>{p.owner}/</span>{p.name}</b>
              <p>{p.description}</p>
              <ul className="tags">{p.stack.slice(0, 3).map((s) => <li key={s}>{s.toLowerCase()}</li>)}</ul>
            </div>
          </a>
        ))}
      </div>

      <div className="chips">
        {FILTERS.map(([id, label]) => (
          <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)}>{label}</button>
        ))}
        <output>{shown.length} of {projects.length}</output>
      </div>

      <div className="panel">
        {projects.map((p) => (
          <details key={p.id} id={p.id} className="svcrow" hidden={!shown.includes(p)}>
            <summary>
              <i className={`st ${p.status}`} role="img" aria-label={p.status} title={p.status} />
              <span className="nm"><span>{p.owner}/</span>{p.name}</span>
              <span className="ds">{p.description}</span>
              <span className="sk">{p.stack.join(" · ")}</span>
              <span className="ar">▸</span>
            </summary>
            <div className="more">
              <div>
                <p>{p.description}</p>
                <ul className="tags" style={{ marginBottom: 14 }}>{p.stack.map((s) => <li key={s}>{s.toLowerCase()}</li>)}</ul>
                <p className="lk">
                  {p.live && <a href={p.live}>open ↗</a>}
                  {p.source && <a href={p.source}>source ↗</a>}
                  {!p.live && !p.source && <span style={{ color: "var(--dim)" }}>no public link</span>}
                </p>
              </div>
              {p.shot && <img src={p.shot} alt={`Screenshot of ${p.name}`} loading="lazy" />}
            </div>
          </details>
        ))}
      </div>
      <p className="legend">
        <span><i className="st live" />live</span><span><i className="st source" />source only</span><span><i className="st" />archived</span>
      </p>
    </div></section>
  );
}
