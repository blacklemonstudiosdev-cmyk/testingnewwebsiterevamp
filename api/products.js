// Vercel serverless function: scans the content folders at request time and
// emits `window.BLACKLEMON_DATA = {...};` as JavaScript. This means a new
// product registers automatically the moment its folder is deployed — no
// data.js to edit and no build step. Loaded from index.html via
// <script src="/api/products"></script> (after data.js, which it overrides).
const fs = require('fs');
const path = require('path');

const ROOT = process.cwd();
const FONT = ['.ttf', '.otf', '.woff2', '.woff'];
const IMG = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];
const PIN_TOP = ['revisionary'];

function rj(p) { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch (e) { return {}; } }
function ls(p) { try { return fs.readdirSync(p); } catch (e) { return []; } }
function isDir(p) { try { return fs.statSync(p).isDirectory(); } catch (e) { return false; } }
function isFile(p) { try { return fs.statSync(p).isFile(); } catch (e) { return false; } }
function rel(p) { return path.relative(ROOT, p).split(path.sep).join('/'); }
function ints(v, d) { const n = parseInt(String(v == null ? '' : v).replace(/[^0-9-]/g, ''), 10); return isNaN(n) ? (d || 0) : n; }
function stem(folder, name) {
  for (const f of ls(folder)) { if (path.parse(f).name.toLowerCase() === name.toLowerCase()) return rel(path.join(folder, f)); }
  return '';
}
function okey(n) { const m = /(\d+)/.exec(path.parse(n).name); return m ? [0, parseInt(m[1], 10), n.toLowerCase()] : [1, 0, n.toLowerCase()]; }
function sortKey(a, b) { for (let i = 0; i < 3; i++) { if (a[i] < b[i]) return -1; if (a[i] > b[i]) return 1; } return 0; }

function findFontFile(folder, fontValue) {
  const files = ls(folder).filter(f => FONT.includes(path.extname(f).toLowerCase()) && isFile(path.join(folder, f))).sort();
  if (!files.length) return '';
  const base = String(fontValue || '').replace(/\.[^.]+$/, '').trim().toLowerCase();
  for (const f of files) if (path.parse(f).name.toLowerCase() === base) return rel(path.join(folder, f));
  return rel(path.join(folder, files[0]));
}

function counterCfg(folder) {
  for (const name of ['download.json', 'counter.json']) { const p = path.join(folder, name); if (isFile(p)) return rj(p); }
  return null;
}

function buildProduct(slug, folder) {
  const d = rj(path.join(folder, 'text.json'));
  const t = String(d.type || 'website').toLowerCase();
  const e = {
    slug, name: d.name || slug, type: t, font: d.font || '', fontWeight: d.fontWeight || '',
    accent: d.accent || '#1b1b1b', status: d.status || 'Available Now', disclaimer: d.disclaimer || '',
    order: (d.order != null && d.order !== '') ? ints(d.order, 0) : null,
    tagline: d.tagline || '', ui: String(d.ui || '').trim().toLowerCase(),
    page: isFile(path.join(folder, 'page.html')) ? rel(path.join(folder, 'page.html')) : '',
    video: stem(folder, 'video')
  };
  e.available = e.status === 'Available Now' ? 'yes' : 'no';
  e.fontFile = findFontFile(folder, e.font);
  if (t === 'app') {
    const m = d.mac || {};
    e.mac = { silicon: m.silicon || '', intel: m.intel || '' };
    e.windows = d.windows || '';
    if (d.android) e.android = d.android;
  } else { e.url = d.url || ''; e.button = d.button || ''; }
  const cfg = counterCfg(folder);
  if (cfg) {
    const b = ints(cfg.baseline, 0);
    e.counter = { baseline: b, downloads: b, anchor: (cfg.anchor != null ? ints(cfg.anchor, 0) : null) };
    if (t === 'app') Object.defineProperty(e.counter, 'urls', { value: [e.mac.silicon, e.mac.intel, e.windows, e.android].filter(Boolean), enumerable: false });
  }
  return e;
}

function orderKey(p) {
  return [p.available === 'yes' ? 0 : 1, PIN_TOP.includes(p.slug) ? 0 : 1,
    typeof p.order === 'number' ? p.order : 1e6, (p.name || p.slug || '').toLowerCase()];
}

function buildProducts() {
  const base = path.join(ROOT, 'Inside', 'products');
  const out = [];
  for (const s of ls(base).sort()) {
    const f = path.join(base, s);
    if (isDir(f) && !s.startsWith('.')) out.push(buildProduct(s, f));
  }
  out.sort((a, b) => sortKey(orderKey(a), orderKey(b)));
  return out;
}

function buildBlogs() {
  const base = path.join(ROOT, 'blogs');
  const out = [];
  for (const s of ls(base).sort()) {
    const f = path.join(base, s);
    if (!isDir(f) || s.startsWith('.')) continue;
    const d = rj(path.join(f, 'blog.json'));
    const imgs = ls(f).filter(x => IMG.includes(path.extname(x).toLowerCase()))
      .sort((a, b) => sortKey(okey(a), okey(b))).map(x => rel(path.join(f, x)));
    out.push({ slug: s, title: d.title || s, author: d.author || '', date: d.date || '',
      cover: imgs[0] || '', images: imgs, body: d.body || '' });
  }
  return out;
}

function escHtml(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
function inlineMd(t) { return escHtml(t).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/(?<!_)_([^_]+)_(?!_)/g, '<em>$1</em>'); }
function mdToHtml(md) {
  const lines = md.split('\n'); const out = []; let i = 0;
  while (i < lines.length) {
    const ln = lines[i].replace(/\s+$/, '');
    if (!ln.trim()) { i++; continue; }
    if (ln.startsWith('### ')) { out.push('<h3>' + inlineMd(ln.slice(4).trim()) + '</h3>'); i++; }
    else if (ln.startsWith('## ')) { out.push('<h2>' + inlineMd(ln.slice(3).trim()) + '</h2>'); i++; }
    else if (ln.startsWith('# ')) { out.push('<h1>' + inlineMd(ln.slice(2).trim()) + '</h1>'); i++; }
    else if (/^\s*[-*] /.test(ln)) {
      const items = [];
      while (i < lines.length && /^\s*[-*] /.test(lines[i])) { items.push('<li>' + inlineMd(lines[i].trim().slice(2).trim()) + '</li>'); i++; }
      out.push('<ul>' + items.join('') + '</ul>');
    } else {
      const buf = [ln]; i++;
      while (i < lines.length && lines[i].trim() && !/^\s*(#|[-*] )/.test(lines[i])) { buf.push(lines[i].replace(/\s+$/, '')); i++; }
      out.push('<p>' + inlineMd(buf.join(' ')) + '</p>');
    }
  }
  return out.join('\n');
}
function readLegal(name) {
  const p = path.join(ROOT, 'legal', name + '.md');
  if (!isFile(p)) return { title: name[0].toUpperCase() + name.slice(1), html: '' };
  const md = fs.readFileSync(p, 'utf8'); const m = /^#\s+(.+)$/m.exec(md);
  return { title: m ? m[1].trim() : name, html: mdToHtml(md) };
}

function buildData() {
  const ins = path.join(ROOT, 'Inside');
  const rv = rj(path.join(ROOT, 'data', 'reviews.json'));
  const reviews = rv.reviews || [];
  const st = rv.stats || {};
  const cnt = ints(st.count, reviews.length);
  const ssum = ints(st.sum, reviews.reduce((a, r) => a + ints(r.rating, 0), 0));
  const contactRaw = rj(path.join(ROOT, 'Footer', 'contact.json'));
  const contact = {};
  for (const k of Object.keys(contactRaw)) if (typeof contactRaw[k] === 'string' && contactRaw[k].trim()) contact[k] = contactRaw[k];
  return {
    intro: { logo: stem(ins, 'logo'), featured: (rj(path.join(ins, 'header', 'text.json')).product) || '' },
    products: buildProducts(),
    contact,
    blogs: buildBlogs(),
    reviews,
    reviewStats: { count: cnt, sum: ssum, average: cnt ? Math.round((ssum / cnt) * 100) / 100 : 0 },
    greeting: { text: (rj(path.join(ins, 'greeting', 'text.json')).text) || '', logo: stem(ins, 'logo') },
    about: { signature: stem(ins, 'about-signature') },
    legal: { terms: readLegal('terms'), privacy: readLegal('privacy') },
    kitUid: '4c7df81a89'
  };
}


/* ---------- live download counters ----------
   download.json's `baseline` is the number to show; real GitHub release downloads
   made after the counter was anchored are added on top. The anchor comes from
   download.json, else from the last scripts/build.py run (data/data.js). If GitHub
   can't be reached the last known figure (or the baseline) is shown, never zero. */
const LIVE_MS = 30 * 60 * 1000;   // GitHub allows 60 unauthenticated calls/hour per IP, so don't ask often
const INSTALLER = /\.(dmg|exe|msi|pkg|appimage|deb|rpm|apk)$/i;   // real installs only: not latest-mac.yml, .blockmap or .zip, which the auto-updater downloads
const liveCache = {};
function prevCounters() {
  try {
    const txt = fs.readFileSync(path.join(ROOT, 'data', 'data.js'), 'utf8');
    const d = JSON.parse(txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1));
    const out = {}; (d.products || []).forEach(p => { if (p.counter) out[p.slug] = p.counter; }); return out;
  } catch (e) { return {}; }
}
async function repoTotal(owner, repo) {
  const key = owner + '/' + repo, c = liveCache[key];
  if (c && Date.now() - c.t < LIVE_MS) return c.n;
  const stale = () => { if (c) return c.n; throw new Error('no data'); };   // GitHub unreachable or rate-limited: keep the last good figure
  const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'blacklemon-site' };
  if (process.env.GITHUB_TOKEN) headers.Authorization = 'Bearer ' + process.env.GITHUB_TOKEN;
  const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 4000);
  try {
    const r = await fetch('https://api.github.com/repos/' + key + '/releases?per_page=100', { headers, signal: ctl.signal });
    if (!r.ok) throw new Error('GitHub ' + r.status);
    const rels = await r.json(); let n = 0;
    rels.forEach(rel => (rel.assets || []).forEach(a => { if (INSTALLER.test(a.name || '')) n += ints(a.download_count, 0); }));
    liveCache[key] = { t: Date.now(), n }; return n;
  } catch (e) { return stale(); } finally { clearTimeout(to); }
}
async function liveTotal(urls) {
  const repos = [];
  (urls || []).forEach(u => { const m = /github\.com\/([^\/]+)\/([^\/]+)\/releases/i.exec(u || ''); if (m && !repos.some(r => r[0] === m[1] && r[1] === m[2])) repos.push([m[1], m[2]]); });
  if (!repos.length) return null;
  try { return (await Promise.all(repos.map(r => repoTotal(r[0], r[1])))).reduce((a, b) => a + b, 0); } catch (e) { return null; }
}
async function applyCounters(data) {
  const prev = prevCounters();
  await Promise.all(data.products.map(async p => {
    const c = p.counter; if (!c) return;
    const pv = prev[p.slug] || {};
    const sameBase = pv.baseline === c.baseline;
    const anchor = Number.isInteger(c.anchor) ? c.anchor : (sameBase && Number.isInteger(pv.anchor) ? pv.anchor : null);
    const fallback = sameBase && Number.isInteger(pv.downloads) ? pv.downloads : c.baseline;
    const total = await liveTotal(c.urls);
    c.anchor = anchor;
    c.downloads = (total != null && anchor != null) ? c.baseline + Math.max(0, total - anchor) : Math.max(c.baseline, fallback);
  }));
  return data;
}

async function handler(req, res) {
  let js;
  try { js = 'window.BLACKLEMON_DATA = ' + JSON.stringify(await applyCounters(buildData())) + ';\n'; }
  catch (e) { js = '/* products scan failed: ' + String(e).replace(/\*\//g, '') + ' */\n'; }
  res.statusCode = 200;
  res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
  res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=300, stale-while-revalidate=900');
  res.end(js);
};

module.exports = handler;
module.exports.buildData = buildData;

// allow running directly (node api/products.js) to preview the scan output
if (require.main === module) { process.stdout.write('window.BLACKLEMON_DATA = ' + JSON.stringify(buildData(), null, 2) + ';\n'); }
