// Profhilo.az — saytı content/*.json məlumatları ilə yığır.
// Admin paneldə (/admin) edilən dəyişikliklər content/ qovluğuna yazılır,
// Vercel hər yayımda bu skripti işlədib nəticəni dist/ qovluğuna qoyur.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.join(ROOT, 'dist');
const SKIP = new Set(['.git', 'dist', 'build', 'content', 'api', 'node_modules', '.vercel', 'vercel.json', 'package.json', 'README.md']);

const readJSON = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const attr = (s) => esc(s).replace(/"/g, '&quot;');
// Mətndə boş sətir = yeni abzas deyil, sadəcə sətir keçidi (<br>)
const text = (s) => esc(String(s ?? '').trim()).replace(/\r?\n/g, '<br>');

const products = {};
for (const f of fs.readdirSync(path.join(ROOT, 'content/products'))) {
  if (f.endsWith('.json')) products[f.replace('.json', '')] = readJSON('content/products/' + f);
}
const banners = readJSON('content/banners.json');
const seo = Object.fromEntries(readJSON('content/seo.json').pages.map((p) => [p.path, p]));
const data = { products, banners };

const get = (key) => key.split('.').reduce((o, k) => (o == null ? undefined : o[k]), data);

function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    if (src === ROOT && SKIP.has(e.name)) continue;
    const s = path.join(src, e.name), d = path.join(dst, e.name);
    if (e.isDirectory()) copyDir(s, d); else fs.copyFileSync(s, d);
  }
}

function render(html, urlPath) {
  // Mətn sahələri: <p data-cms="products.profhilo.short">…</p>
  html = html.replace(/<(p|span|div|h[1-6])(\b[^>]*?)\sdata-cms="([^"]+)"([^>]*)>[\s\S]*?<\/\1>/g, (m, tag, a, key, b) => {
    const v = get(key);
    return v == null ? m : `<${tag}${a} data-cms="${key}"${b}>${text(v)}</${tag}>`;
  });
  // Şəkillər: <img src=".." alt=".." data-cms-img="products.profhilo">
  html = html.replace(/<img\b[^>]*\sdata-cms-img="([^"]+)"[^>]*>/g, (m, key) => {
    const v = get(key);
    if (!v || !v.image) return m;
    return m.replace(/\ssrc="[^"]*"/, ` src="${attr(v.image)}"`).replace(/\salt="[^"]*"/, ` alt="${attr(v.alt)}"`);
  });
  // Nəticələr səhifəsindəki banner slayderi
  if (html.includes('<!--cms:slides-->')) {
    const slides = (banners.slides || []).filter((s) => s.desktop || s.mobile);
    const sl = slides.map((s, i) =>
      `\n    <div class="hs-slide${i === 0 ? ' on' : ''}"><picture><source media="(min-width:901px)" srcset="${attr(s.desktop || s.mobile)}" width="2560" height="800"><img class="hs-fg" src="${attr(s.mobile || s.desktop)}" alt="${attr(s.alt)}" width="1280" height="720"${i ? ' loading="lazy"' : ''}></picture></div>`).join('') + '\n  ';
    const dots = slides.map((s, i) => `<button type="button"${i === 0 ? ' class="on"' : ''} aria-label="Slayd ${i + 1}"></button>`).join('');
    html = html.replace(/<!--cms:slides-->[\s\S]*?<!--\/cms:slides-->/, `<!--cms:slides-->${sl}<!--/cms:slides-->`)
               .replace(/<!--cms:dots-->[\s\S]*?<!--\/cms:dots-->/, `<!--cms:dots-->${dots}<!--/cms:dots-->`);
  }
  // Meta title və description
  const p = seo[urlPath];
  if (p) {
    if (p.title) {
      html = html.replace(/<title>[^<]*<\/title>/, `<title>${esc(p.title)}</title>`)
                 .replace(/(<meta (?:property|name)="(?:og|twitter):title" content=")[^"]*"/g, `$1${attr(p.title)}"`);
    }
    if (p.description) {
      html = html.replace(/(<meta name="description" content=")[^"]*"/, `$1${attr(p.description)}"`)
                 .replace(/(<meta (?:property|name)="(?:og|twitter):description" content=")[^"]*"/g, `$1${attr(p.description)}"`);
    }
  }
  return html;
}

function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const f = path.join(dir, e.name);
    if (e.isDirectory()) { if (!f.startsWith(path.join(OUT, 'admin'))) walk(f); continue; }
    if (!e.name.endsWith('.html')) continue;
    const rel = '/' + path.relative(OUT, f).replace(/\\/g, '/');
    const urlPath = rel.endsWith('/index.html') ? rel.slice(0, -'index.html'.length) : rel;
    fs.writeFileSync(f, render(fs.readFileSync(f, 'utf8'), urlPath));
  }
}

fs.rmSync(OUT, { recursive: true, force: true });
copyDir(ROOT, OUT);
walk(OUT);
console.log('Build hazırdır →', path.relative(ROOT, OUT));
