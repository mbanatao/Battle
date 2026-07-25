/**
 * Full BatallaOS audit and canonical master plan, served as a standalone page.
 *
 * Held as a raw HTML string in a route handler so the report bypasses the
 * marketing layout entirely and needs no design-system integration.
 * Generated from the audit of 2026-07-25; regenerate wholesale rather than
 * editing in place.
 */

export const MASTER_PLAN_HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Battle Perfection Program — Canonical Master Plan</title>

<style>
  :root {
    --paper:    #F1EFE9;
    --card:     #FBFAF7;
    --ink:      #1A1815;
    --ink-2:    #57514A;
    --ink-3:    #837C72;
    --rule:     #D8D3C8;
    --rule-2:   #E7E3DA;
    --gold:     #8A6D2F;
    --gold-dim: #A98F52;
    --crit:     #A81E14;
    --high:     #A4550A;
    --med:      #35597F;
    --low:      #46664B;
    --crit-bg:  #A81E1410;
    --shadow:   0 1px 2px rgba(26,24,21,.06), 0 8px 24px -16px rgba(26,24,21,.28);

    --serif: ui-serif, "Iowan Old Style", "Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif;
    --mono: ui-monospace, "SF Mono", SFMono-Regular, "Cascadia Mono", Menlo, Consolas, monospace;

    --measure: 68ch;
  }

  @media (prefers-color-scheme: dark) {
    :root {
      --paper:    #131210;
      --card:     #1B1915;
      --ink:      #EDE9E0;
      --ink-2:    #A29B90;
      --ink-3:    #7E776C;
      --rule:     #302C25;
      --rule-2:   #24211B;
      --gold:     #C9A227;
      --gold-dim: #97803A;
      --crit:     #F0685C;
      --high:     #E2953C;
      --med:      #85AAD6;
      --low:      #92B899;
      --crit-bg:  #F0685C14;
      --shadow:   0 1px 2px rgba(0,0,0,.4), 0 10px 30px -18px rgba(0,0,0,.8);
    }
  }

  :root[data-theme="dark"] {
    --paper:    #131210;
    --card:     #1B1915;
    --ink:      #EDE9E0;
    --ink-2:    #A29B90;
    --ink-3:    #7E776C;
    --rule:     #302C25;
    --rule-2:   #24211B;
    --gold:     #C9A227;
    --gold-dim: #97803A;
    --crit:     #F0685C;
    --high:     #E2953C;
    --med:      #85AAD6;
    --low:      #92B899;
    --crit-bg:  #F0685C14;
    --shadow:   0 1px 2px rgba(0,0,0,.4), 0 10px 30px -18px rgba(0,0,0,.8);
  }

  :root[data-theme="light"] {
    --paper:    #F1EFE9;
    --card:     #FBFAF7;
    --ink:      #1A1815;
    --ink-2:    #57514A;
    --ink-3:    #837C72;
    --rule:     #D8D3C8;
    --rule-2:   #E7E3DA;
    --gold:     #8A6D2F;
    --gold-dim: #A98F52;
    --crit:     #A81E14;
    --high:     #A4550A;
    --med:      #35597F;
    --low:      #46664B;
    --crit-bg:  #A81E1410;
    --shadow:   0 1px 2px rgba(26,24,21,.06), 0 8px 24px -16px rgba(26,24,21,.28);
  }

  * { box-sizing: border-box; }

  body {
    background: var(--paper);
    color: var(--ink);
    font-family: var(--serif);
    font-size: 17px;
    line-height: 1.62;
    -webkit-font-smoothing: antialiased;
    margin: 0;
  }

  .shell {
    display: grid;
    grid-template-columns: 15rem minmax(0, 1fr);
    gap: 3.5rem;
    max-width: 78rem;
    margin: 0 auto;
    padding: 0 1.75rem 8rem;
  }

  @media (max-width: 62rem) {
    .shell { grid-template-columns: minmax(0, 1fr); gap: 0; padding: 0 1.25rem 5rem; }
  }

  /* ---------- masthead ---------- */

  .masthead {
    grid-column: 1 / -1;
    border-bottom: 1px solid var(--rule);
    padding: 4.5rem 0 2.25rem;
    margin-bottom: 3rem;
  }

  .eyebrow {
    font-family: var(--mono);
    font-size: .688rem;
    letter-spacing: .16em;
    text-transform: uppercase;
    color: var(--gold);
    margin: 0 0 1.25rem;
  }

  .masthead h1 {
    font-size: clamp(2.1rem, 5vw, 3.4rem);
    line-height: 1.06;
    font-weight: 600;
    letter-spacing: -.02em;
    text-wrap: balance;
    margin: 0 0 1rem;
    max-width: 22ch;
  }

  .standfirst {
    font-size: 1.14rem;
    color: var(--ink-2);
    max-width: 60ch;
    margin: 0 0 2.25rem;
    text-wrap: pretty;
  }

  .colophon {
    display: flex;
    flex-wrap: wrap;
    gap: .5rem 2.25rem;
    font-family: var(--mono);
    font-size: .75rem;
    color: var(--ink-3);
  }

  .colophon b {
    color: var(--ink-2);
    font-weight: 500;
  }

  /* ---------- verdict ---------- */

  .verdict {
    border: 1px solid var(--rule);
    border-left: 3px solid var(--crit);
    background: var(--crit-bg);
    padding: 1.5rem 1.75rem;
    margin: 0 0 2rem;
    display: flex;
    flex-direction: column;
    gap: .625rem;
  }

  .verdict .label {
    font-family: var(--mono);
    font-size: .688rem;
    letter-spacing: .14em;
    text-transform: uppercase;
    color: var(--crit);
  }

  .verdict p { margin: 0; max-width: 68ch; }

  /* ---------- tally ---------- */

  .tally {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(8.5rem, 1fr));
    gap: 1px;
    background: var(--rule);
    border: 1px solid var(--rule);
    margin: 0 0 3.5rem;
  }

  .tally div {
    background: var(--card);
    padding: 1.125rem 1.25rem;
    display: flex;
    flex-direction: column;
    gap: .25rem;
  }

  .tally .n {
    font-family: var(--mono);
    font-size: 1.75rem;
    font-variant-numeric: tabular-nums;
    line-height: 1;
  }

  .tally .k {
    font-family: var(--mono);
    font-size: .688rem;
    letter-spacing: .12em;
    text-transform: uppercase;
    color: var(--ink-3);
  }

  .n-crit { color: var(--crit); }
  .n-high { color: var(--high); }
  .n-med  { color: var(--med); }
  .n-low  { color: var(--low); }

  /* ---------- nav rail ---------- */

  .rail {
    position: sticky;
    top: 2rem;
    align-self: start;
    max-height: calc(100vh - 4rem);
    overflow-y: auto;
    font-family: var(--mono);
    font-size: .75rem;
    line-height: 1.5;
  }

  .rail h2 {
    font-size: .688rem;
    letter-spacing: .14em;
    text-transform: uppercase;
    color: var(--ink-3);
    font-weight: 500;
    margin: 0 0 .875rem;
    font-family: var(--mono);
  }

  .rail ol {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: .5rem;
  }

  .rail a {
    color: var(--ink-2);
    text-decoration: none;
    display: grid;
    grid-template-columns: 1.25rem 1fr;
    gap: .5rem;
    border-radius: 2px;
  }

  .rail a:hover { color: var(--gold); }
  .rail a:focus-visible { outline: 2px solid var(--gold); outline-offset: 3px; }
  .rail a span { color: var(--gold-dim); }

  @media (max-width: 62rem) {
    .rail { display: none; }
  }

  /* ---------- prose ---------- */

  .body { min-width: 0; }

  section { margin: 0 0 4.5rem; scroll-margin-top: 2rem; }

  h2 {
    font-family: var(--serif);
    font-size: 1.85rem;
    line-height: 1.18;
    font-weight: 600;
    letter-spacing: -.012em;
    text-wrap: balance;
    margin: 0 0 1.5rem;
    padding-top: 1.5rem;
    border-top: 1px solid var(--rule);
    display: grid;
    grid-template-columns: 2.25rem 1fr;
    gap: .5rem;
    max-width: var(--measure);
  }

  h2 .sec {
    font-family: var(--mono);
    font-size: .875rem;
    font-weight: 400;
    color: var(--gold);
    padding-top: .45rem;
  }

  h3 {
    font-size: 1.12rem;
    font-weight: 600;
    letter-spacing: -.005em;
    margin: 2.5rem 0 .875rem;
    max-width: var(--measure);
    text-wrap: balance;
  }

  h4 {
    font-family: var(--mono);
    font-size: .75rem;
    letter-spacing: .12em;
    text-transform: uppercase;
    color: var(--ink-3);
    font-weight: 500;
    margin: 2rem 0 .75rem;
  }

  p, ul, ol.prose-list { max-width: var(--measure); }

  p { margin: 0 0 1.125rem; text-wrap: pretty; }

  ul, ol.prose-list { margin: 0 0 1.125rem; padding-left: 1.35rem; }
  li { margin: 0 0 .5rem; }

  strong { font-weight: 600; }

  code {
    font-family: var(--mono);
    font-size: .82em;
    background: var(--rule-2);
    padding: .1em .35em;
    border-radius: 2px;
    word-break: break-word;
  }

  a { color: var(--gold); }

  /* ---------- tables ---------- */

  .scroller {
    overflow-x: auto;
    border: 1px solid var(--rule);
    margin: 0 0 1.75rem;
    background: var(--card);
  }

  table {
    border-collapse: collapse;
    width: 100%;
    font-size: .875rem;
    line-height: 1.5;
    min-width: 34rem;
  }

  th, td {
    text-align: left;
    padding: .75rem .9rem;
    border-bottom: 1px solid var(--rule-2);
    vertical-align: top;
  }

  th {
    font-family: var(--mono);
    font-size: .688rem;
    letter-spacing: .1em;
    text-transform: uppercase;
    color: var(--ink-3);
    font-weight: 500;
    border-bottom: 1px solid var(--rule);
    white-space: nowrap;
  }

  tbody tr:last-child td { border-bottom: 0; }

  td code { font-size: .8em; }

  /* ---------- risk cards ---------- */

  .risks { display: flex; flex-direction: column; gap: 1px; background: var(--rule); border: 1px solid var(--rule); }

  .risk {
    background: var(--card);
    padding: 1.25rem 1.5rem 1.375rem;
    border-left: 3px solid var(--rule);
    display: flex;
    flex-direction: column;
    gap: .625rem;
  }

  .risk.crit { border-left-color: var(--crit); }
  .risk.high { border-left-color: var(--high); }
  .risk.med  { border-left-color: var(--med); }

  .risk-head {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: .5rem .75rem;
  }

  .rid {
    font-family: var(--mono);
    font-size: .75rem;
    color: var(--ink-3);
    font-variant-numeric: tabular-nums;
  }

  .pill {
    font-family: var(--mono);
    font-size: .625rem;
    letter-spacing: .12em;
    text-transform: uppercase;
    padding: .18em .55em;
    border: 1px solid currentColor;
    border-radius: 2px;
  }

  .pill.crit { color: var(--crit); }
  .pill.high { color: var(--high); }
  .pill.med  { color: var(--med); }
  .pill.low  { color: var(--low); }

  .risk-title {
    font-size: 1.02rem;
    font-weight: 600;
    flex: 1 1 18rem;
    min-width: 0;
  }

  .risk p { margin: 0; font-size: .938rem; max-width: 72ch; }
  .risk p + p { margin-top: .5rem; }

  .meta {
    font-family: var(--mono);
    font-size: .72rem;
    color: var(--ink-3);
    display: flex;
    flex-wrap: wrap;
    gap: .25rem 1.25rem;
    padding-top: .25rem;
  }

  /* ---------- callouts ---------- */

  .note {
    border: 1px solid var(--rule);
    border-left: 3px solid var(--gold);
    background: var(--card);
    padding: 1.125rem 1.375rem;
    margin: 0 0 1.75rem;
    max-width: var(--measure);
  }

  .note p { margin: 0; font-size: .938rem; }
  .note p + p { margin-top: .625rem; }

  .note .label {
    font-family: var(--mono);
    font-size: .688rem;
    letter-spacing: .13em;
    text-transform: uppercase;
    color: var(--gold);
    display: block;
    margin-bottom: .5rem;
  }

  /* ---------- epics ---------- */

  .epic {
    border: 1px solid var(--rule);
    background: var(--card);
    padding: 1.375rem 1.5rem 1.5rem;
    margin: 0 0 1.25rem;
  }

  .epic-head {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: .5rem .75rem;
    margin-bottom: .875rem;
  }

  .epic-id {
    font-family: var(--mono);
    font-size: .75rem;
    color: var(--gold);
  }

  .epic-name { font-size: 1.05rem; font-weight: 600; flex: 1 1 16rem; }

  .size {
    font-family: var(--mono);
    font-size: .625rem;
    letter-spacing: .1em;
    text-transform: uppercase;
    color: var(--ink-3);
    border: 1px solid var(--rule);
    padding: .18em .55em;
    border-radius: 2px;
  }

  .fields { display: grid; grid-template-columns: 9.5rem minmax(0, 1fr); gap: .5rem 1.25rem; font-size: .9rem; }

  @media (max-width: 40rem) {
    .fields { grid-template-columns: minmax(0, 1fr); gap: .15rem; }
    .fields dt { margin-top: .75rem; }
  }

  .fields dt {
    font-family: var(--mono);
    font-size: .688rem;
    letter-spacing: .08em;
    text-transform: uppercase;
    color: var(--ink-3);
    padding-top: .18em;
  }

  .fields dd { margin: 0; }

  /* ---------- phase strip ---------- */

  .phases { display: flex; flex-direction: column; gap: 1px; background: var(--rule); border: 1px solid var(--rule); margin-bottom: 1.75rem; }

  .phase { background: var(--card); padding: .875rem 1.25rem; display: grid; grid-template-columns: 4.5rem minmax(0,1fr) 8rem; gap: 1rem; align-items: baseline; font-size: .938rem; }

  @media (max-width: 44rem) { .phase { grid-template-columns: 4.5rem minmax(0,1fr); } .phase .when { grid-column: 2; font-size: .8rem; } }

  .phase .pn { font-family: var(--mono); font-size: .75rem; color: var(--gold); }
  .phase .when { font-family: var(--mono); font-size: .75rem; color: var(--ink-3); text-align: right; }
  @media (max-width: 44rem) { .phase .when { text-align: left; } }

  /* ---------- closing ---------- */

  .closing {
    border-top: 1px solid var(--rule);
    padding-top: 2rem;
    margin-top: 1rem;
    font-size: .875rem;
    color: var(--ink-3);
    font-family: var(--mono);
    line-height: 1.7;
    max-width: var(--measure);
  }

  @media (prefers-reduced-motion: reduce) {
    * { animation: none !important; transition: none !important; scroll-behavior: auto !important; }
  }

  html { scroll-behavior: smooth; }
</style>

</head>
<body>
<div class="shell">

  <header class="masthead">
    <p class="eyebrow">BatallaOS · Independent Audit &amp; Program Plan</p>
    <h1>Battle Perfection Program — Canonical Master Plan</h1>
    <p class="standfirst">An evidence-based audit of the Batalla &amp; Associates law-office operating system, and the dependency-ordered program to make it safe for real clients. Every finding below is anchored to a file, a line, or a live measurement.</p>
    <div class="colophon">
      <span><b>Basis</b> HEAD 3a16042</span>
      <span><b>Reviewed</b> 50 migrations · 55 test files · 3 open PRs</span>
      <span><b>Verified</b> live PostHog 526760 · Vercel prod alias · real build</span>
      <span><b>Date</b> 25 July 2026</span>
    </div>
  </header>

  <nav class="rail" aria-label="Report sections">
    <h2>Contents</h2>
    <ol>
      <li><a href="#a"><span>A</span> Executive assessment</a></li>
      <li><a href="#b"><span>B</span> Current-system map</a></li>
      <li><a href="#c"><span>C</span> Capability register</a></li>
      <li><a href="#d"><span>D</span> Risk register</a></li>
      <li><a href="#e"><span>E</span> PR disposition</a></li>
      <li><a href="#f"><span>F</span> Phased roadmap</a></li>
      <li><a href="#g"><span>G</span> Epic specifications</a></li>
      <li><a href="#h"><span>H</span> Critical path</a></li>
      <li><a href="#i"><span>I</span> First 30 days</a></li>
      <li><a href="#j"><span>J</span> Owner decisions</a></li>
      <li><a href="#k"><span>K</span> Do not build yet</a></li>
      <li><a href="#l"><span>L</span> Repository control</a></li>
      <li><a href="#m"><span>M</span> Final recommendation</a></li>
    </ol>
  </nav>

  <main class="body">

    <div class="verdict">
      <span class="label">Real-client readiness</span>
      <p><strong>Not ready. Not close.</strong> Roughly 8–14 weeks of focused work, dominated by items code alone cannot close: privacy approval, scanner host provisioning, a backup restore drill, observed usability sessions, and a penetration test.</p>
      <p>One condition is active right now rather than latent: third-party analytics is capturing authenticated legal-office sessions in production, measured today.</p>
    </div>

    <div class="tally">
      <div><span class="n n-crit">4</span><span class="k">Critical</span></div>
      <div><span class="n n-high">11</span><span class="k">High</span></div>
      <div><span class="n n-med">7</span><span class="k">Medium</span></div>
      <div><span class="n">98</span><span class="k">Prod events leaked</span></div>
      <div><span class="n">0</span><span class="k">Named persons</span></div>
    </div>

    <!-- ============ A ============ -->
    <section id="a">
      <h2><span class="sec">A</span>Executive assessment</h2>

      <p>A strong, security-literate <em>foundation</em> carrying a thin, partly non-functional <em>product</em>, now leaking authenticated-session telemetry to a third party in production.</p>

      <h3>Strongest aspects — protect these</h3>
      <ul>
        <li><strong>The database is the best part of the system.</strong> 70/70 tables have RLS enabled; there is <strong>no <code>USING (true)</code> policy anywhere</strong> and <strong>no <code>anon</code> policy outside <code>site_content</code></strong>. All 48 <code>SECURITY DEFINER</code> functions have a pinned <code>search_path</code>. <code>20260721040000_permanent_user_guards.sql</code> applies a repo-wide restrictive anonymous-identity guard programmatically.</li>
        <li><strong>Six real state machines are enforced by triggers, not UI</strong> — recommendation lifecycle, append-only conflict decisions, consultation clearance keyed to an immutable <code>clear</code> decision, scan status, folder custody, Needs Review.</li>
        <li><strong>Offboarding genuinely works.</strong> <code>set_firm_membership_status</code> flips <code>status</code>, and every authorization predicate re-reads it per query, so access dies instantly without a JWT reissue.</li>
        <li><strong>The Meta Messenger webhook is properly engineered</strong> — raw-body HMAC verified <em>before</em> <code>JSON.parse</code>, firm resolved from server config rather than payload, PSIDs HMAC'd, dedupe by unique index.</li>
        <li><strong>The service-role key genuinely cannot reach a browser bundle</strong> (<code>import 'server-only'</code>, four server call sites).</li>
        <li><strong><code>src/lib/firm/identity.ts</code> is a real single source of truth</strong> — a repo-wide grep for the address, phones and email finds <strong>zero</strong> hardcoded copies outside it and its tests.</li>
        <li><strong><code>docs/CAPABILITY_REGISTER.md</code> is unusually honest.</strong> Most of what is missing, it says is missing.</li>
      </ul>

      <h3>Greatest weaknesses</h3>
      <ol class="prose-list">
        <li>Analytics is live on authenticated legal workflows — not latent, measured.</li>
        <li>The matter and intake workspaces are broken at runtime under Next 16, and nobody noticed because no test ever opens them.</li>
        <li>The quarantine gate — the load-bearing control for document safety — is not in the database. It is one <code>if</code> in one server action, and the database actively permits bypassing it.</li>
        <li>The legal workflow does not connect. After the lawyer's decision, the next steps have no inbound links; the matter list is not clickable.</li>
        <li>Zero operational safety net: no error tracking, no alerting, no backup drill, no down-migrations, no rollback procedure, no staging.</li>
      </ol>

      <h3>Is Battle safe for…</h3>
      <div class="scroller">
        <table>
          <thead><tr><th>Use</th><th>Verdict</th></tr></thead>
          <tbody>
            <tr><td>Public marketing traffic</td><td><strong>No, until Phase 0 lands.</strong> Undisclosed tracking, plus a live page that calls its own privacy notice an unapproved draft.</td></tr>
            <tr><td>Public inquiries</td><td><strong>Conditionally yes</strong> after Phase 0. The inquiry path itself is well built — idempotency, consent versioning, HMAC rate limiting, immutable source fields.</td></tr>
            <tr><td>Synthetic office demonstrations</td><td><strong>Yes, after Phase 1.</strong> Today a demo breaks the moment you click a matter.</td></tr>
            <tr><td>Actual staff pilot use</td><td><strong>No.</strong> The workflow chain is not walkable end to end.</td></tr>
            <tr><td>Real client identities</td><td><strong>No.</strong></td></tr>
            <tr><td>Confidential client documents</td><td><strong>No.</strong> Quarantine is bypassable and no scanner host exists.</td></tr>
            <tr><td>Privileged communications</td><td><strong>No.</strong></td></tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- ============ B ============ -->
    <section id="b">
      <h2><span class="sec">B</span>Current-system map</h2>
      <div class="scroller">
        <table>
          <thead><tr><th>Layer</th><th>State</th></tr></thead>
          <tbody>
            <tr><td><strong>Public site</strong></td><td>Ten routes, real and honest. Identity SSOT, JSON-LD, strong repeated no-relationship disclaimers, one-click call and two-click consultation. Missing <code>robots.txt</code>, <code>sitemap.xml</code>, <code>metadataBase</code>, OG images, skip link — no <code>public/</code> directory exists at all.</td></tr>
            <tr><td><strong>Acquisition &amp; intake</strong></td><td>Public inquiry → <code>submit_public_inquiry</code>, properly hardened: <code>security invoker</code>, <code>search_path=''</code>, <code>service_role</code>-only grant, HMAC rate limit, idempotency. <strong><code>submit_public_consultation</code> is the un-hardened twin</strong> — still granted to <code>anon</code>, no rate limit, no idempotency, no consent version.</td></tr>
            <tr><td><strong>Conflict screening</strong></td><td>Real. Search RPC, Dan's recommendation with DB-enforced lifecycle, append-only lawyer decisions with terminal-decision guard. Best-modelled domain in the system.</td></tr>
            <tr><td><strong>Consultation</strong></td><td>Clearance gate is excellent — keyed to an immutable <code>clear</code> decision, not mutable status. But the route is unreachable, and the office runs <strong>two disconnected appointment models</strong> (<code>consultation_requests</code> vs <code>consultations</code>).</td></tr>
            <tr><td><strong>Matter core</strong></td><td>Weakest area. 1,753 lines; the only place using <code>alert()</code>; the only place with zero form-label associations; <strong>and the routes 404 at runtime</strong>.</td></tr>
            <tr><td><strong>Documents</strong></td><td>Upload, validation, SHA-256 and capture-session design are strong. The gate is app-only and bypassable. No scanner host, so everything stays quarantined.</td></tr>
            <tr><td><strong>Physical records</strong></td><td>Real and good: folder registry, append-only movements, authenticated local QR covers, printable cover and slip. Does not reconcile against digital records.</td></tr>
            <tr><td><strong>Role workspaces</strong></td><td>Executive decision queue is real and unit-tested. Dan's Desk has <strong>zero Dan-specific surfaces</strong> in pilot mode — five of seven are <code>href: null</code>. The secretary has one of five write flows honoring review-before-save.</td></tr>
            <tr><td><strong>Client portal</strong></td><td>Small, and <strong>correctly isolated</strong> — projection table (<code>portal_matter_cards</code>), active-grant predicates, restrictive permanent-user policy. No document sharing exists yet.</td></tr>
            <tr><td><strong>Integrations</strong></td><td>Calendar and DocuSign correctly fail closed and are labelled non-live, with a unit test pinning that. Messenger is code-complete, externally blocked.</td></tr>
            <tr><td><strong>Analytics</strong></td><td>PostHog, Vercel Analytics and Speed Insights — all three in the <strong>root</strong> layout, all three live, none consent-gated, none disclosed.</td></tr>
            <tr><td><strong>Infrastructure</strong></td><td>Vercel Git integration on <code>main</code>. <strong>No staging. No deploy workflow. Migrations applied by hand.</strong> No monitoring, no backup drill, no rollback.</td></tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- ============ C ============ -->
    <section id="c">
      <h2><span class="sec">C</span>Evidence-based capability register</h2>
      <p>Corrections to the repository's own register and state documents. Reconciliation stopped on 2026-07-23 while six pull requests shipped after it.</p>
      <div class="scroller">
        <table>
          <thead><tr><th>Capability</th><th>Repo claims</th><th>Actual</th><th>Evidence</th></tr></thead>
          <tbody>
            <tr><td>Inquiry → intake → conflict → decision → consultation</td><td>"Production verified (synthetic identities)"</td><td><strong>Mutations verified; UI not walkable.</strong> No <code>/dashboard/intakes</code> list route exists; <code>/schedule</code> and <code>/engagement</code> have zero inbound links.</td><td><code>intake-actions.ts:47-48</code> revalidates a non-existent route</td></tr>
            <tr><td>Matter workspace</td><td>"list, access, chronology and notes exist"</td><td><strong>Routes return 404 under Next 16</strong></td><td>11 files use sync <code>params.id</code></td></tr>
            <tr><td>Download blocked until verified clean</td><td><code>docs/22:161</code>, <code>docs/08:56</code>, <code>PROJECT_STATE:255</code></td><td><strong>App-only gate; DB permits bypass two ways</strong></td><td><code>vault-actions.ts:261</code>; <code>matter_documents_select</code> has no scan predicate</td></tr>
            <tr><td>Team content: "no <code>approved_public</code> profile exists"</td><td><code>CAPABILITY_REGISTER:32</code></td><td><strong>False since 2026-07-25</strong></td><td><code>team-content.ts:85</code></td></tr>
            <tr><td>Secretary: "callback free text… Needs Review remain to be implemented"</td><td><code>PROJECT_STATE:66</code></td><td><strong>All three shipped</strong> (#51, #52, #53)</td><td><code>office-staff.ts</code>, <code>safe-draft.ts</code>, <code>202607230001</code></td></tr>
            <tr><td>Public site "still contains development language"</td><td><code>PROJECT_STATE:251</code></td><td><strong>Shipped</strong></td><td><code>identity.ts</code> + e2e forbidden-string guard</td></tr>
            <tr><td>Analytics</td><td><strong>absent from every governance file</strong></td><td>Live in production</td><td>see D-1</td></tr>
            <tr><td>"Narrow table privileges"</td><td><code>202607210016</code> title</td><td><strong>Grants without revokes</strong> — ~30 later tables retain Supabase default <code>ALL</code></td><td><code>202607150001:4</code> is point-in-time</td></tr>
            <tr><td>CI</td><td>"Production verified"</td><td>Category error — a workflow cannot be production-verified</td><td><code>CAPABILITY_REGISTER:86</code></td></tr>
            <tr><td><code>BUILD_MANIFEST.json</code></td><td>EPIC-002/003/004/010–063 all <code>"planned"</code></td><td>~12 have shipped migrations</td><td><code>202607210004_epic013…</code></td></tr>
          </tbody>
        </table>
      </div>
    </section>

    <!-- ============ D ============ -->
    <section id="d">
      <h2><span class="sec">D</span>Consolidated risk register</h2>

      <div class="risks">

        <article class="risk crit">
          <div class="risk-head"><span class="rid">D-1</span><span class="pill crit">Critical</span><span class="risk-title">Analytics is capturing authenticated legal-office sessions in production</span></div>
          <p><code>PostHogProvider</code>, <code>&lt;Analytics /&gt;</code> and <code>&lt;SpeedInsights /&gt;</code> are all in <code>src/app/layout.tsx:24-26</code> — the <strong>root</strong> layout. Only three layouts exist; <code>(auth)</code>, <code>(portal)</code> and <code>(portal-auth)</code> have none, so they inherit root directly.</p>
          <p><strong>Measured on the live project, not inferred:</strong> 98 events on authenticated and login surfaces from <code>battletested.vercel.app</code> — 67 <code>$autocapture</code>, 26 <code>$pageview</code>, 4 <code>$pageleave</code>, 1 <code>$rageclick</code>. Captured paths include <code>/login</code>, <code>/dashboard/inquiries</code>, <code>/dashboard/client-portal</code>, <code>/dashboard/matters</code>. Most recent event 2026-07-25T17:45 — today.</p>
          <p><code>$pageview</code> exports the <strong>full unsanitized query string</strong> (<code>PostHogProvider.tsx:109-115</code>), and there is no <code>$geoip_disable</code>. <code>next.config.ts:25-27</code> states the <code>/ingest</code> proxy exists "so it is not blocked by ad/tracker blockers" — it defeats uBlock, Brave and ITP for a visitor who actively opted out. <strong>No consent mechanism exists anywhere.</strong> <code>privacy/page.tsx</code> is 39 lines with zero occurrences of cookie, analytics, tracking, replay, PostHog, third party or transfer — while its own <code>&lt;h1&gt;</code> reads "Draft privacy notice for formal legal review."</p>
          <p><strong>Two things are not as bad as first reported, and proportionality matters.</strong> Session replay has never fired — zero <code>$snapshot</code> events. And zero named person profiles exist; the <code>mint-lead-link.mjs --name</code> capability is armed but has never been used against a real individual. The risk is that replay is a vendor-dashboard toggle rather than a code setting, so both are one click away with no deploy and no repository trace.</p>
          <p>Violates <code>docs/08:80</code> (analytics restricted to public pages), <code>PROJECT_STATE:270</code> (marketing analytics explicitly deferred), DEC-025, DEC-016 (shipped with zero tests) and OPEN-006. <strong>No DEC or OPEN authorizes any third-party analytics processor</strong>, and <code>MASTER_INDEX.md:65</code> forbids inventing missing policy. The repo told itself: <code>OUTREACH_LINK_TRACKING.md:56-58</code> instructs disclosure and Data Privacy Act consent.</p>
          <div class="meta"><span>Owner · repo owner (technical), Atty. Batalla + counsel (regulatory)</span><span>Gate · blocks everything</span></div>
        </article>

        <article class="risk crit">
          <div class="risk-head"><span class="rid">D-2</span><span class="pill crit">Critical</span><span class="risk-title">Matter and intake workspaces are non-functional</span></div>
          <p>Next 16.2.10's <code>makeUntrackedParams</code> returns <code>Promise.resolve(underlyingParams)</code> — a plain Promise, no proxy, no sync-access shim; the Next 15 "exotic params" compat layer is gone. Eleven route files declare <code>{ params }: { params: { id: string } }</code> and read <code>params.id</code> directly, yielding <code>undefined</code> → <code>.eq('id', undefined)</code> → <code>notFound()</code>. The two newest files (<code>folders/[id]</code>) already use the correct awaited shape.</p>
          <p><strong>Why CI is green:</strong> I ran <code>pnpm install</code> and <code>next build</code> — both pass, and <code>tsc --noEmit</code> passes. Next 16 exposes <code>PageProps&lt;'/route'&gt;</code> as an <em>opt-in</em> helper; it no longer force-checks a page's self-declared prop type. The annotation is simply a lie the compiler accepts.</p>
          <p>Corroborating: PostHog recorded <code>/dashboard/matters</code> but never a single <code>/dashboard/matters/{uuid}</code>. Blast radius is all six matter routes and all five intake routes including <code>/print</code> — so the Executive "Print Packet" button is broken too.</p>
          <div class="meta"><span>Owner · repo owner</span><span>Gate · blocks any pilot</span></div>
        </article>

        <article class="risk crit">
          <div class="risk-head"><span class="rid">D-3</span><span class="pill crit">Critical</span><span class="risk-title">Quarantine gate is bypassable two ways</span></div>
          <p><strong>(a)</strong> <code>grant insert on public.document_versions to authenticated</code> (<code>202607150001:43</code>, never revoked) plus an insert policy with no column restriction, plus the malware trigger being <code>before update of malware_status</code> (<code>20260721213000:153-154</code>, which does not fire on INSERT), plus <code>enqueue_document_scan_job</code> returning early unless status is <code>pending</code> (<code>:166</code>) — so a contributor can POST a version row with <code>malware_status='clean'</code> and <strong>no scan job is ever created</strong>.</p>
          <p><strong>(b)</strong> <code>matter_documents_select</code> on <code>storage.objects</code> (<code>202607140002:452-454</code>) contains <strong>no scan predicate at all</strong> — quarantined bytes are directly downloadable with the browser publishable key. All four of these were verified line by line.</p>
          <div class="meta"><span>Owner · repo owner</span><span>Gate · blocks real documents</span></div>
        </article>

        <article class="risk crit">
          <div class="risk-head"><span class="rid">D-4</span><span class="pill crit">Critical</span><span class="risk-title">No operational safety net in production</span></div>
          <p>Zero error tracking, alerting, uptime checks or log drain — an exhaustive grep for <code>Sentry|uptime|pagerduty|opsgenie</code> hits only aspirational prose. <strong>Zero down-migrations</strong> across all 50 files. No documented or tested rollback. No staging environment, despite <code>docs/17:6-8</code> describing one. Migrations are applied <strong>by hand</strong> — <code>production-deployment-retry.md:9</code> confirms production received a migration out of band from the code deploy. Backups: nothing; OPEN-016 still unapproved.</p>
          <div class="meta"><span>Owner · repo owner + infrastructure</span><span>Gate · blocks real-client cutover</span></div>
        </article>

        <article class="risk high">
          <div class="risk-head"><span class="rid">D-5</span><span class="pill high">High</span><span class="risk-title">Unverified email + open signup + email-matched invitation claim</span></div>
          <p><code>config.toml:54</code> sets <code>enable_confirmations = false</code> with <code>enable_signup = true</code>; <code>claim_firm_invitation</code> (<code>20260721043000:125-133</code>) matches a pending invitation on <code>auth.jwt()-&gt;&gt;'email'</code> alone with no verification check, and <code>requireFirmContext</code> calls it automatically on every dashboard request. Registering a known invited address yields that role. The same vector reaches client matter data via <code>claim_portal_access</code>. This is declared config — production may differ, so verify first, then fix.</p>
        </article>

        <article class="risk high">
          <div class="risk-head"><span class="rid">D-6</span><span class="pill high">High</span><span class="risk-title"><code>submit_public_consultation</code> is unhardened and anon-callable</span></div>
          <p>Still granted to <code>anon</code> (<code>202607140001:417</code>), never revoked across the other 48 migrations. No rate limit, no idempotency key, no consent version, no dedupe constraint — while its inquiry twin was fully hardened in <code>202607200002</code>. Unbounded anonymous insert amplification into a queue staff must triage.</p>
        </article>

        <article class="risk high">
          <div class="risk-head"><span class="rid">D-7</span><span class="pill high">High</span><span class="risk-title">Deadlines, events and custody records are firm-wide, not matter-scoped</span></div>
          <p><code>202607210007:121-133</code> and <code>202607210009:56-62</code> use <code>has_firm_role(...)</code> with no <code>has_matter_access(matter_id)</code>. Every sibling table — <code>matter_notes</code>, <code>tasks</code>, <code>documents</code>, <code>evidence_items</code> — <em>is</em> matter-scoped. So a <code>legal_secretary</code> or <code>billing</code> user with no matter membership can read hearing dates, deadline titles and custody notes for a confidential matter, and the first five roles can write them.</p>
        </article>

        <article class="risk high">
          <div class="risk-head"><span class="rid">D-8</span><span class="pill high">High</span><span class="risk-title">Hard DELETE of legal records is permitted</span></div>
          <p>The <code>20260721034500</code> policy splitter faithfully preserved <code>FOR ALL</code> predicates as explicit <code>_delete</code> policies. A <code>legal_secretary</code> can <code>DELETE FROM intakes</code>; anyone with matter access can <code>DELETE FROM evidence_items</code>, cascading <code>evidence_custody_events</code> with it. This contradicts the append-only discipline applied so carefully to conflict decisions and scan events.</p>
        </article>

        <article class="risk high">
          <div class="risk-head"><span class="rid">D-9</span><span class="pill high">High</span><span class="risk-title">~30 tables never had default privileges revoked</span></div>
          <p><code>202607150001:4</code> is point-in-time. <code>202607210016</code> adds "narrow" grants <strong>without revoking first</strong>, so post-2026-07-15 tables most likely still carry Supabase's default <code>ALL</code> for <code>authenticated</code>. This is what makes D-8 actually reachable. Later migrations get this right — the pattern was learned but never backfilled.</p>
        </article>

        <article class="risk high">
          <div class="risk-head"><span class="rid">D-10</span><span class="pill high">High</span><span class="risk-title">Lockfile integrity is a no-op</span></div>
          <p><em>Empirically confirmed in this session.</em> <code>ci.yml:27-28</code> and <code>vercel.json:4</code> run <code>pnpm import</code>, which <strong>regenerates</strong> <code>pnpm-lock.yaml</code> from <code>package-lock.json</code>, and <em>then</em> run <code>pnpm install --frozen-lockfile</code>. I ran this in an isolated copy: the committed lockfile was rewritten, so <code>--frozen-lockfile</code> validates a file created seconds earlier and can never fail. <code>package-lock.json</code> is stale — a programmatic diff shows it is <strong>missing <code>posthog-js</code> and <code>@vercel/speed-insights</code></strong>, both imported at runtime in <code>layout.tsx</code>. Every CI and Vercel build re-resolves dependencies against no reviewed lockfile.</p>
        </article>

        <article class="risk high">
          <div class="risk-head"><span class="rid">D-11</span><span class="pill high">High</span><span class="risk-title">Governance is not enforced</span></div>
          <p>Ten commits went straight to <code>main</code> on 2026-07-24 with no PR (<code>35e5b0c</code>…<code>b87c2d5</code>), violating <code>copilot-instructions.md:56</code>. One of them (<code>ac01659</code>) added a workflow with <code>permissions: contents: write</code> that ran a Python heredoc over <code>git grep</code> results and pushed to <code>main</code> from inside CI — bypassing review and status checks by construction. It was removed seven minutes later, and <code>git log --grep</code> shows the bot commit never landed, so it evidently failed. No branch protection is visible in-tree.</p>
        </article>

        <article class="risk high">
          <div class="risk-head"><span class="rid">D-12</span><span class="pill high">High</span><span class="risk-title">Twenty <code>alert()</code> calls surfacing raw Postgres errors</span></div>
          <p>All in the matter and intake workspaces, including the secretary's very first action (<code>ProcessIntakeButton.tsx:21</code>) and the lawyer's irreversible conflict decision (<code>LawyerDecisionForm.tsx:20</code>). Twelve server actions return <code>error.message</code> verbatim, leaking constraint, policy and function names. Directly violates <code>docs/28</code> rules 13 and 22. The newer surfaces do this correctly with inline <code>role="alert"</code> — the pattern exists, it just was not applied.</p>
        </article>

        <article class="risk high">
          <div class="risk-head"><span class="rid">D-13</span><span class="pill high">High</span><span class="risk-title">Non-atomic multi-write sequences</span></div>
          <p><code>conflict-actions.ts:248-267</code> inserts an <strong>immutable, final</strong> conflict decision then updates the intake as a second round trip — a failure between them orphans the decision. <code>evidence-actions.ts:33-60</code> can create an evidence item with no <code>acquired</code> custody event, on the page advertising "Strict, immutable logging". Plus a lost update on <code>recommendations.revision_history</code> (read-modify-write in JS, no version predicate) — in the one artefact whose purpose is separating Dan's authorship from the lawyer's decision.</p>
        </article>

        <article class="risk high">
          <div class="risk-head"><span class="rid">D-14</span><span class="pill high">High</span><span class="risk-title">Print packet footer and page numbers do not print</span></div>
          <p><code>PacketDocument.tsx:70-83</code> uses <code>@page { @bottom-left {...} @bottom-right { counter(page) } }</code>. CSS Paged Media margin boxes are implemented by <strong>no</strong> shipping browser engine. A multi-page privileged packet prints with no confidentiality marking after page 1 and no page numbers — exactly the failure the paper-first contract exists to prevent. There is also <strong>no print audit anywhere</strong>.</p>
        </article>

        <article class="risk high">
          <div class="risk-head"><span class="rid">D-15</span><span class="pill high">High</span><span class="risk-title">Unapproved public claims on /meet-the-team</span></div>
          <p>DEC-032 genuinely approves Nong Dan's name, title, biography and portrait, and the approval gate in <code>team-content.ts:92-100</code> is correctly implemented. But three published strings are <strong>not</strong> in DEC-032: the eyebrow <em>Leadership &amp; Strategic Team</em>, the chips <em>External Affairs / Community Partnerships / Strategic Relationships</em>, and "Legal advice and representation are provided by the office's licensed attorneys" — a plural staffing claim while OPEN-001 is open. The page's own line 24 says "Every published name, role, biography and portrait has been approved by the office", which is therefore literally false on the page asserting it. Separately, <code>VERIFIED_CONTENT_REGISTER.md</code> has <strong>no row for DEC-032 at all</strong>, and still marks the address, phones, email and firm name as "Needs verification" though DEC-021/022 approved them and they are live.</p>
        </article>

        <article class="risk med">
          <div class="risk-head"><span class="rid">D-16</span><span class="pill med">Medium</span><span class="risk-title">No generated Supabase types</span></div>
          <p><code>src/types/</code> holds one hand-written 162-line file covering roughly 8 of 70 tables. All three clients are constructed without a <code>Database</code> generic, so every <code>.from()</code> and <code>.rpc()</code> result is untyped. <code>strict: true</code> gives false confidence: <code>vault-actions.ts:261</code> compares <code>malware_status</code> to a string literal, so a column rename would silently make the quarantine check always-true rather than failing the build.</p>
        </article>

        <article class="risk med">
          <div class="risk-head"><span class="rid">D-17</span><span class="pill med">Medium</span><span class="risk-title"><code>scripts/seed-demo.ts</code> is a live foot-gun</span></div>
          <p>It calls <code>auth.admin.updateUserById</code> to <strong>force-reset existing users' passwords</strong> (<code>:73-77</code>) and prints the password to stdout (<code>:293</code>). Nothing pins it to localhost — it only needs a URL and a service-role key.</p>
          <p><strong>Correction to an earlier reading:</strong> the password-rewrite commit series is <em>not</em> a credential-disclosure incident. Those literals are synthetic fixture passwords for <code>@batalla.test</code> accounts on ephemeral local and CI stacks, and a full-history sweep for <code>sb_secret_</code>, JWT prefixes and <code>phc_</code> tokens found no real credential. It is a governance incident (D-11) plus this foot-gun. EPIC-002's open gate — replace shared pilot credentials with individual credentials — remains the real item.</p>
        </article>

        <article class="risk med">
          <div class="risk-head"><span class="rid">D-18</span><span class="pill med">Medium</span><span class="risk-title">Messenger self-approval guard is dead code</span></div>
          <p><code>202607230005:338-342</code> compares the author's role against an array identical to the approver array at <code>:96-107</code>, so the branch can never fire — a partner or associate can draft <em>and</em> approve their own reply. Including <code>associate</code> in the approver set also conflicts with the role-authority contract; <code>can_resolve_legal_needs_review</code> correctly excludes it.</p>
        </article>

        <article class="risk med">
          <div class="risk-head"><span class="rid">D-19</span><span class="pill med">Medium</span><span class="risk-title">No security automation, no negative-route tests</span></div>
          <p>No secret scanning, Dependabot, CodeQL, <code>npm audit</code>, SAST or migration lint. Exactly <strong>one</strong> route-level authorization denial test exists in the whole repo. <code>docs/14:75</code> mandates "IDOR against every <code>[id]</code> route/action" — none exists. And <strong>24 of 28 Playwright tests are silently skipped</strong> without <code>E2E_AUTHENTICATED=true</code>, documented nowhere.</p>
        </article>

        <article class="risk med">
          <div class="risk-head"><span class="rid">D-20</span><span class="pill med">Medium</span><span class="risk-title">Migration ordering anomaly</span></div>
          <p><code>2026072100045_has_matter_access.sql</code> is 13 digits among 12- and 14-digit neighbours; it sorts <em>before</em> <code>202607210004</code> yet was committed later — inserting a migration behind the applied high-water mark. The repo already documents fallout from exactly this. Its original definition also lacked <code>set search_path</code> and any <code>status='active'</code> filter; fixed forward in <code>202607210013</code>.</p>
        </article>

        <article class="risk med">
          <div class="risk-head"><span class="rid">D-21</span><span class="pill med">Medium</span><span class="risk-title">No matter-page accessibility</span></div>
          <p><code>grep -c htmlFor</code> over all 17 <code>matters/[id]/**</code> files returns <strong>0</strong>. The control deciding whether a note is visible to the client portal has no label of any kind. No skip link; <code>grep '.focus()'</code> repo-wide returns zero. The whole dashboard is hard-locked to <code>.dark</code>.</p>
        </article>

        <article class="risk med">
          <div class="risk-head"><span class="rid">D-22</span><span class="pill med">Medium</span><span class="risk-title">Public site is uncacheable</span></div>
          <p>Middleware sets <code>Cache-Control: private, no-store</code> on every matched response (<code>src/lib/supabase/middleware.ts:62</code>), including the entire public marketing site — defeating all CDN caching for <code>/</code>, <code>/services</code> and <code>/about</code>.</p>
        </article>

      </div>
    </section>

    <!-- ============ E ============ -->
    <section id="e">
      <h2><span class="sec">E</span>Pull-request disposition</h2>

      <h3>PR #59 — Privacy-safe Supabase + PostHog analytics → <em>rebase, then merge</em></h3>
      <p>This is the architecture. It is the only PR that removes all three trackers from the root layout, mounts them under <code>(public)</code> behind explicit consent, gates Vercel Analytics and Speed Insights too, sets <code>person_profiles: 'never'</code>, adds <code>disable_session_recording: true</code> and <code>mask_all_text</code> <strong>in source</strong> — closing the "repo cannot prove replay is off" gap — adds a <code>before_send</code> returning <code>null</code> off-route plus <code>$geoip_disable</code>, replaces <code>?lead=</code> with an opaque <code>ref</code>, and purges the legacy identity model once. Its config accepts both env-var naming schemes, so it composes with main rather than fighting it.</p>
      <p><strong>Caveats:</strong> 61 commits, and a 625-line migration plus a <code>posthog_warehouse_reader</code> NOLOGIN role that is the review-heavy part. <strong>Do not make this the first thing that ships</strong> — Phase 0's small hotfix must land in hours, not after a 42-file review.</p>

      <h3>PR #57 — Consent-gated PostHog for public pages → <em>close, after salvage</em></h3>
      <p>Two decisive reasons beyond redundancy:</p>
      <ol class="prose-list">
        <li>On #57's branch <code>PostHogProvider.tsx</code> is a <strong>new file</strong> and <code>posthog-js</code> a <strong>new dependency</strong>. Against current main both exist — an add/add conflict on the most security-critical file in the repo, whose natural "ours" resolution silently reinstates the unconsented global provider while the PR title claims consent-gating.</li>
        <li>#57 never edits <code>src/app/layout.tsx</code>. Merging it leaves main's root-mounted provider intact, running <strong>two</strong> providers — one consented on public pages, one unconsented everywhere. Strictly worse than today, because it <em>looks</em> fixed.</li>
      </ol>
      <p><strong>Salvage before closing:</strong> <code>consultation_outreach_ref.test.sql</code> (171 lines) asserts existing 9-arg <code>submit_public_consultation</code> callers stay compatible after the drop and recreate. <strong>Both PRs drop and recreate that function.</strong> Confirm #59's pgTAP carries the same backward-compatibility assertion; if not, port this file. Also keep #57's 87-line additive migration as a fallback if #59's 625-line one proves too large to approve in one pass.</p>

      <h3>PR #54 — Secretary duplicate-contact protection → <em>rebase, fix, merge</em></h3>
      <p>The RPC design is structurally sound: <code>security definer</code> with pinned <code>search_path</code>, rejects anonymous JWTs, requires <code>has_firm_role</code>, hard-scopes <code>where c.firm_id = p_firm_id</code>, revokes execute from <code>public/anon/service_role</code>. The CI failure is almost certainly stale-base — the red job is the login-dependent Playwright suite, and the seven test-password commits landed after #54's base. A diff restricted to #54's touched paths returns empty.</p>
      <div class="note">
        <span class="label">Severity correction</span>
        <p>A specialist rated the unescaped <code>LIKE</code> wildcards <strong>High</strong> (<code>p_name='%%'</code> matches every contact). The flaw is real, but <code>contacts_internal_select</code> (<code>202607140002:227-234</code>) <strong>already grants every office role SELECT on all firm contacts</strong>. So this exposes nothing the caller cannot read directly. It is a <strong>Low–Medium correctness bug</strong> — a real name containing <code>%</code> breaks matching — not a privilege escalation. Fix the escaping and raise the similar-name minimum to three characters; the audit-write suggestion is nice-to-have, not blocking.</p>
      </div>
      <p><strong>Migration filenames:</strong> there is <strong>no collision</strong> between #54's <code>202607240001_</code> and #57's <code>20260724150000_</code> — lexical ordering diverges at index 8 and resolves correctly. #57's PR body overstates this. Adopt 14-digit <code>YYYYMMDDHHMMSS</code> going forward; do not rename applied files.</p>
    </section>

    <!-- ============ F ============ -->
    <section id="f">
      <h2><span class="sec">F</span>Canonical phased roadmap</h2>
      <p>The proposed sequence is directionally right and its shape is kept, with three evidence-driven changes:</p>
      <ol class="prose-list">
        <li><strong>Phase 0 must also carry D-2 and D-3.</strong> The document-quarantine bypass is an <em>active</em> security risk of the same class as the analytics leak, and the broken matter routes mean Phase 1's "restore truth" would otherwise document a system nobody can walk.</li>
        <li><strong>Phase 1 gets the connective tissue, not just documentation.</strong> Restoring repository truth is necessary but produces no working software. Fixing the workflow chain is the cheapest thing in the program with the largest demo impact, and it must happen before anyone can honestly reconcile the capability register.</li>
        <li><strong>Operational safety moves earlier, split.</strong> Backup and error tracking are prerequisites for a <em>pilot</em>, not for real clients. You cannot run an observed staff session on a system with no error visibility and no restore path.</li>
      </ol>

      <div class="phases">
        <div class="phase"><span class="pn">Phase 0</span><span>Stop the bleeding — analytics, quarantine, broken routes</span><span class="when">hours – 3 days</span></div>
        <div class="phase"><span class="pn">Phase 1</span><span>Restore truth and connect the chain</span><span class="when">week 1–2</span></div>
        <div class="phase"><span class="pn">Phase 2</span><span>Database privilege reconciliation + older-mutation convergence</span><span class="when">week 2–4</span></div>
        <div class="phase"><span class="pn">Phase 3</span><span>Highest-value paper-first workflows</span><span class="when">week 4–6</span></div>
        <div class="phase"><span class="pn">Phase 4</span><span>Matter Core operational excellence</span><span class="when">week 6–9</span></div>
        <div class="phase"><span class="pn">Phase 5</span><span>Operational security + real-client readiness</span><span class="when">week 8–12, parallel</span></div>
        <div class="phase"><span class="pn">Phase 6</span><span>Controlled expansion</span><span class="when">after pilot sign-off</span></div>
        <div class="phase"><span class="pn">Phase 7</span><span>Controlled AI</span><span class="when">after 5 and 6</span></div>
      </div>
    </section>

    <!-- ============ G ============ -->
    <section id="g">
      <h2><span class="sec">G</span>Epic specifications</h2>
      <p>Full specifications for Phases 0–2, which are actionable now. Phases 3–7 are specified at the level the evidence supports; detailed specs are produced at phase entry rather than fabricated now — that is the honest call, and it matches <code>docs/16</code>'s own posture.</p>

      <h4>Phase 0 — Stop active risk</h4>

      <article class="epic">
        <div class="epic-head"><span class="epic-id">EPIC-P0-A</span><span class="epic-name">Analytics containment hotfix</span><span class="size">XS</span></div>
        <dl class="fields">
          <dt>Objective</dt><dd>Stop third-party capture of authenticated legal-office sessions today.</dd>
          <dt>Business value</dt><dd>Removes live regulatory and confidentiality exposure; unblocks every other phase.</dd>
          <dt>Scope</dt><dd>Remove <code>PostHogProvider</code>, <code>&lt;Analytics /&gt;</code>, <code>&lt;SpeedInsights /&gt;</code> from <code>src/app/layout.tsx:24-26</code>. Delete the identify/register block <code>PostHogProvider.tsx:78-102</code>. Strip the query string from <code>$pageview</code>. Add <code>disable_session_recording: true</code> and <code>mask_all_text: true</code> explicitly so the control is auditable in source. Ship alone, before anything else.</dd>
          <dt>Exclusions</dt><dd>No consent UI, no <code>(public)</code> remount, no schema — that is PR #59.</dd>
          <dt>Dependencies</dt><dd>None. Blocks everything.</dd>
          <dt>Routes</dt><dd><code>src/app/layout.tsx</code></dd>
          <dt>Components</dt><dd><code>PostHogProvider.tsx</code></dd>
          <dt>DB / migrations</dt><dd>None.</dd>
          <dt>Authz / RLS</dt><dd>Unchanged.</dd>
          <dt>Audit events</dt><dd>None.</dd>
          <dt>Concurrency</dt><dd>Not applicable.</dd>
          <dt>UI states</dt><dd>No visible change.</dd>
          <dt>Unit tests</dt><dd>Assert <code>PostHogProvider</code> is imported by exactly one module, and that module is not the root layout.</dd>
          <dt>Integration</dt><dd>Render a <code>(dashboard)</code> route; assert <code>posthog.__loaded</code> is never set.</dd>
          <dt>Playwright</dt><dd>With the key set, assert zero <code>/ingest/*</code> requests on <code>/dashboard/*</code>, <code>/portal/*</code>, <code>/login</code>.</dd>
          <dt>Prod acceptance</dt><dd>Re-run the PostHog authenticated-surface query 24h post-deploy — zero new events.</dd>
          <dt>Monitoring</dt><dd>A standing weekly query on that split.</dd>
          <dt>Rollback</dt><dd>Revert one commit.</dd>
          <dt>Docs</dt><dd>Add <code>OPEN-025</code> (third-party analytics processors) to the decision register; add an Analytics row to the capability register.</dd>
          <dt>Definition of done</dt><dd>Production query returns zero authenticated-surface events.</dd>
        </dl>
      </article>

      <article class="epic">
        <div class="epic-head"><span class="epic-id">EPIC-P0-B</span><span class="epic-name">Vendor-side remediation and disclosure</span><span class="size">XS · mostly non-code</span></div>
        <dl class="fields">
          <dt>Scope</dt><dd>In PostHog 526760 — disable Session Replay, enable "discard client IP data", purge events whose <code>$current_url</code> matches <code>/dashboard</code>, <code>/portal</code> or <code>/login</code>. Stop preview deployments reporting into the production project — 11 events already did. Replace <code>/privacy</code> with an accurate interim notice naming PostHog Inc. and Vercel as processors, cookies and localStorage, autocapture, US transfer and retention — or take <code>/book</code> and <code>/inquiry</code> offline and point to the phone number until OPEN-006 is approved.</dd>
          <dt>Owner decisions</dt><dd>Atty. Batalla + counsel.</dd>
          <dt>Gate</dt><dd>Blocks public marketing traffic.</dd>
          <dt>Acceptance</dt><dd><code>/privacy</code> names the processors; a PostHog export confirms authenticated-surface events are purged.</dd>
        </dl>
      </article>

      <article class="epic">
        <div class="epic-head"><span class="epic-id">EPIC-P0-C</span><span class="epic-name">Restore matter and intake routes</span><span class="size">S</span></div>
        <dl class="fields">
          <dt>Objective</dt><dd>Make the matter and intake workspaces load at all.</dd>
          <dt>Scope</dt><dd>Convert all 11 files to <code>params: Promise&lt;{ id: string }&gt;</code> plus <code>const { id } = await params</code>, matching the existing correct pattern in <code>folders/[id]/page.tsx:78-82</code>. Add <code>PageProps&lt;'/route'&gt;</code> typing so the compiler catches recurrences.</dd>
          <dt>Routes</dt><dd><code>matters/[id]/{page,tasks,vault,events,evidence,signatures}</code>, <code>intakes/[id]/{page,conflict,engagement,schedule,print}</code></dd>
          <dt>Tests</dt><dd>Playwright opening a seeded matter and asserting the matter number renders — <strong>this test does not exist today, and is why the defect shipped</strong>. Same for intake detail and the print packet.</dd>
          <dt>Prod acceptance</dt><dd>Successful <code>/dashboard/matters/{id}</code> renders visible in analytics or server logs.</dd>
          <dt>Rollback</dt><dd>Revert.</dd>
        </dl>
      </article>

      <article class="epic">
        <div class="epic-head"><span class="epic-id">EPIC-P0-D</span><span class="epic-name">Move the quarantine gate into the database</span><span class="size">M</span></div>
        <dl class="fields">
          <dt>Scope</dt><dd><code>revoke insert on public.document_versions from authenticated</code> and drop <code>document_versions_insert_access</code> — <code>finalize_document_upload</code> is the intended boundary. Add a <code>before insert</code> trigger forcing <code>malware_status='pending'</code>. Add <code>is_matter_document_released(name)</code> and extend <code>matter_documents_select</code> on <code>storage.objects</code> with it. Migrate the byte-verification read at <code>vault-actions.ts:192</code> to a <code>SECURITY DEFINER</code> RPC or the admin client — it will otherwise break.</dd>
          <dt>DB objects</dt><dd><code>document_versions</code>, <code>storage.objects</code> policy, one new function, one new trigger.</dd>
          <dt>Migration</dt><dd>Additive plus policy replace. No backfill.</dd>
          <dt>pgTAP</dt><dd>As <code>authenticated</code> with matter access — <code>throws_ok</code> on a direct insert with <code>malware_status='clean'</code>; zero rows from <code>storage.objects</code> for a pending path; one row after a clean verdict; zero again after infected. Assert <code>has_table_privilege('authenticated','document_versions','INSERT')</code> is false.</dd>
          <dt>Playwright</dt><dd>A raw browser <code>storage.download()</code> against a pending path returns 400/404.</dd>
          <dt>Rollback</dt><dd>Paired down-migration restoring the prior policy — write it in the same PR.</dd>
          <dt>Docs</dt><dd>Correct <code>docs/22:161</code>, <code>docs/08:56</code>, <code>PROJECT_STATE:255</code> to say the gate is now DB-enforced.</dd>
        </dl>
      </article>

      <article class="epic">
        <div class="epic-head"><span class="epic-id">EPIC-P0-E</span><span class="epic-name">Auth and public-endpoint hardening</span><span class="size">S</span></div>
        <dl class="fields">
          <dt>Scope</dt><dd><code>enable_confirmations = true</code>; add an <code>email_verified</code> check to <code>claim_firm_invitation</code> and <code>claim_portal_access</code>; refuse to reactivate a <code>disabled</code> membership, which routes around the AAL2 offboarding RPC today. Port <code>submit_public_consultation</code> to the hardened inquiry pattern and switch the route to the admin client. Guard <code>scripts/seed-demo.ts</code> to refuse a non-localhost Supabase URL.</dd>
          <dt>pgTAP</dt><dd>Unverified-email JWT → <code>claim_firm_invitation</code> returns null, zero memberships. <code>not has_function_privilege('anon', 'submit_public_consultation…')</code>. Sixth attempt returns <code>rate_limited</code>. A disabled membership stays disabled after a claim attempt.</dd>
        </dl>
      </article>

      <h4>Phase 1 — Truth and connective tissue</h4>

      <article class="epic">
        <div class="epic-head"><span class="epic-id">EPIC-P1-A</span><span class="epic-name">Connect the workflow chain</span><span class="size">M</span></div>
        <dl class="fields">
          <dt>Objective</dt><dd>Make inquiry → matter walkable by clicking only.</dd>
          <dt>Scope</dt><dd>Add <code>dashboard/intakes/page.tsx</code> as a work queue. Make <code>matters/page.tsx:18</code> rows into links. Add a persistent "Next step" strip on intake detail and conflict pages, driven by the <code>NEXT_OWNER_BY_STATUS</code> map that already exists at <code>intakes/[id]/print/page.tsx:47-54</code>. Fix <code>revalidatePath('/quick-desk')</code> and <code>'/intakes'</code> to real routes. Make <code>submitConflictReview</code> select back and treat zero rows as a conflict, instead of reporting success for a no-op.</dd>
          <dt>Acceptance</dt><dd>A Playwright test walks inquiry → matter using only clicks, no <code>page.goto</code> with an ID, asserting <code>matters</code> row count +1.</dd>
          <dt>Note</dt><dd>Highest value-per-effort item in the entire program.</dd>
        </dl>
      </article>

      <article class="epic">
        <div class="epic-head"><span class="epic-id">EPIC-P1-B</span><span class="epic-name">Repository truth reconciliation</span><span class="size">S</span></div>
        <dl class="fields">
          <dt>Scope</dt><dd>Reconcile the capability register (Analytics row; correct the team-content claim; drop the "CI — Production verified" category error) and <code>PROJECT_STATE.md</code> for PRs #51/#52/#53/#58/#60/#61. Add <code>OPEN-025</code>. Add <code>VERIFIED_CONTENT_REGISTER.md</code> rows for DEC-021/022/032 and mark them Approved. Remove the unapproved <code>/meet-the-team</code> strings or amend DEC-032 in writing. Resolve the duplicate architecture docs. Fix <code>docs/SETUP.md:48</code> — <code>npm ci</code> cannot succeed, the lockfile is missing two dependencies. Align the four conflicting definitions of "the required checks" onto <code>check:local</code> and <code>check:full</code>. Document <code>E2E_AUTHENTICATED</code> and <code>BATALLA_ROADMAP_MODE</code> in <code>.env.example</code>. Add Status and Evidence columns to the traceability matrix, plus rows for Needs Review, Messenger and Analytics.</dd>
        </dl>
      </article>

      <article class="epic">
        <div class="epic-head"><span class="epic-id">EPIC-P1-C</span><span class="epic-name">Repository control</span><span class="size">S</span></div>
        <dl class="fields">
          <dt>Scope</dt><dd>Branch protection on <code>main</code> — three required CI jobs, at least one review, linear history. Delete <code>package-lock.json</code>; remove <code>pnpm import</code> from <code>ci.yml:27</code> and <code>vercel.json:4</code>. Enable GitHub secret scanning and push protection, Dependabot (npm, actions, docker), CodeQL. Add a migration-filename CI check. Add an ESLint rule banning <code>alert(</code> and <code>confirm(</code> in <code>src/**</code>. Add <code>supabase gen types</code> plus a CI drift check.</dd>
          <dt>Acceptance</dt><dd>A deliberate dependency bump without a lockfile update fails CI with <code>ERR_PNPM_OUTDATED_LOCKFILE</code>; a test commit containing a fake <code>sb_secret_</code> is blocked at push.</dd>
        </dl>
      </article>

      <article class="epic">
        <div class="epic-head"><span class="epic-id">EPIC-P1-D</span><span class="epic-name">Generated database types</span><span class="size">S</span></div>
        <dl class="fields">
          <dt>Scope</dt><dd>Generate <code>src/types/database.types.ts</code>, thread <code>Database</code> through all three client factories, replace the hand-written enums in <code>domain.ts</code>.</dd>
          <dt>Sequencing</dt><dd><strong>Do this before Phase 2.</strong> It makes every subsequent migration safer, and it is what would have caught a <code>malware_status</code> rename.</dd>
        </dl>
      </article>

      <h4>Phase 2 — Privilege reconciliation and mutation convergence</h4>

      <article class="epic">
        <div class="epic-head"><span class="epic-id">EPIC-P2-A</span><span class="epic-name">Table-privilege reconciliation</span><span class="size">M</span></div>
        <dl class="fields">
          <dt>Scope</dt><dd>For every <code>public</code> table: revoke all from <code>anon</code> and <code>authenticated</code>, then re-grant exactly the intended verbs — the pattern <code>202607220001</code> already uses correctly. Drop the generated <code>_delete</code> policies on legal-record tables; where deletion is genuinely needed, restrict to <code>firm_admin</code> plus AAL2, mirroring <code>documents_delete_manager_aal2</code>.</dd>
          <dt>pgTAP</dt><dd>The single highest-leverage test to add: a fixture table of (table, role, expected privileges) compared against <code>information_schema.role_table_grants</code>, asserting zero unexpected rows. One assertion locks D-8, D-9 and the missing <code>anon</code> revokes on the four portal tables simultaneously, and prevents recurrence for every future table.</dd>
        </dl>
      </article>

      <article class="epic">
        <div class="epic-head"><span class="epic-id">EPIC-P2-B</span><span class="epic-name">Matter-scope the leaking policies</span><span class="size">S</span></div>
        <dl class="fields">
          <dt>Scope</dt><dd>Rewrite <code>events_*</code>, <code>deadlines_*</code>, <code>deadline_revisions_*</code> to <code>has_matter_access(matter_id)</code> / <code>can_contribute_matter(matter_id)</code> with the <code>matter_id is null</code> firm-wide branch that <code>tasks_select_access</code> already models. Rewrite <code>evidence_custody_events</code> to join through <code>evidence_items.matter_id</code>.</dd>
          <dt>pgTAP</dt><dd>A firm member without matter membership selects zero rows for a restricted matter; a matter member still sees them.</dd>
        </dl>
      </article>

      <article class="epic">
        <div class="epic-head"><span class="epic-id">EPIC-P2-C</span><span class="epic-name">Older-mutation convergence</span><span class="size">L</span></div>
        <dl class="fields">
          <dt>Scope</dt><dd>Convert the 23 direct-insert mutations to controlled RPCs with <code>p_expected_row_version</code> and <code>p_idempotency_key</code>. Make the three non-atomic sequences single-transaction (<code>record_conflict_decision</code>, <code>record_evidence_item</code>, <code>schedule_consultation</code>). Add <code>save_recommendation</code> / <code>review_recommendation</code> RPCs appending <code>revision_history</code> server-side with <code>jsonb ||</code>. Delete all 20 <code>alert()</code> calls in the same pass, and route every action through a shared <code>mapDatabaseError</code> modelled on the existing <code>mapNeedsReviewError</code>. Add <code>log_row_change</code> triggers to <code>firm_memberships</code>, <code>firm_invitations</code>, <code>portal_access_grants</code>, <code>portal_messages</code>, <code>matter_memberships</code>, <code>document_versions</code>, <code>site_content</code> — <strong>granting an outside client access to a matter is currently unaudited</strong>. Move the five browser-originated writes behind server actions. Fix the Messenger self-approval guard and remove <code>associate</code> from the approver set.</dd>
          <dt>Unit test</dt><dd>A forced <code>42501</code> or <code>23505</code> never yields a string containing <code>policy</code>, <code>constraint</code>, <code>relation</code> or <code>public.</code></dd>
          <dt>Note</dt><dd>This is the epic the capability register already calls "Older-mutation convergence — Partially implemented".</dd>
        </dl>
      </article>

      <h4>Phases 3–7</h4>

      <article class="epic">
        <div class="epic-head"><span class="epic-id">Phase 3</span><span class="epic-name">Highest-value paper-first workflows</span><span class="size">L</span></div>
        <p>Extract the <code>stage: 'edit'|'review'</code> plus <code>useSafeDraft</code> plus escalation triad from <code>RecordOfficeCallForm</code> into a shared <code>SecretaryForm</code> shell, and apply it to New Client, Schedule, Scan and <strong>Find Folder</strong> — custody of the physical file currently saves on one click, with no draft and no escalation, and the capability register omits it. Two-stage confirm on the lawyer's conflict decision, restating client, parties and recommendation author. Merge PR #54 for duplicate protection. Build Dan's <code>/dashboard/recommendations</code> first, since the DB lifecycle already exists, so Dan's Desk has at least one surface of its own. Resolve real preparer, reviewer and decision-maker in <code>print/today/page.tsx:30-32</code> instead of hardcoding "Atty. Batalla" three times. Fix the workspace-profile trap: <code>dan_desk</code> has no <code>role_default</code> fallback and can only be set at invitation time, so an incorrectly-invited Dan is permanently on the generic workspace with no in-app remedy.</p>
      </article>

      <article class="epic">
        <div class="epic-head"><span class="epic-id">Phase 4</span><span class="epic-name">Matter Core operational excellence</span><span class="size">XL</span></div>
        <p>Printable Matter Cover Sheet per DEC-031 with the physical-folder block. Complete packet generation. Daily reconciliation — <code>grep -ri reconcil src/</code> returns <strong>zero hits</strong>, and all nine source tables already exist. Replace the <code>@page</code> margin-box footer with a <code>position: fixed</code> repeating element, and add a <code>print_events</code> audit table. Migrate the intake packet onto the shared <code>PacketDocument</code> chrome. Fix the accessibility gaps across all 17 matter files. Make the scan station key on the <strong>folder code</strong> printed on the cover the system itself generated, rather than a digital matter dropdown plus an honour-system checkbox.</p>
      </article>

      <article class="epic">
        <div class="epic-head"><span class="epic-id">Phase 5</span><span class="epic-name">Operational security and real-client readiness</span><span class="size">L · external-dependent</span></div>
        <p>Supabase PITR plus a <strong>performed</strong> restore drill with measured RTO committed as evidence. Error tracking and one uptime check. Paired down-migrations for every RLS or grant migration. A staging environment with its own Supabase project. A negative-route authorization suite covering, per route family, anonymous, wrong-firm, same-firm non-member and revoked portal user. Storage-policy pgTAP. EICAR acceptance. Individual credentials and MFA enforcement — <code>config.toml</code> has <strong>no <code>[auth.mfa]</code> section</strong>, so <code>has_aal2()</code> would be permanently false on a fresh project and the six AAL2 gates unsatisfiable. Scanner host provisioning. Penetration test.</p>
      </article>

      <article class="epic">
        <div class="epic-head"><span class="epic-id">Phase 6</span><span class="epic-name">Controlled expansion</span><span class="size">—</span></div>
        <p>Portal document sharing — re-implement the scan gate on the portal side with an explicit share record; do <strong>not</strong> reuse <code>can_access_matter</code>. Contacts CRUD and merge. Folder exception workflows. Remaining packet types.</p>
      </article>

      <article class="epic">
        <div class="epic-head"><span class="epic-id">Phase 7</span><span class="epic-name">Controlled AI</span><span class="size">—</span></div>
        <p>Unchanged from <code>docs/13</code>. Only after Phases 5 and 6 are signed off.</p>
      </article>
    </section>

    <!-- ============ H ============ -->
    <section id="h">
      <h2><span class="sec">H</span>Critical-path execution order</h2>
      <ol class="prose-list">
        <li><strong>P0-A</strong> analytics hotfix — hours. Ship alone. Nothing else is defensible while this runs.</li>
        <li><strong>P0-C</strong> restore matter and intake routes — you cannot audit, demo or reconcile a system whose core pages 404.</li>
        <li><strong>P0-D</strong> database quarantine gate — the other active security risk.</li>
        <li><strong>P0-E</strong> auth and public-endpoint hardening.</li>
        <li><strong>P0-B / P1-B</strong> truth reconciliation and interim privacy notice — cheap, and every later claim depends on it.</li>
        <li><strong>P1-C</strong> repository control — before Phase 2, so the privilege migration lands under review with working lockfile integrity.</li>
        <li><strong>P1-D</strong> generated types — before any large migration.</li>
        <li><strong>P1-A</strong> connect the chain — largest demo impact per hour in the program.</li>
        <li><strong>P2-A/B</strong> privilege reconciliation and matter-scoping — before real data.</li>
        <li><strong>P2-C</strong> mutation convergence — the largest single quality lift; unblocks Phases 3 and 4.</li>
        <li><strong>Phase 3</strong>, then <strong>Phase 4</strong>, with <strong>Phase 5</strong> running in parallel from week 8 because its long poles are external.</li>
      </ol>
      <p>Two orderings differ from the draft sequence, deliberately. P0-C precedes documentation work because reconciliation against a 404 is worthless. P1-C and P1-D precede Phase 2 because the privilege migration is the riskiest change in the program, and should not land without lockfile integrity, generated types and branch protection.</p>
    </section>

    <!-- ============ I ============ -->
    <section id="i">
      <h2><span class="sec">I</span>First 30-day program</h2>
      <div class="scroller">
        <table>
          <thead><tr><th>Week</th><th>Milestones</th><th>Measurable outcome</th></tr></thead>
          <tbody>
            <tr><td><strong>1</strong></td><td>P0-A, P0-B (code half), P0-C, P0-E</td><td>PostHog query returns <strong>zero</strong> new authenticated-surface events. A seeded matter page renders. Playwright covers both.</td></tr>
            <tr><td><strong>2</strong></td><td>P0-D, P1-B, P1-C, P1-D</td><td>pgTAP proves a direct clean insert and a quarantined <code>storage.objects</code> read both fail. Branch protection on. Secret scanning on. One lockfile. <code>database.types.ts</code> generated and CI-drift-checked.</td></tr>
            <tr><td><strong>3</strong></td><td>P1-A, P2-A, P2-B; PR triage</td><td>A Playwright test walks inquiry → matter by clicking only. The <code>role_table_grants</code> invariant passes. Firm-wide deadline and event leak closed. #59 merged (rebased); #57 closed after salvage; #54 merged.</td></tr>
            <tr><td><strong>4</strong></td><td>P2-C first half; Phase 5 long poles <em>started</em></td><td>Conflict decision, evidence and consultation are single-transaction with pgTAP failure injection. All 20 <code>alert()</code> calls gone, with ESLint enforcing it. PITR enabled; restore drill scheduled; scanner host requested.</td></tr>
          </tbody>
        </table>
      </div>
      <div class="note">
        <span class="label">What 30 days will not deliver</span>
        <p>The approved privacy notice (counsel), scanner host acceptance (infrastructure plus a real EICAR run), backup restore drill <em>evidence</em> (a real drill needs a scheduled window), observed usability sessions with Atty. Batalla, Dan and the secretary, and the penetration test. Code cannot close any of these, and <code>docs/16</code>'s release gate correctly requires all of them.</p>
      </div>
    </section>

    <!-- ============ J ============ -->
    <section id="j">
      <h2><span class="sec">J</span>Owner decision list</h2>

      <h3>Repository owner</h3>
      <p>Approve the Phase 0 hotfix ordering. Delete <code>package-lock.json</code>. Enable branch protection, secret scanning, Dependabot and CodeQL. Approve the <code>params</code> and privilege migrations. Decide whether preview deployments get their own PostHog and Supabase projects. Confirm whether the production Supabase project contains <code>@batalla.test</code> accounts using the committed fixture password — and delete them if so.</p>

      <h3>Atty. Batalla</h3>
      <p>Whether <code>/book</code> and <code>/inquiry</code> stay live pending the approved privacy notice. The three unapproved <code>/meet-the-team</code> strings. Whether the public title "Director of External Affairs &amp; Community Partnerships" needs a written clarifier that it does not confer authority to bind the firm — <strong>DEC-032 is recorded as an <em>owner</em> approval, and the owner is not the lawyer whose firm authority is at stake</strong>. The four service summary sentences, since OPEN-003 approves headings only. The About page's "nothing is lost… dependable" absolute assurance. The homepage portrait alt text asserting the subject is "an attorney" while OPEN-001 is open.</p>

      <h3>Privacy and legal counsel</h3>
      <p>OPEN-006 — privacy notice, terms, consent language. Whether any NPC notification or client-notification duty arises from D-1; that is a firm decision, not an engineering one. Retention schedule and DPO designation.</p>

      <h3>Dan</h3>
      <p>His own public description and the responsibility chips. Confirmation that his internal presentation is respectful and his authorship correctly attributed, once <code>/dashboard/recommendations</code> exists.</p>

      <h3>Secretary usability observation (OPEN-020)</h3>
      <p>Cannot begin until Phase 1 and Phase 3 land. Today she would hit a <code>localhost says:</code> modal containing a Postgres error on her first action.</p>

      <h3>Infrastructure and purchasing</h3>
      <p>Persistent private scanner host. Supabase PITR tier. Error-tracking and uptime vendors. A staging Supabase project. Approved logo artwork (OPEN-024).</p>

      <h3>External vendors</h3>
      <p>Meta app review. Penetration test firm.</p>
    </section>

    <!-- ============ K ============ -->
    <section id="k">
      <h2><span class="sec">K</span>Do not build yet</h2>
      <p>Billing, payments, accounting. General-purpose AI. Broad calendar and e-signature integrations — the fail-closed stubs are correct; leave them. Advanced client self-service. Portal notifications and attachments. OCR. Reputation management. Decorative dashboards and visual-theme expansion. Remaining executive packet types beyond the Matter Cover Sheet. Contact merge and relationship management beyond duplicate detection.</p>
      <p>And specifically: the PostHog warehouse-reader and marketing-funnel analytics schema in PR #59 — <strong>take the containment half of that PR, and hold the 625-line analytics-schema migration until OPEN-025 and OPEN-006 are approved</strong>.</p>
      <div class="note">
        <span class="label">On rewriting</span>
        <p><strong>Do not rewrite anything.</strong> I looked for a case for it and there isn't one. The database design, the RPC pattern, the state machines, the print chrome, the identity SSOT and the pilot registry are all sound and worth building on. Every defect found is a bounded correction to an existing system. A rewrite would discard the strongest asset in the repository to fix problems that are, without exception, local.</p>
      </div>
    </section>

    <!-- ============ L ============ -->
    <section id="l">
      <h2><span class="sec">L</span>Recommended repository-control improvements</h2>
      <p>Branch protection on <code>main</code> — three required jobs, at least one review, linear history; ten commits bypassed review on 2026-07-24, one of them a self-pushing <code>contents: write</code> workflow. Prohibit <code>contents: write</code> in workflows. One lockfile, no <code>pnpm import</code>.</p>
      <p>Documentation-freshness enforcement: require every PR touching <code>src/</code> or <code>supabase/migrations/</code> to update a traceability-matrix row with concrete test paths, and add a CI check that every file under <code>tests/</code> and <code>supabase/tests/</code> is referenced by at least one row.</p>
      <p>Migration naming: a single 14-digit convention, CI-enforced and strictly increasing; record <code>supabase migration list --linked</code> as a CI artifact so production's applied set is knowable. Generated DB types with a CI drift gate. Secret scanning, push protection, Dependabot, CodeQL and gitleaks.</p>
      <p>An ADR practice — <code>19_DECISION_REGISTER.md</code> already is one. The failure was that PR #58 shipped a policy-bearing feature without opening an OPEN item, which <code>MASTER_INDEX.md:65</code> forbids. Capability-register reconciliation as a PR checklist item. Release evidence: every "Production verified" line must cite a deployment URL, commit SHA and date — <code>production-deployment-retry.md:11</code> already sets exactly the right standard.</p>
    </section>

    <!-- ============ M ============ -->
    <section id="m">
      <h2><span class="sec">M</span>Final recommendation</h2>
      <p><strong>The single best next epic is EPIC-P0-A — the analytics containment hotfix.</strong></p>
      <p>It is next-unblocked, with no dependencies. It is highest-value, because it is the only finding <em>actively causing harm right now</em> rather than waiting to. And it is lowest-regret: four files, no schema, no migration, revertible in one commit, and every line of it is a strict subset of what PR #59 already implements — so no work is thrown away.</p>
      <p>Everything else in this plan is a defect waiting to be exercised. This one is a defect being exercised: 98 events from <code>battletested.vercel.app</code> on <code>/login</code>, <code>/dashboard/matters</code>, <code>/dashboard/client-portal</code> and <code>/dashboard/inquiries</code>, the most recent at 17:45 today, from a law office whose privacy notice does not mention analytics and whose own <code>docs/analytics/OUTREACH_LINK_TRACKING.md:56-58</code> says consent is required under the Data Privacy Act.</p>
      <p>Two things keep this proportionate and worth saying clearly: <strong>session replay never fired</strong> — zero <code>$snapshot</code> events — and <strong>no named person profile was ever created</strong>. The worst outcomes have not happened. But replay is a vendor-dashboard toggle rather than a code setting, and the naming script is committed and working, so both are one click away; neither would require a deploy or leave a trace in the repository. That is precisely why this ships first, and alone.</p>

      <div class="closing">
        No changes were made to the repository during this audit — no edits, no commits, no pull requests, no infrastructure or vendor changes. The only writes were <code>node_modules/</code> (gitignored, for build verification) and a lockfile probe in a scratch directory. <code>git status</code> is clean.<br><br>
        Awaiting explicit approval before implementing anything.
      </div>
    </section>

  </main>
</div>
</body>
</html>`;
