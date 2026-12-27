import { useEffect, useRef, useState, type CSSProperties } from "react";
import { companies, roles, skills } from "./content";

const WIDE = "(min-width: 861px)";
const SATELLITES = 11; // technologies shown around the career path on wide screens

/** Years a company spans, e.g. "2018–21", or "now" for the current one. */
function years(company: string) {
  const own = roles.filter((r) => r.service === company);
  if (own.some((r) => r.current)) return "now";
  const from = Math.floor(Math.min(...own.map((r) => r.start)) / 12);
  const to = Math.floor((Math.max(...own.map((r) => r.end)) - 1) / 12);
  return from === to ? String(from) : `${from}–${String(to).slice(2)}`;
}

export function Topology() {
  const svg = useRef<SVGSVGElement>(null);
  const [wide, setWide] = useState(() => matchMedia(WIDE).matches);
  const [hot, setHot] = useState<string | null>(null);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const mq = matchMedia(WIDE);
    const onChange = () => setWide(mq.matches);
    mq.addEventListener("change", onChange);
    // ambient motion stops while the graph is off screen
    const seen = new IntersectionObserver(([e]) => setPaused(!e.isIntersecting));
    seen.observe(svg.current!);
    return () => { mq.removeEventListener("change", onChange); seen.disconnect(); };
  }, []);

  const last = companies.length - 1;
  // Career path: a rising diagonal on wide screens, a zigzag on narrow ones.
  // `i` may be fractional, which is how technologies find a spot along the path.
  const at = (i: number): [number, number] =>
    wide ? [75 + (i * 440) / last, 490 - (i * 425) / last] : [Math.round(i) === last ? 140 : Math.round(i) % 2 ? 255 : 100, 470 - (i * 400) / last];
  const chain = "M" + companies.map((_, i) => at(i).join(",")).join(" L");

  // Technologies sit either side of the path, near the companies that used them.
  const next = [-1, -1];
  const sats = !wide ? [] : skills.slice(0, SATELLITES)
    .map((s) => ({ ...s, t: s.at.reduce((sum, c) => sum + companies.indexOf(c), 0) / s.at.length }))
    .sort((a, b) => a.t - b.t)
    .map((s, k) => {
      const side = k % 2; // 0 above the path, 1 below it
      const t = Math.min(last, Math.max(s.t, next[side] + 0.62));
      next[side] = t;
      const [x, y] = at(t), reach = (side ? 1 : -1) * (112 + (Math.floor(k / 2) % 2) * 58);
      return { ...s, x: Math.min(585, Math.max(34, x + reach * 0.69)), y: Math.min(528, Math.max(24, y + reach * 0.72)) };
    });
  // nudge a label down when it would sit on top of one placed before it
  sats.forEach((s, k) => {
    while (sats.slice(0, k).some((o) => Math.abs(o.y - s.y) < 24 && Math.abs(o.x - s.x) < 100)) s.y += 24;
  });

  const lit = (on: boolean) => (hot && on ? " hot" : "");
  return (
    <svg ref={svg} className={`topo${hot ? " focus" : ""}${paused ? " paused" : ""}`} viewBox={wide ? "0 0 630 545" : "0 0 360 520"} role="img"
      aria-label={`Career as a service topology: ${companies.join(", ")}, linked in order, each connected to the technologies used there.`}>
      {sats.flatMap((s, i) => s.at.map((c, j) => {
        const d = `M${s.x},${s.y} L${at(companies.indexOf(c)).join(",")}`;
        return (
          <g key={s.name + c}>
            <path className={"e" + lit(c === hot)} d={d} />
            <circle className="pkt s" r="2" style={{ offsetPath: `path("${d}")`, animationDuration: `${5 + (i % 3)}s`, animationDelay: `${-(i * 0.7 + j)}s` }} />
          </g>
        );
      }))}
      <path className="chain" d={chain} />
      {[0, 1, 2, 3].map((i) => <circle key={i} className="pkt" r="3.5" style={{ offsetPath: `path("${chain}")`, animationDelay: `${-i * 1.75}s` }} />)}
      {sats.map((s) => (
        <g key={s.name} className={"sat" + lit(s.at.includes(hot!))}>
          <circle cx={s.x} cy={s.y} r="5" />
          <text x={s.x + 10} y={s.y + 4}>{s.name}</text>
        </g>
      ))}
      {companies.map((id, i) => {
        const [x, y] = at(i);
        return (
          <a key={id} className={"co" + lit(id === hot)} href={`#span-${id}`} style={{ "--c": `var(--${id}, var(--dim))` } as CSSProperties}
            onMouseEnter={() => setHot(id)} onMouseLeave={() => setHot(null)} onFocus={() => setHot(id)} onBlur={() => setHot(null)}>
            {i === last && <rect className="pulse" x={x - 56} y={y - 23} width="112" height="46" rx="8" />}
            <rect x={x - 56} y={y - 23} width="112" height="46" rx="8" />
            <circle className="led" cx={x - 42} cy={y - 7} r="3.5" />
            <text className="n" x={x - 32} y={y - 2}>{id}</text>
            <text className="y" x={x - 32} y={y + 14}>{years(id)}</text>
          </a>
        );
      })}
    </svg>
  );
}
