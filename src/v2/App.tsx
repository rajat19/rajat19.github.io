import { useEffect, useState } from "react";
import { companies, duration, profile, projects, roles, EPOCH, NOW } from "./content";
import { Topology } from "./Topology";
import { Trace } from "./Trace";
import { Projects } from "./Projects";
import { Skills } from "./Skills";

const SECTIONS = ["experience", "projects", "skills", "contact"];
const uptime = duration(NOW - EPOCH);
const since = `${Math.floor(EPOCH / 12)}-${String((EPOCH % 12) + 1).padStart(2, "0")}`;

/** Id of the section under the middle of the viewport. */
function useActiveSection() {
  const [active, setActive] = useState("top");
  useEffect(() => {
    const io = new IntersectionObserver((entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)), { rootMargin: "-45% 0px -50% 0px" });
    ["top", "about", ...SECTIONS].forEach((id) => io.observe(document.getElementById(id)!));
    return () => io.disconnect();
  }, []);
  return active;
}

/** A link to #span-paytm or #svc-… opens the row it points at. */
function useOpenLinkedRow() {
  useEffect(() => {
    const open = () => {
      const row = document.getElementById(location.hash.slice(1))?.closest("details");
      if (row) row.open = true;
    };
    open();
    addEventListener("hashchange", open);
    return () => removeEventListener("hashchange", open);
  }, []);
}

function Hero() {
  return (
    <section className="hero wrap" id="top">
      <div>
        <p className="kicker">{profile.role.toLowerCase()} @ {profile.org.toLowerCase()} · in prod since {Math.floor(EPOCH / 12)}</p>
        <h1>{profile.name} <em>{profile.tagline}</em></h1>
        {/* Draft copy, written from the data. */}
        <p className="lede">
          Nine years of distributed systems: <b>Paytm</b>'s reward engine, <b>Myntra</b>'s storefront, <b>Indeed</b>'s job search for India.
          Now at <b>Atlassian</b>, predicting how a cloud migration will perform before it runs.
        </p>
        <ul className="stats">
          <li><b>{companies.length}</b>companies</li>
          <li><b>{roles.length}</b>roles</li>
          <li><b>{projects.length}</b>projects shipped</li>
          <li><b>{profile.awards}</b>awards</li>
        </ul>
        <div className="cta">
          <a className="btn primary" href="#experience">Experience ↓</a>
          <a className="btn" href={profile.socials[0].href}>{profile.socials[0].href.replace("https://", "")}</a>
        </div>
      </div>
      <div>
        <Topology />
        <p className="hint hide-s">hover a service to see its dependencies · click to open its span</p>
      </div>
    </section>
  );
}

function About() {
  return (
    <section className="wrap" id="about">
      <div className="readme">
        <div className="tab">README.md</div>
        <div className="in">
          <img src={profile.portrait} alt={`Illustrated portrait of ${profile.name} in a hillside meadow, holding a white rabbit, with a pigeon on his shoulder`} width="640" height="640" />
          <div>
            <h2>About</h2>
            {/* Draft copy, written from the data. */}
            <p>Backend engineer. Schooled in <b>Kanpur</b>, based in <b>Lucknow</b>. I started in 2017 on a price comparison engine, spent three years inside Paytm's rewards, then Myntra's storefront and Indeed's search for India.</p>
            <p>These days it is ML at Atlassian: predicting how a cloud migration will perform. Off the clock I ship small web apps (<b>{projects.length}</b> so far) and keep a travel blog.</p>
          </div>
          <dl className="kv">
            <dt>role</dt><dd>{profile.role} @ {profile.org}</dd>
            <dt>location</dt><dd>{profile.location} (IST)</dd>
            <dt>since</dt><dd>{since}</dd>
            <dt>writes</dt><dd>{profile.writes}</dd>
            <dt>off_hours</dt><dd>{profile.offHours}</dd>
          </dl>
        </div>
      </div>
    </section>
  );
}

function Contact() {
  const [copied, setCopied] = useState(false);
  const copy = () => navigator.clipboard?.writeText(profile.email).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); });
  const response = { name: profile.name, role: profile.role, org: profile.org, location: profile.location, timezone: "UTC+05:30", uptime };

  return (
    <section className="sec" id="contact"><div className="wrap">
      <p className="kicker">GET /contact</p>
      <h2>Contact<em>{profile.socials.length + 2} endpoints, one human.</em></h2>
      <p className="meta">plain links, no form</p>
      <div className="api">
        <div className="panel">
          <div className="ep">
            <span className="verb mail">MAIL</span>
            <span><b>{profile.email}</b><small>Work, collaborations, questions about anything here</small></span>
            <span className="go"><button type="button" onClick={copy}>{copied ? "copied" : "copy"}</button><a href={`mailto:${profile.email}`}>open</a></span>
          </div>
          {profile.socials.map((s) => (
            <a key={s.label} className="ep" href={s.href}>
              <span className="verb">GET</span>
              <span><b>{s.href.replace("https://", "")}</b><small>{s.label}</small></span>
              <span className="go">↗</span>
            </a>
          ))}
          <a className="ep" id="resume" href={profile.resume}>
            <span className="verb">GET</span>
            <span><b>/resume.pdf</b><small>Résumé, PDF</small></span>
            <span className="go">↓</span>
          </a>
        </div>
        <div className="panel resp">
          <div className="tab">response</div>
          <pre>
            <span className="ok">HTTP/1.1 200 OK</span>{"\ncontent-type: application/json\n\n{\n"}
            {Object.entries(response).map(([k, v], i, all) => (
              <span key={k}>{"  "}<span className="k">"{k}"</span>: <span className="v">"{v}"</span>{i < all.length - 1 ? "," : ""}{"\n"}</span>
            ))}
            {"}"}
          </pre>
        </div>
      </div>
    </div></section>
  );
}

export default function App() {
  const active = useActiveSection();
  useOpenLinkedRow();
  const day = new Date().getDate() - 1;
  // the light theme is the Riso skin (riso.css); index.html restores a saved choice before first paint
  const [riso, setRiso] = useState(() => document.documentElement.dataset.skin === "riso");
  const flip = () => {
    const next = !riso;
    document.documentElement.dataset.skin = next ? "riso" : "dark";
    document.querySelector<HTMLMetaElement>("meta[name=theme-color]")!.content = next ? "#f3eee3" : "#0a0c10";
    try { localStorage.setItem("skin", next ? "riso" : "dark"); } catch { /* storage blocked: the choice lasts for this visit */ }
    setRiso(next);
  };

  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <div className="bar"><div className="wrap">
        <a className="home" href="#top"><span className="dot" />{profile.handle}</a>
        <span className="hide-s">region <b>{profile.region}</b></span>
        <span>uptime <b>{uptime} {day}d</b></span>
        <nav aria-label="Sections">
          {SECTIONS.map((id) => <a key={id} className="hide-s" href={`#${id}`} aria-current={active === id}>/{id}</a>)}
          <a className="hide-s" href={profile.resume}>resume.pdf ↓</a>
          <button type="button" onClick={flip} aria-label={`Switch to the ${riso ? "dark" : "light"} theme`}>◐<span className="hide-s"> {riso ? "dark" : "light"}</span></button>
        </nav>
      </div></div>

      <main id="main">
        <Hero />
        <About />
        <Trace />
        <Projects />
        <Skills />
        <Contact />
      </main>

      <footer className="wrap">Built with Vite and React · every number on this page is computed from the content. <a href="v1/">Previous design</a></footer>

      <nav className="dock" aria-label="Sections">
        {["top", ...SECTIONS].map((id) => <a key={id} href={`#${id}`} aria-current={active === id}>{id === "top" ? "home" : id}</a>)}
      </nav>
    </>
  );
}
