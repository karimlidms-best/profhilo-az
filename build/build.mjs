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

// ---- Həkimlər: content/doctors.json → siyahı, profillər, ana səhifə, sitemap ----
const DOCS = readJSON('content/doctors.json');
const AZ = 'aAbBcCçÇdDeEəƏfFgGğĞhHxXıIiİjJkKqQlLmMnNoOöÖpPrRsSşŞtTuUüÜvVyYzZ';
const azKey = (s) => [...s].map((ch) => { const k = AZ.indexOf(ch); return k < 0 ? 'zz' + ch : String.fromCharCode(200 + (k >> 1)); }).join('');
const doctors = DOCS.doctors.filter((d) => d.name && d.slug && d.phone)
  .sort((a, b) => (azKey(a.name) < azKey(b.name) ? -1 : 1));
const lowerAz = (s) => s.toLocaleLowerCase('az');
const upperAz = (s) => s.toLocaleUpperCase('az');
const initials = (n) => n.split(/\s+/).filter((w) => w && lowerAz(w) !== 'xanım' && lowerAz(w) !== 'bəy').slice(0, 2).map((w) => upperAz(w[0])).join('');
const LOC = { 'Bakı': 'Bakıda', 'Gəncə': 'Gəncədə', 'Şirvan': 'Şirvanda', 'Sumqayıt': 'Sumqayıtda' };
const fold = (s) => lowerAz(s).replace(/ə/g, 'e').replace(/ı/g, 'i').replace(/ö/g, 'o').replace(/ü/g, 'u').replace(/ğ/g, 'g').replace(/ş/g, 's').replace(/ç/g, 'c').replace(/\u0307/g, '');
const phoneKeys = (p) => { const d = p.replace(/\D/g, ''); const local = d.startsWith('994') ? d.slice(3) : d.replace(/^0/, ''); return `994${local} 0${local}`; };
const tel = (p) => p.replace(/[^\d+]/g, '');
const card = (d, prefix) =>
  `<a class="card dcard" href="${prefix}hekimler/${d.slug}/" data-s="${attr(fold(d.name) + ' ' + (d.instagram || '').toLowerCase())}" data-p="${phoneKeys(d.phone)}" data-city="${attr(d.city)}" data-l="${attr(upperAz(d.name[0]))}">${ava(d, prefix)}<div class="i"><span class="tag vtag"><svg width="11" height="11" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4A9FF5" d="M12 1.5l2.6 1.9 3.2-.1 1 3 2.6 1.9-1 3.1 1 3.1-2.6 1.9-1 3-3.2-.1L12 22.5l-2.6-1.9-3.2.1-1-3-2.6-1.9 1-3.1-1-3.1 2.6-1.9 1-3 3.2.1z"/><path d="M7.5 12.3l3 3 6-6.2" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>VERIFIED</span><h3>${esc(d.name)}</h3><span>${esc(d.city)}</span><span class="link" style="margin-top:6px">Profilə bax →</span></div></a>`;
const IG_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none"/></svg>';
const TEL_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/></svg>';
const contact = (d) => {
  const row = 'display:inline-flex;align-items:center;gap:8px;color:var(--ink)';
  let h = `<div style="display:flex;flex-direction:column;gap:8px;font-size:15px"><span>${esc(d.city)}</span>`;
  h += `<a href="tel:${tel(d.phone)}" style="${row}">${TEL_SVG}${esc(d.phone)}</a>`;
  if (d.instagram) h += `<a href="https://www.instagram.com/${encodeURIComponent(d.instagram)}/" target="_blank" rel="noopener" style="${row}">${IG_SVG}@${esc(d.instagram)}</a>`;
  return h + '</div>';
};
const hasPhoto = (d) => fs.existsSync(path.join(ROOT, 'assets/img/hekimler', d.slug + '.jpg'));
const ava = (d, prefix, extra = '') => hasPhoto(d)
  ? `<div class="ava ph"${extra} aria-hidden="true"><img src="/assets/img/hekimler/${d.slug}.jpg" alt="" width="320" height="320" loading="lazy" decoding="async"></div>`
  : `<div class="ava"${extra} aria-hidden="true">${esc(initials(d.name))}</div>`;
const TPL = fs.readFileSync(path.join(ROOT, 'build/templates/doctor.html'), 'utf8');
function doctorPage(d) {
  const title = `${d.name} — Profhilo Həkimi, ${d.city}`;
  const desc = `${d.name} — ${LOC[d.city] || d.city + ' şəhərində'} Profhilo® proseduru aparan təsdiqlənmiş mütəxəssis. 5 nöqtə proseduru üçün konsultasiyaya onlayn yazılın.`;
  return TPL.replaceAll('{{TITLE}}', attr(title)).replaceAll('{{DESC}}', attr(desc)).replaceAll('{{SLUG}}', d.slug)
    .replaceAll('{{NAME}}', esc(d.name)).replaceAll('{{AVA}}', ava(d, '', ' style="width:200px;height:200px;font-size:64px;background:var(--bg)"')).replaceAll('{{CONTACT}}', contact(d));
}
function renderDoctors(html, urlPath) {
  const n = doctors.length;
  html = html.replace(/<!--cms:doctors-->[\s\S]*?<!--\/cms:doctors-->/, () => `<!--cms:doctors-->${doctors.map((d) => card(d, '../')).join('')}<!--/cms:doctors-->`);
  html = html.replace(/<!--cms:cities-->[\s\S]*?<!--\/cms:cities-->/, () => {
    const cities = [...new Set(doctors.map((d) => d.city))].sort((a, b) => (a === 'Bakı' ? -1 : b === 'Bakı' ? 1 : azKey(a) < azKey(b) ? -1 : 1));
    return `<!--cms:cities-->${cities.map((c) => `<option>${esc(c)}</option>`).join('')}<!--/cms:cities-->`;
  });
  html = html.replace(/<!--cms:featured-->[\s\S]*?<!--\/cms:featured-->/, () => {
    const f = (DOCS.featured || []).map((s) => doctors.find((d) => d.slug === s)).filter(Boolean);
    for (const d of doctors) { if (f.length >= 6) break; if (!f.includes(d)) f.push(d); }
    return `<!--cms:featured-->${f.slice(0, 6).map((d) => card(d, '')).join('')}<!--/cms:featured-->`;
  });
  return html;
}
// Həkim sayı (meta təsvirlər daxil) — render-in sonunda
function doctorCount(html, urlPath) {
  if (urlPath !== '/' && urlPath !== '/hekimler/') return html;
  const n = doctors.length;
  return html.replace(/\d+( təsdiqlənmiş həkim)/g, `${n}$1`).replace(/(Bütün həkimləri gör \()\d+\)/, `$1${n})`)
             .replace(/(<b id="cnt"[^>]*>)\d+(<\/b>)/, `$1${n}$2`);
}
function writeDoctors() {
  const dir = path.join(OUT, 'hekimler');
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) if (e.isDirectory()) fs.rmSync(path.join(dir, e.name), { recursive: true });
  for (const d of doctors) {
    fs.mkdirSync(path.join(dir, d.slug), { recursive: true });
    fs.writeFileSync(path.join(dir, d.slug, 'index.html'), doctorPage(d));
  }
  const sm = path.join(OUT, 'sitemap.xml');
  fs.writeFileSync(sm, fs.readFileSync(sm, 'utf8').replace(/  <!--cms:doctor-urls-->/, doctors.map((d) => `  <url><loc>https://profhilo.az/hekimler/${d.slug}/</loc></url>`).join('\n')));
}

function copyDir(src, dst) {
  fs.mkdirSync(dst, { recursive: true });
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    if (src === ROOT && SKIP.has(e.name)) continue;
    const s = path.join(src, e.name), d = path.join(dst, e.name);
    if (e.isDirectory()) copyDir(s, d); else fs.copyFileSync(s, d);
  }
}

function render(html, urlPath) {
  html = renderDoctors(html, urlPath);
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
  return doctorCount(html, urlPath);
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
writeDoctors();
walk(OUT);
console.log('Həkimlər:', doctors.length);
console.log('Build hazırdır →', path.relative(ROOT, OUT));
