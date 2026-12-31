// The only v2 file that reads src/data. Everything the page shows is derived here,
// so when the content model changes (#15) this adapter is the one place to update.
import { experiences } from "@/data/experience";
import { projects as rawProjects } from "@/data/projects";
import { education } from "@/data/education";
import { recognitions } from "@/data/certifications";
import { contactInfo, socialLinks } from "@/data/contact";
import resume from "@/assets/pdf/RajatResume.pdf";
import portrait from "./assets/profile.jpg";
import wanderer from "./assets/travel.jpg";
import cardAssist from "./assets/card-assist.jpg";
import dota from "./assets/dota.jpg";

// ---- time: months are counted as year * 12 + month ---------------------------
const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];
const today = new Date();
export const NOW = today.getFullYear() * 12 + today.getMonth();

/** "Aug 2018" -> month count. Throws on anything else so a typo in the data fails loudly. */
function month(text: string): number {
  const [m, y] = text.trim().split(/\s+/);
  const i = MONTHS.indexOf((m ?? "").slice(0, 3).toLowerCase());
  if (i < 0 || !/^\d{4}$/.test(y ?? "")) throw new Error(`v2: cannot read the date "${text}"`);
  return +y * 12 + i;
}

/** "Aug 2018 - Dec 2020" or "Dec 2026 - Present". The end month is counted, so `end` is the month after it. */
function period(text: string) {
  const [from, to] = text.split(" - ");
  const current = /present/i.test(to ?? "");
  return { start: month(from), end: current ? NOW : month(to) + 1, current, label: text.replace(" - ", " → ").replace(/present/i, "present") };
}

/** 31 -> "2y 7m" */
export const duration = (months: number) =>
  [months >= 12 && `${Math.floor(months / 12)}y`, months % 12 > 0 && `${months % 12}m`].filter(Boolean).join(" ") || "new";

const slug = (s: string) => s.toLowerCase().replace(/\.com$/, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const TECH_ALIAS: Record<string, string> = { "Apache Kafka": "kafka", "Apache Storm": "storm", "Large Language Model": "llm", Golang: "go" };
const tech = (name: string) => TECH_ALIAS[name] ?? name.toLowerCase();

// ---- experience ---------------------------------------------------------------
export interface Mark { at: number; title: string }
export interface Span {
  key: string;
  service: string; // company id, or the degree for education rows
  operation: string; // role title, or the school
  label: string; // "Aug 2018 → Dec 2020"
  place: string;
  start: number;
  end: number;
  current: boolean;
  description?: string;
  logs: string[];
  awards: string[];
  marks: Mark[];
  tags: string[];
}

export const roles: Span[] = experiences.flatMap((company) =>
  company.roles.map((role, i) => {
    const p = period(role.period);
    return {
      key: `${slug(company.company)}-${i}`,
      service: slug(company.company),
      operation: role.position,
      label: p.label,
      place: (company.location ?? "").split(",")[0],
      start: p.start,
      end: p.end,
      current: p.current,
      description: role.description,
      logs: role.achievements ?? [],
      awards: [],
      marks: [],
      tags: (role.technologies ?? []).map(tech),
    };
  }),
);

export const schools: Span[] = education.map((e, i) => {
  const p = period(e.period);
  return {
    key: `school-${i}`,
    service: e.degree.toLowerCase(),
    operation: e.school,
    label: p.label,
    place: e.location.split(",")[0],
    start: p.start,
    end: p.end,
    current: false,
    logs: e.achievements,
    awards: [],
    marks: [],
    tags: [],
  };
});

/** Month the career started; the trace axis begins here. */
export const EPOCH = Math.min(...roles.map((r) => r.start));
/** Company ids, oldest first. */
export const companies = [...new Set(roles.map((r) => r.service))].reverse();

// Awards only carry a year ("Paytm Rockstar Award (2019, 2020)"), so each one is
// attached to whatever role or school covers the middle of that year.
let awardCount = 0;
for (const text of recognitions) {
  const open = text.lastIndexOf("(");
  if (open < 0 || !text.endsWith(")")) continue;
  const name = text.slice(0, open).trim();
  const years = text.slice(open + 1, -1).split(",").map(Number).filter(Boolean).sort((x, y) => x - y);
  awardCount += years.length;
  const hosts = new Map<Span, number[]>();
  for (const year of years) {
    const mid = year * 12 + 6;
    const host = [...roles, ...schools].find((s) => s.start <= mid && mid < s.end);
    if (!host) continue;
    // a second award in the same year sits a little to the right of the first
    const taken = host.marks.filter((k) => Math.floor(k.at / 12) === year).length;
    host.marks.push({ at: mid + taken * 3, title: `${name}, ${year}` });
    hosts.set(host, [...(hosts.get(host) ?? []), year]);
  }
  hosts.forEach((ys, host) => host.awards.push(`${name} · ${ys.join(", ")}`));
}

// ---- skills: time in production per technology --------------------------------
export interface Skill { name: string; months: number; at: string[]; last: string }
const bySkill = new Map<string, { months: number; at: string[]; end: number; current: boolean }>();
for (const r of roles) {
  for (const t of r.tags) {
    const s = bySkill.get(t) ?? { months: 0, at: [], end: 0, current: false };
    s.months += Math.max(1, r.end - r.start);
    if (!s.at.includes(r.service)) s.at.push(r.service);
    s.end = Math.max(s.end, r.end);
    s.current = s.current || r.current;
    bySkill.set(t, s);
  }
}
export const skills: Skill[] = [...bySkill]
  .map(([name, s]) => ({ name, months: s.months, at: s.at.reverse(), last: s.current ? "now" : String(Math.floor((s.end - 1) / 12)) }))
  .sort((a, b) => b.months - a.months);

// ---- projects -----------------------------------------------------------------
export type Status = "live" | "source" | "archived";
export interface Project {
  id: string;
  owner: string;
  name: string;
  description: string;
  stack: string[];
  status: Status;
  live?: string;
  source?: string;
  tags: string[];
  /** Large screenshot, pinned projects only. */
  image?: string;
  /** Screenshot shown when the row is opened. */
  shot?: string;
}

const ORG_ALIAS: Record<string, string> = { "Dr. APJ Abdul Kalam Technical University": "aktu" };
function orgId(name: string) {
  const words = name.split(/\s+/);
  return ORG_ALIAS[name] ?? (words.length > 2 ? words.map((w) => w[0]).join("").toLowerCase() : slug(words[0]));
}
// ponytail: pinned projects and their screenshots are listed here by title; move to a
// `pinned` field on the project once the content model has one.
// ponytail: rows use the full-size PNGs the current site ships (up to 1600px for a 360px slot);
// they load only when a row is opened. Generate smaller variants at build time if that weighs.
const SHOTS = import.meta.glob<string>("/src/assets/projects/*.png", { eager: true, import: "default" });
const PINNED: Record<string, string> = { Wanderer: wanderer, "Card Assist": cardAssist, "Dota Counter": dota };

export const projects: Project[] = rawProjects.map((p) => {
  const repo = p.links.github?.replace(/^https:\/\/github\.com\//, "");
  const owner = p.organization ? orgId(p.organization.name) : (repo?.split("/")[0].toLowerCase() ?? "rajat19");
  const name = slug(p.title).replace(new RegExp(`^${owner}-?`), "") || "web";
  return {
    id: `svc-${owner}-${name}`,
    owner,
    name,
    description: p.description ?? "",
    stack: p.skills,
    // ponytail: "live" only means a live link exists; replace with a build-time link check
    status: p.links.live ? "live" : repo ? "source" : "archived",
    live: p.links.live,
    source: repo && `https://github.com/${repo}`,
    tags: [...p.filters.map((f) => f.replace("web-", "")), ...(p.organization ? ["org"] : [])],
    image: PINNED[p.title],
    shot: SHOTS[`/src/assets/projects/${p.image}.png`],
  };
});

export const FILTERS: [id: string, label: string][] = [
  ["all", "all"], ["js", "js / ts"], ["py", "python"], ["java", "java"], ["php", "php"], ["ai", "ai"], ["org", "built for an org"],
];

// ---- employers: the roles grouped per company, one trace row each ---------------
export interface Figure { value: string; label: string }
export interface Employer {
  id: string;
  place: string;
  current: boolean;
  /** First start to last end, "May 2022 → Dec 2026". */
  label: string;
  /** Months employed. A month two roles share is counted once. */
  months: number;
  /** Most recent first. */
  roles: Span[];
  marks: Mark[];
  figures: Figure[];
  shipped: Project[];
}

// Figures shown as tiles on an opened employer, by company id. A tile renders per entry, so
// only real numbers go here; these two repeat the bullets in src/data/experience.ts.
// The award count is not listed: it is added from the awards themselves.
const FIGURES: Record<string, Figure[]> = {
  indeed: [
    { value: "7", label: "engineers led as Staff" },
    { value: "5", label: "engineers led as Senior" },
  ],
};

/** One entry per company, most recent first. */
export const employers: Employer[] = [...companies].reverse().map((id) => {
  const own = roles.filter((r) => r.service === id).sort((a, b) => b.start - a.start);
  const first = own[own.length - 1];
  const marks = own.flatMap((r) => r.marks).sort((a, b) => a.at - b.at);
  let months = 0, counted = first.start;
  for (const r of [...own].reverse()) {
    months += Math.max(0, r.end - Math.max(r.start, counted));
    counted = Math.max(counted, r.end);
  }
  return {
    id,
    place: first.place,
    current: own[0].current,
    label: `${first.label.split(" → ")[0]} → ${own[0].label.split(" → ")[1]}`,
    months,
    roles: own,
    marks,
    figures: [...(FIGURES[id] ?? []), ...(marks.length ? [{ value: String(marks.length), label: marks.length > 1 ? "awards" : "award" }] : [])],
    shipped: projects.filter((p) => p.owner === id),
  };
});

/** Side projects are not roles, so their stack is counted by number of projects. */
const sideCount = new Map<string, number>();
projects.filter((p) => !p.tags.includes("org")).forEach((p) => p.stack.forEach((s) => sideCount.set(s, (sideCount.get(s) ?? 0) + 1)));
export const sideStack = [...sideCount].sort((a, b) => b[1] - a[1]).slice(0, 7);

// ---- profile --------------------------------------------------------------------
const location = contactInfo.find((c) => c.label === "Location")?.value ?? "";
const [city, country = ""] = location.split(", ");

export const profile = {
  name: "Rajat Srivastava",
  handle: "rajat.srivastava",
  // Draft copy, written from the data. Replace with the author's own words.
  tagline: "builds backends that hold when millions show up.",
  writes: "Kotlin, Java, Go, TypeScript, Python",
  offHours: "travel, Dota 2, side projects",
  role: roles[0].operation,
  org: experiences[0].company,
  location,
  region: `${city}-${country.slice(0, 2)}`.toLowerCase(),
  email: contactInfo.find((c) => c.label === "Email")?.value ?? "",
  socials: socialLinks.map((s) => ({ label: s.label, handle: s.value, href: s.href })),
  resume,
  portrait,
  awards: awardCount,
};
