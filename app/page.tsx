import Header from "@/components/Header";
import Chat from "@/components/Chat";
import WorkCard from "@/components/WorkCard";
import AutoVideo from "@/components/AutoVideo";
import { Words } from "@/components/Split";
import { projects } from "@/lib/projects";
import knowledge from "@/data/knowledge.json";

const KB_COUNT = knowledge.entries.length;

const EMAIL = "prannavb27@iimklive.com", PHONE = "99400 33571";

const exp: { when: string; role: string; text: string; points?: string[] }[] = [
  { when: "Jun 2025 to present", role: "Manager, Strategy and Planning · Flipkart", text: "", points: [
    "Trust Shield, 0 to 1: a buyer-trust promise he took live in the product and on the ground. The pilot showed buyers barely knew it existed, so he set up five touchpoints across the app and defined the success metrics. An A/B test measured a 5% uplift in conversion from product page to cart",
    "Trust Shield on the ground, 4 to 66 cities in six months: after a 4-city pilot set the business and ops SOPs, he picked the cities by sell-out demand weight and service-centre availability, then worked through SLA breaches and technical-skill gaps in the new cities",
    "Owned the P&L of the 25 Mn+ member loyalty base and built its CY2026 plan: GMV and revenue targets, the cost of each benefit and monetization of the base, phased month by month to Flipkart's seasonality",
    "Festive season sell-out tracker in Apps Script: a daily, auto-updating year-on-year view leadership used to act during sales, with laptop units and GMV cut by segment, brand, processor and GPU so any gap traces to its root cause",
  ] },
  { when: "Jan to Jun 2023", role: "Solutions Consultant, US Market · ZoomInfo", text: "Closed USD 0.22 Mn in ARR. Root-caused 200+ tickets to surface the product gaps behind repeat issues" },
  { when: "Jan 2021 to Jan 2023", role: "Product Consultant, UK Market · Freshworks", text: "Analysed 500+ lost deals (USD 0.5+ Mn protected), built 10+ competitor dashboards, generated USD 0.66+ Mn in ARR. Top Performer three quarters running" },
  { when: "2024 to 2025", role: "Product Management Intern, Wayplorer · Summer Intern, GlaxoSmithKline", text: "Wayplorer: benchmarked 5+ CRM and RevOps platforms to inform positioning. GSK: piloted a field sales app that lifted orders by 30%" },
];

const stats = [
  { to: 3, suffix: "+", label: "Years across B2B SaaS and e-commerce" },
  { to: 5, suffix: "%", label: "Uplift in product-page-to-cart conversion for Trust Shield, A/B tested" },
  { from: 4, to: 66, prefix: "4 → ", label: "Cities Trust Shield reached, picked by demand and service-centre reach" },
  { to: 25, suffix: " Mn+", label: "Loyalty members: owned the P&L, built the CY2026 plan" },
];

const Band = ({ n, title }: { n: string; title: string }) => (
  <div className="band" data-band>
    <div className="band-track" aria-hidden="true">
      {Array.from({ length: 8 }, (_, i) => (
        <span key={i}><span className="it">{title.toLowerCase()}</span><span className="star">✦</span><span className="bold">{title}</span><span className="star">✦</span></span>
      ))}
    </div>
    <div className="wrap band-in"><h2>{title}</h2><span className="band-n">{n} / 04</span></div>
  </div>
);

export default function Home() {
  const [feat, ...rest] = projects;
  return (
    <>
      <div className="loader" aria-hidden="true">
        <div className="ld-cols">{Array.from({ length: 5 }, (_, i) => <i key={i} />)}</div>
        <div className="ld-in"><span className="ld-name"><span>Prannav</span></span><span className="ld-count">0%</span></div>
      </div>
      <Header home />
      <main>
        <section className="hero" id="ask">
          <div className="sky" aria-hidden="true">
            <div className="gridlines">{Array.from({ length: 7 }, (_, i) => <i key={i} />)}</div>
            <i className="cl c1" /><i className="cl c2" /><i className="cl c3" /><i className="cl c4" />
            <div className="spot" />
          </div>
          <div className="wrap hero-in">
            <div className="eyebrow badge" data-h><span className="pulse" />Ask Prannav · AI assistant</div>
            <h1 data-hwords>
              <Words text="Product Manager who" />{" "}
              <span className="nw"><em className="hl"><Words text="ships" /></em><Words text=":" /></span>{" "}
              <Words text="one live app and four product prototypes, built end to end" />
            </h1>
            <div data-h><Chat /></div>
            <p className="sub hero-sub" data-h>This site is run by an assistant. Ask it anything about what Prannav has built, how he works and where he&apos;d fit, and it will show you the work</p>
            <details className="cs" id="how-it-works" data-h>
              <summary><span className="cs-tag">Case study</span>Why this site is an assistant, and how it works<span className="cs-chev" aria-hidden="true">↓</span></summary>
              <div className="cs-body">
                <div className="cs-grid">
                  <div><h3>The problem</h3><p>Someone looking at a portfolio usually has a few minutes and one or two questions: does he fit this role, what has he built, how do I reach him. A normal portfolio makes everyone scroll through everything to find those answers</p></div>
                  <div><h3>The bet</h3><p>Let people ask. The answer comes in a sentence or two, with the relevant work linked underneath, so each visitor spends time only on what they came for. The rest of the site is still there for anyone who wants to browse</p></div>
                </div>
                <h3>How it answers</h3>
                <ol className="cs-flow">
                  <li><b>Knowledge base first.</b> {KB_COUNT} answers written by hand from his CV and projects, each with several ways of asking. A keyword search finds the closest one and checks it covers the whole question, so one shared word can&apos;t pull in an unrelated answer. These replies are instant and say exactly what was written</li>
                  <li><b>A language model only for the rest.</b> If no answer fits well, an open model writes a short reply using only the closest entries. If the site doesn&apos;t cover the question, it says so and gives his email instead of guessing</li>
                  <li><b>The work, not just words.</b> Answers about a product come with a card that opens it, so a question leads straight to the evidence</li>
                </ol>
                <div className="cs-grid">
                  <div><h3>Judgment calls</h3><ul>
                    <li>Accuracy over fluency: the model is a fallback, never the first answer</li>
                    <li>Some topics are off limits: salary, references and other people</li>
                    <li>Free to run: per-visitor rate limits, a daily cap on model calls and caching of repeat questions</li>
                    <li>Private by default: questions are logged with no name, IP or device, and emails or phone numbers are removed</li>
                  </ul></div>
                  <div><h3>How it gets better</h3><ul>
                    <li>The anonymous log shows which questions got a weak match or no answer, and those become new entries or new ways of asking</li>
                    <li>What he watches: the share of questions answered from the knowledge base, how often it has to say &ldquo;not on this site&rdquo;, and how often an answer leads to a project or to contacting him</li>
                  </ul></div>
                </div>
              </div>
            </details>
          </div>
        </section>

        <section id="works" className="sec">
          <Band n="01" title="Works" />
          <div className="wrap">
            <div className="head">
              <h2 data-a="words"><Words text="He builds the products himself" /></h2>
              <p data-a="up">One live app, tested with real friend groups, and four enterprise product prototypes that show how he thinks a problem through, end to end</p>
            </div>
            <div className="feat" data-a="up">
              <div className="txt">
                <span className="tag live"><span className="pulse" />Live app</span>
                <h2 style={{ marginTop: 10 }}>{feat.name}</h2>
                <p className="lead">{feat.tagline}</p>
                <p>{feat.problem}</p>
                {feat.different && <p className="diff"><b>Why it&apos;s different</b>{feat.different}</p>}
                {feat.impact && <p className="impact"><b>~3 min</b>average group decision in live testing</p>}
                <div className="row">
                  <a className="btn acc" href={feat.href} target="_blank" rel="noreferrer" data-magnetic>Try the live app ↗</a>
                  <a className="btn" href={`/works/${feat.slug}`} target="_blank" rel="noreferrer">How it works</a>
                </div>
              </div>
              <a className="vis" href={`/works/${feat.slug}`} target="_blank" rel="noreferrer" data-view aria-label={`How ${feat.name} works`}>
                <i className="ring r1" /><i className="ring r2" />
                <div className="phone" data-float><AutoVideo src={feat.media} poster="/media/lets-match-poster.webp" fallback="/media/lets-match-anim.webp" /></div>
              </a>
            </div>
            <div className="grid" data-a="stagger">
              {rest.map((p) => <WorkCard key={p.slug} p={p} />)}
            </div>
          </div>
        </section>

        <section id="about" className="sec alt">
          <Band n="02" title="About" />
          <div className="wrap about">
            <div className="photo" data-a="clip"><img src="/prannav.jpg" alt="Prannav" width={800} height={800} loading="lazy" decoding="async" /></div>
            <div>
              <h2 data-a="words"><Words text="Turning complex problems into products people actually value" /></h2>
              <p className="lead" data-a="up">Prannav is based in Bengaluru. He spent 2+ years in front of B2B SaaS customers at Freshworks and ZoomInfo, then moved into strategy and planning at Flipkart. He earned his MBA at <span className="iim">IIM Kozhikode</span> and builds products himself to learn what works</p>
              <div className="two" data-a="stagger">
                <div className="pill"><span className="pill-n">01</span><h3>Build, measure, iterate</h3><p>Strong decisions combine structured thinking with real-world feedback. The best way to learn what works is to build it, measure the impact and keep improving</p></div>
                <div className="pill"><span className="pill-n">02</span><h3>Value over interface</h3><p>Great products are defined by the value they deliver to the end user, with a friendly design, not by how good the interface looks</p></div>
              </div>
              <div data-a="up">
                <h3>Why product management</h3>
                <p className="muted">At Flipkart he decides which problems are worth solving; at Freshworks and ZoomInfo he learnt what makes customers pay for a solution. Product management is the job that does both, and he already builds the products himself</p>
                <h3 style={{ marginTop: 22 }}>Outside work</h3>
                <p className="muted" style={{ margin: 0 }}>He follows Formula 1 closely and watches races on weekends with friends, and stays active through cricket and running</p>
              </div>
            </div>
          </div>
        </section>

        <section id="cv" className="sec">
          <Band n="03" title="CV" />
          <div className="wrap">
            <div className="head">
              <h2 data-a="words"><Words text="Experience at a glance" /></h2>
              <p data-a="up">MBA, <span className="iim">IIM Kozhikode</span> (2025) · BBA, University of Madras (2020) · Class X, State Rank 10 of 1.3 Mn</p>
            </div>
            <div className="stats" data-a="stagger">
              {stats.map((s) => (
                <div className="stat" key={s.label}>
                  <b data-count={s.to} data-from={s.from ?? 0} data-prefix={s.prefix ?? ""} data-suffix={s.suffix ?? ""}>{s.prefix ?? ""}{s.to}{s.suffix ?? ""}</b>
                  <span>{s.label}</span>
                </div>
              ))}
            </div>
            <div className="cta" data-a="up">
              <a className="btn pri" href="/cv" target="_blank" rel="noreferrer" data-magnetic>View CV ↗</a>
              <a className="btn" href="/Prannav_K_B_CV.pdf" download>Download PDF</a>
            </div>
            <div className="cvg">
              <div className="tl" data-tl>
                <span className="tl-line" aria-hidden="true"><i /></span>
                {exp.map((e) => (<div className="it" key={e.role} data-a="up"><div className="when">{e.when}</div><b>{e.role}</b>{e.points ? <ul>{e.points.map((x) => <li key={x}>{x}</li>)}</ul> : <p>{e.text}</p>}</div>))}
              </div>
              <div data-a="stagger">
                <div className="pill" style={{ marginBottom: 16 }}><h3>Skills</h3>
                  <div className="kv" data-a="pop">{["Product discovery", "0 to 1 launches", "Prioritization", "Product analytics", "Competitive benchmarking", "Pricing and unit economics", "Customer feedback loops"].map((s) => <span key={s}>{s}</span>)}</div></div>
                <div className="pill" style={{ marginBottom: 16 }}><h3>Tools</h3>
                  <div className="kv" data-a="pop">{["Jira", "Notion", "SQL", "Excel", "Power BI", "Salesforce", "Freshworks CRM", "Apps Script"].map((s) => <span key={s}>{s}</span>)}</div></div>
                <div className="pill"><h3>Looking for</h3><p>Product Manager roles, ideally on AI-powered products, in B2B SaaS, fintech or consumer tech. Bengaluru, Chennai, remote or hybrid</p></div>
              </div>
            </div>
          </div>
        </section>

        <section id="contact" className="sec contact-sec">
          <Band n="04" title="Contact" />
          <div className="stage">
            <div className="stage-bg" data-expand aria-hidden="true"><i className="cl c1" /><i className="cl c2" /></div>
            <div className="wrap">
              <div className="head center">
                <h2 className="giant" data-a="words"><Words text="Let's talk" /></h2>
                <p data-a="up">Open to Product Manager roles in Bengaluru, Chennai, remote or hybrid</p>
              </div>
              <div className="contact" data-a="stagger">
                <a href={`mailto:${EMAIL}`} data-magnetic><small>Email</small><b>{EMAIL}</b><span className="go">↗</span></a>
                <a href="tel:+919940033571" data-magnetic><small>Phone</small><b>{PHONE}</b><span className="go">↗</span></a>
                <a href="https://linkedin.com/in/prannavkb" target="_blank" rel="noreferrer" data-magnetic><small>LinkedIn</small><b>linkedin.com/in/prannavkb</b><span className="go">↗</span></a>
              </div>
            </div>
          </div>
        </section>
      </main>
      <footer className="foot"><div className="wrap"><span>© Prannav. Prototypes use sample data and fictional companies</span><span>The assistant logs questions anonymously (no name, IP or device details)</span></div></footer>
    </>
  );
}
