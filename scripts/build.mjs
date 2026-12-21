// Draws every image on the profile, in a dark and a light version, and writes
// the "Recently pushed" list into README.md.
//
// GitHub shows README images through <img>, which loads no web fonts, so every
// line of text is turned into outlines here from the fonts in ../fonts.
//
// Run locally with `npm run build`. With GITHUB_TOKEN set (the daily workflow
// sets it) it also redraws the contribution log and the recently pushed list.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import opentype from 'opentype.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUT = path.join(ROOT, 'assets');
const LOGIN = 'th3ygen';
const W = 830; // every image shares one width, so text sizes match on the page

const font = (f) => opentype.loadSync(path.join(ROOT, 'fonts', f));
const FONTS = {
  black: font('Archivo-Black.ttf'),
  sans: font('Archivo-Regular.ttf'),
  mono: font('JetBrainsMono-Regular.ttf'),
};

const THEMES = {
  dark: {
    bg: '#0b0c0e', rule: '#23262b', ink: '#e8eaed', body: '#c9d1d9', muted: '#7c828a',
    track: '#1b1e22', past: '#3a3f46', accent: '#c6f21a', accentInk: '#c6f21a', cell: '#c6f21a', empty: '#16191d',
  },
  light: {
    bg: '#f4f5f6', rule: '#d4d7db', ink: '#14161a', body: '#2b2f35', muted: '#55595f',
    track: '#e3e5e8', past: '#b3b8be', accent: '#c6f21a', accentInk: '#4d6100', cell: '#7a9c00', empty: '#e6e8eb',
  },
};

// ---------- drawing helpers ----------

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function width(face, str, size, ls = 0) {
  return FONTS[face].getAdvanceWidth(str, size, { kerning: true }) + ls * Math.max(0, [...str].length - 1);
}

/** One line of text as an outlined path. ls is letter spacing in px. */
function text(str, x, y, { face = 'sans', size = 12, ls = 0, fill, anchor = 'start', cls = '' }) {
  const f = FONTS[face];
  const w = width(face, str, size, ls);
  let cx = anchor === 'end' ? x - w : anchor === 'middle' ? x - w / 2 : x;
  const scale = size / f.unitsPerEm;
  const glyphs = f.stringToGlyphs(str);
  let d = '';
  glyphs.forEach((g, i) => {
    d += g.getPath(cx, y, size).toPathData(2);
    cx += g.advanceWidth * scale + ls;
    if (i < glyphs.length - 1) cx += f.getKerningValue(g, glyphs[i + 1]) * scale;
  });
  return `<path${cls ? ` class="${cls}"` : ''} fill="${fill}" d="${d}"/>`;
}

function svg(h, title, body, t, style = '') {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${h}" width="${W}" height="${h}" role="img" aria-label="${esc(title)}">
<title>${esc(title)}</title>${style ? `\n<style>${style}</style>` : ''}
<defs><clipPath id="c"><rect width="${W}" height="${h}" rx="6"/></clipPath></defs>
<g clip-path="url(#c)"><rect width="${W}" height="${h}" fill="${t.bg}"/>
${body}
</g></svg>
`;
}

const write = (name, content) => fs.writeFileSync(path.join(OUT, name), content);

function both(name, draw) {
  for (const [mode, t] of Object.entries(THEMES)) write(`${name}-${mode}.svg`, draw(t, mode));
}

const MONTHS = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'];
const stamp = (iso) => {
  const d = new Date(iso);
  return `${String(d.getUTCDate()).padStart(2, '0')} ${MONTHS[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
};

// ---------- banner ----------

function banner(t, mode) {
  const grid = `<pattern id="g" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0V24" fill="none" stroke="${t.rule}"/></pattern>
<linearGradient id="s" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#c6f21a" stop-opacity="0"/><stop offset="1" stop-color="#c6f21a" stop-opacity="${mode === 'dark' ? 0.16 : 0.3}"/></linearGradient>`;
  const mono = { face: 'mono', size: 10.5, ls: 1.6, fill: t.muted };
  const body = `<defs>${grid}</defs>
<rect width="${W}" height="230" fill="url(#g)" opacity=".55"/>
${text('DIL.SYS _ OPERATOR PROFILE', 36, 38, mono)}
${text('KUALA LUMPUR _ UTC+8', 794, 38, { ...mono, anchor: 'end' })}
<path d="M36 50.5H794" stroke="${t.rule}"/>
${text('M. AIDIL SYAZWAN HAMDAN', 34, 118, { face: 'black', size: 50, fill: t.ink })}
<rect x="36" y="128" width="236" height="7" fill="${t.accent}"/>
${text('Full-stack and mobile developer _ backend, web and mobile, shipped to production', 36, 160, { size: 17, fill: t.ink })}
<circle class="dot" cx="40" cy="198" r="4" fill="${t.accent}"/>
${text('NOW _ FULL STACK ENGINEER _ ARKI FINANCE', 52, 202, { face: 'mono', size: 11, ls: 1.2, fill: t.muted })}
${text('aidilsyaz.vercel.app', 794, 202, { face: 'mono', size: 11, ls: 1.2, fill: t.muted, anchor: 'end' })}
<rect class="scan" width="${W}" height="60" fill="url(#s)"/>`;
  const style = `.scan{transform:translateY(-60px);animation:scan 6s linear infinite}
@keyframes scan{to{transform:translateY(230px)}}
.dot{animation:pulse 2.4s ease-in-out infinite}
@keyframes pulse{50%{opacity:.25}}
@media (prefers-reduced-motion:reduce){.scan{display:none}.dot{animation:none}}`;
  return svg(230, 'M. Aidil Syazwan Hamdan, full-stack and mobile developer. Now Full Stack Engineer at Arki Finance.', body, t, style);
}

// ---------- trajectory ----------

const ROLES = [
  { org: 'ARKI FINANCE', role: 'Full Stack Engineer', from: '2025-05', to: null },
  { org: 'SATOK BRIDGE', role: 'Full-stack Developer', from: '2023-02', to: '2026-01' },
  { org: 'ASCENITY', role: 'Founder and CTO', from: '2022-12', to: '2025-05' },
  { org: 'UMPSA', role: 'Research Assistant', from: '2020-01', to: '2022-12' },
  { org: 'DITEC, UMPSA', role: 'Internship', from: '2019-08', to: '2020-01' },
];

function trajectory(t, now) {
  const y0 = 2019, y1 = 2027, left = 170, right = 806;
  const yr = (right - left) / (y1 - y0);
  const at = (ym) => {
    const [y, m] = ym.split('-').map(Number);
    return left + (y - y0 + (m - 1) / 12) * yr;
  };
  const nowX = left + (now.getUTCFullYear() - y0 + (now.getUTCMonth() + now.getUTCDate() / 31) / 12) * yr;
  let out = '';
  for (let y = y0; y < y1; y++) {
    const x = left + (y - y0) * yr;
    out += `<path d="M${x.toFixed(1)} 26V${(30 + ROLES.length * 32).toFixed(0)}" stroke="${t.rule}"/>`;
    out += text(String(y), x + 5, 20, { face: 'mono', size: 10, fill: y === now.getUTCFullYear() ? t.accentInk : t.muted });
  }
  ROLES.forEach((r, i) => {
    const y = 48 + i * 32;
    const live = r.to === null;
    out += text(r.org, 14, y, { face: 'mono', size: 10, ls: 1, fill: live ? t.ink : t.body });
    out += text(r.role, 14, y + 13, { size: 11, fill: t.muted });
    const x1 = at(r.from), x2 = live ? nowX : at(r.to);
    out += `<rect x="${x1.toFixed(1)}" y="${y - 7}" width="${(x2 - x1).toFixed(1)}" height="7" fill="${live ? t.accent : t.past}"/>`;
    if (live) out += `<circle class="dot" cx="${x2.toFixed(1)}" cy="${y - 3.5}" r="3.5" fill="${t.accent}"/>`;
  });
  const style = `.dot{animation:pulse 2.4s ease-in-out infinite}@keyframes pulse{50%{opacity:.25}}@media (prefers-reduced-motion:reduce){.dot{animation:none}}`;
  return svg(30 + ROLES.length * 32 + 6, 'Trajectory: DiTec internship 2019, UMPSA 2020 to 2022, Ascenity 2022 to 2025, Satok Bridge 2023 to 2025, Arki Finance since May 2025.', out, t, style);
}

// ---------- awards ----------

const AWARDS = [
  ['GOLD', 'ITEX 2023', 'GajahSafe'],
  ['GOLD', 'CITREX 2023', 'GajahSafe, CERDAS, CEISys, PCASSO, C/D-SOVA'],
  ['RM250K', 'MYHACKATHON, 2ND COHORT', 'Funding for GajahSafe, with Satok Bridge Digital'],
];

function awards(t) {
  let out = '';
  AWARDS.forEach(([tag, event, what], i) => {
    const y = 34 + i * 30;
    if (i) out += `<path d="M14 ${y - 20.5}H816" stroke="${t.rule}"/>`;
    out += text(tag, 14, y, { face: 'mono', size: 11, ls: 1.2, fill: t.accentInk });
    out += text(event, 96, y, { face: 'mono', size: 11, ls: 1.2, fill: t.muted });
    out += text(what, 300, y, { size: 13, fill: t.ink });
  });
  return svg(34 + AWARDS.length * 30 - 14, 'Awards: gold at ITEX 2023 for GajahSafe; gold at CITREX 2023 for GajahSafe, CERDAS, CEISys, PCASSO and C/D-SOVA; RM250k MyHackathon funding for GajahSafe.', out, t);
}

// ---------- languages ----------
// Hardcoded, December 2026: every non-fork repo th3ygen has committed to,
// public and private, own and employers'. Each repo's language share is
// weighted by th3ygen's commits in it; markup, styles and notebooks are left out.

const LANGS = [['JavaScript', 39], ['TypeScript', 39], ['Dart', 18], ['Java', 1], ['Python', 1], ['Other', 2]];

function languages(t) {
  const bar = 560, x0 = 130;
  let out = text('2,117 COMMITS _ 136 REPOS _ PUBLIC AND PRIVATE _ DEC 2026', 14, 22, { face: 'mono', size: 10, ls: 1.4, fill: t.muted });
  LANGS.forEach(([name, pct], i) => {
    const y = 50 + i * 22;
    out += text(name, 14, y, { face: 'mono', size: 11, fill: t.body });
    out += `<rect x="${x0}" y="${y - 9}" width="${bar}" height="9" fill="${t.track}"/>`;
    out += `<rect x="${x0}" y="${y - 9}" width="${Math.max(3, (bar * pct) / 100).toFixed(1)}" height="9" fill="${t.accent}" fill-opacity="${pct >= 10 ? 1 : 0.55}"/>`;
    out += text(`${pct}%`, 816, y, { face: 'mono', size: 11, fill: t.muted, anchor: 'end' });
  });
  return svg(50 + LANGS.length * 22 - 6, `Languages by commits: ${LANGS.map(([n, p]) => `${n} ${p}%`).join(', ')}.`, out, t);
}

// ---------- contribution log ----------

const LEVEL = { NONE: 0, FIRST_QUARTILE: 0.3, SECOND_QUARTILE: 0.5, THIRD_QUARTILE: 0.75, FOURTH_QUARTILE: 1 };

function contributions(t, cal) {
  const cell = 12, gap = 3, x0 = 14, y0 = 46;
  let out = text(`LAST 12 MONTHS _ ${cal.totalContributions.toLocaleString('en-US')} CONTRIBUTIONS`, 14, 22, { face: 'mono', size: 10, ls: 1.4, fill: t.muted });
  let lastMonth = -1;
  cal.weeks.forEach((w, wi) => {
    const x = x0 + wi * (cell + gap);
    const first = new Date(w.contributionDays[0].date);
    const m = first.getUTCMonth();
    if (m !== lastMonth && first.getUTCDate() <= 7 && wi < cal.weeks.length - 2) {
      out += text(MONTHS[m], x, 38, { face: 'mono', size: 9, fill: t.muted });
    }
    lastMonth = m;
    for (const d of w.contributionDays) {
      const y = y0 + new Date(d.date).getUTCDay() * (cell + gap);
      const lv = LEVEL[d.contributionLevel] ?? 0;
      out += lv
        ? `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" fill="${t.cell}" fill-opacity="${lv}"/>`
        : `<rect x="${x}" y="${y}" width="${cell}" height="${cell}" fill="${t.empty}"/>`;
    }
  });
  return svg(y0 + 7 * (cell + gap) + 11, `${cal.totalContributions} contributions in the last 12 months.`, out, t);
}

// ---------- GitHub data ----------

async function github() {
  const token = process.env.GITHUB_TOKEN;
  if (!token) return null;
  const query = `query($login:String!){user(login:$login){
    contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{date contributionLevel}}}}
    repositories(first:12,privacy:PUBLIC,isFork:false,ownerAffiliations:OWNER,orderBy:{field:PUSHED_AT,direction:DESC}){
      nodes{name url pushedAt defaultBranchRef{target{...on Commit{messageHeadline url}}}}}}}`;
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: { Authorization: `bearer ${token}`, 'Content-Type': 'application/json', 'User-Agent': 'profile-build' },
    body: JSON.stringify({ query, variables: { login: LOGIN } }),
  });
  const json = await res.json();
  if (!res.ok || json.errors) throw new Error(`GitHub API: ${res.status} ${JSON.stringify(json.errors ?? json)}`);
  return json.data.user;
}

const mdEsc = (s) => s.replace(/([\\`*_[\]<>|#])/g, '\\$1');

function recent(repos) {
  const lines = repos
    .filter((r) => r.name !== LOGIN && r.defaultBranchRef?.target)
    .slice(0, 4)
    .map((r) => {
      let msg = r.defaultBranchRef.target.messageHeadline.trim();
      if (msg.length > 72) msg = `${msg.slice(0, 71).trimEnd()}…`;
      return `\`${stamp(r.pushedAt)}\` _ [**${r.name}**](${r.url}) _ ${mdEsc(msg)}  `;
    });
  const readme = path.join(ROOT, 'README.md');
  const src = fs.readFileSync(readme, 'utf8');
  const next = src.replace(
    /(<!-- RECENT:START -->)[\s\S]*?(<!-- RECENT:END -->)/,
    `$1\n${lines.join('\n')}\n$2`,
  );
  fs.writeFileSync(readme, next);
}

// ---------- run ----------

fs.mkdirSync(OUT, { recursive: true });
const now = new Date();
both('banner', banner);
both('trajectory', (t) => trajectory(t, now));
both('awards', awards);
both('languages', languages);

const user = await github();
if (user) {
  const cal = user.contributionsCollection.contributionCalendar;
  both('contributions', (t) => contributions(t, cal));
  recent(user.repositories.nodes);
  console.log(`drew everything, ${cal.totalContributions} contributions`);
} else {
  console.log('drew the static images; set GITHUB_TOKEN to redraw the contribution log and recent pushes');
}
