import { readFile, mkdir, cp, writeFile, rm } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import QRCode from 'qrcode';

const root = fileURLToPath(new URL('../', import.meta.url));
const out = path.join(root, 'dist');
const { site, members } = JSON.parse(await readFile(path.join(root, 'data/cards.json'), 'utf8'));
const siteAddress = new URL(process.env.SITE_URL || site.baseUrl);
if (siteAddress.protocol !== 'https:' || siteAddress.search || siteAddress.hash || siteAddress.username || siteAddress.password) throw new Error('SITE_URL must be an HTTPS address without query, fragment or credentials.');
const baseUrl = siteAddress.href.replace(/\/$/, '');
const escape = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const vcf = value => String(value).replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
const foldVcardLine = line => {
  let folded = '', bytes = 0;
  for (const char of line) {
    const size = Buffer.byteLength(char, 'utf8');
    if (bytes + size > 75) { folded += '\r\n '; bytes = 1; }
    folded += char; bytes += size;
  }
  return folded;
};
const basePath = new URL(baseUrl).pathname.replace(/\/$/, '');
const local = route => `${basePath}/${route.replace(/^\//, '')}`;

for (const [index, member] of members.entries()) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(member.slug)) throw new Error('Invalid card slug.');
  if (members.findIndex(item => item.slug === member.slug) !== index) throw new Error('Duplicate card slug.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(member.email)) throw new Error('Invalid business email.');
  if (member.walletUrl && new URL(member.walletUrl, `${baseUrl}/`).protocol !== 'https:') throw new Error('Wallet URL must use HTTPS.');
}
// dist is always a generated child of this checked-in project.
if (path.dirname(path.resolve(out)) !== path.resolve(root) || path.basename(out) !== 'dist') throw new Error('Unsafe output directory.');
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });
await cp(path.join(root, 'public'), out, { recursive: true });
await writeFile(path.join(out, '.nojekyll'), '');
if (process.env.CUSTOM_DOMAIN) await writeFile(path.join(out, 'CNAME'), process.env.CUSTOM_DOMAIN.trim() + '\n');

const icon = (name, cls = '') => {
  const paths = {
    contact: '<path d="M8 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-3M16 3v6m-3-3h6"/><circle cx="10" cy="10" r="3"/><path d="M5 18c0-5 10-5 10 0"/>',
    qr: '<path d="M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h3v3h-3zm6 0h1v7h-7v-1m0-3v-1m3 1h1"/>',
    share: '<path d="M12 16V3m-4 4 4-4 4 4M5 11H3v10h18V11h-2"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="3"/><path d="m3 7 9 6 9-6"/>',
    store: '<path d="M4 10v11h16V10M2 10l3-7h14l3 7M2 10c0 3 5 3 5 0 0 3 5 3 5 0 0 3 5 3 5 0 0 3 5 3 5 0M9 21v-7h6v7"/>',
    discord: '<path d="M8 5 5 6c-2 3-3 6-3 10l5 3 2-2m6 0 2 2 5-3c0-4-1-7-3-10l-3-1-1 2H9L8 5Z"/><circle cx="8" cy="12" r="1"/><circle cx="16" cy="12" r="1"/><path d="M8 16c3 1 5 1 8 0"/>',
    github: '<path d="M9 20c-5 1-5-3-7-3m14 5v-4c0-1-.3-2-1-2 4-.5 7-2 7-6 0-2-.5-3-2-4 .5-1 .5-3 0-4-2 0-3 1-4 2-3-1-5-1-8 0C7 3 6 2 4 2c-.5 1-.5 3 0 4-1.5 1-2 2-2 4 0 4 3 5.5 7 6-.7 0-1 1-1 2v4"/>',
    pin: '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
    copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M16 4V3H3v13h1"/>',
    close: '<path d="m6 6 12 12M6 18 18 6"/>',
    wallet: '<rect x="2" y="5" width="20" height="16" rx="3"/><path d="M2 8V5a3 3 0 0 1 3-3h13v3m4 7h-7v5h7"/>'
  };
  return `<svg class="icon ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths[name] || ''}</svg>`;
};
const logo = (cls = '') => `<img class="brand-symbol ${cls}" src="${local('assets/nonick.png')}" width="44" height="44" alt="" decoding="async">`;
const header = () => `<header class="site-header"><a class="brand" href="${local('')}" aria-label="NoNick Cards, homepage">${logo()}<span>NoNick<span class="brand-suffix"> / cards</span></span></a><a class="header-link" href="${escape(site.store)}" target="_blank" rel="noopener noreferrer">Esplora NoNick</a></header>`;
const footer = () => `<footer class="site-footer"><span>Connessioni reali. Identità digitale.</span><span>NoNick Dev Team <span class="footer-mark">✳</span> ${new Date().getFullYear()}</span></footer>`;
function page({ title, description, canonical, content, member = null }) {
  return `<!doctype html>
<html lang="it"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#0b100e"><title>${escape(title)}</title><meta name="description" content="${escape(description)}"><link rel="canonical" href="${escape(canonical)}"><meta property="og:type" content="website"><meta property="og:locale" content="it_IT"><meta property="og:title" content="${escape(title)}"><meta property="og:description" content="${escape(description)}"><meta property="og:url" content="${escape(canonical)}"><meta property="og:image" content="${escape(baseUrl)}/assets/nonick.png"><link rel="icon" href="${local('assets/nonick.png')}"><link rel="stylesheet" href="${local('assets/style.css')}"><script src="${local('assets/app.js')}" defer></script></head><body${member ? ` data-profile-url="${escape(canonical)}" data-profile-name="${escape(member.name)}"` : ''}><a class="skip-link" href="#main">Vai al contenuto</a><div class="ambient" aria-hidden="true"></div><div class="page-shell">${header()}${content}${footer()}</div><div class="toast" role="status" aria-live="polite" hidden></div></body></html>`;
}
const contactLinks = member => `<div class="contact-links"><a href="mailto:${escape(member.email)}"><span class="link-icon">${icon('mail')}</span><span><span class="link-label">Parliamone</span><strong>${escape(member.email)}</strong></span></a><a href="${escape(site.discord)}" target="_blank" rel="noopener noreferrer"><span class="link-icon">${icon('discord')}</span><span><span class="link-label">Supporto e community</span><strong>Discord NoNick</strong></span></a><a href="${escape(site.store)}" target="_blank" rel="noopener noreferrer"><span class="link-icon">${icon('store')}</span><span><span class="link-label">I nostri progetti</span><strong>NoNick Store</strong></span></a><a href="${escape(member.github)}" target="_blank" rel="noopener noreferrer"><span class="link-icon">${icon('github')}</span><span><span class="link-label">Il mio codice</span><strong>GitHub</strong></span></a></div>`;

for (const member of members) {
  const dir = path.join(out, member.slug);
  await mkdir(dir, { recursive: true });
  const url = `${baseUrl}/${member.slug}/`;
  const qr = await QRCode.toString(url, { type: 'svg', errorCorrectionLevel: 'M', margin: 4, color: { dark: '#122119', light: '#ffffff' }, width: 420 });
  await writeFile(path.join(dir, 'qr.svg'), qr);
  const vcard = ['BEGIN:VCARD', 'VERSION:3.0', `FN:${vcf(member.name)}`, `N:${vcf(member.name)};;;;`, `ORG:${vcf(member.team)}`, `TITLE:${vcf(member.role)}`, `EMAIL;TYPE=INTERNET,WORK:${vcf(member.email)}`, `URL:${url}`, `X-SOCIALPROFILE;TYPE=github:${member.github}`, `NOTE:${vcf(`NoNick Store: ${site.store}\nDiscord: ${site.discord}`)}`, 'END:VCARD', ''].join('\r\n');
  await writeFile(path.join(dir, 'contact.vcf'), vcard.split('\r\n').map(foldVcardLine).join('\r\n'));
  const content = `<main id="main" class="profile-main"><nav class="breadcrumb" aria-label="Percorso"><a href="${local('')}">Il team</a><span>/</span><span>${escape(member.name)}</span></nav><section class="profile-layout" aria-label="Biglietto da visita di ${escape(member.name)}"><div class="profile-story"><p class="eyebrow"><span class="tiny-mark" aria-hidden="true">✳</span> IL TUO PROSSIMO CONTATTO</p><h1>Piacere,<br>sono <span>${escape(member.name)}.</span></h1><p class="profile-bio">${escape(member.bio)}</p><p class="location">${icon('pin')} ${escape(member.location)}</p><div class="story-note"><span class="note-line" aria-hidden="true"></span><p>Un’idea per la tua città?<br><strong>Diamole un posto nel mondo.</strong></p></div></div><div class="card-column"><article class="business-card"><div class="card-grid" aria-hidden="true"></div><div class="card-top"><span class="card-brand">NoNick<span>DEV TEAM</span></span>${logo('card-logo')}</div><div class="card-identity"><p>DIGITAL BUSINESS CARD</p><h2>${escape(member.name)}</h2><span>${escape(member.role)}</span></div><div class="card-bottom"><span>${escape(member.email)}</span><button class="card-qr" type="button" data-open-qr aria-label="Mostra il QR di ${escape(member.name)}">${icon('qr')}</button></div><span class="card-shine" aria-hidden="true"></span></article><div class="primary-actions"><a class="button primary" href="${local(`${member.slug}/contact.vcf`)}" download="${escape(member.name)}-NoNick.vcf">${icon('contact')}Salva contatto</a><button class="button secondary square" type="button" data-share aria-label="Condividi il profilo">${icon('share')}</button></div><button class="qr-text" type="button" data-open-qr>${icon('qr')} Mostra il mio QR code</button>${member.walletUrl ? `<a class="wallet-button" href="${escape(member.walletUrl)}">${icon('wallet')} Aggiungi a Apple Wallet</a>` : ''}</div></section><section class="connect-section" aria-labelledby="connect-title"><div class="section-caption"><span class="eyebrow">RESTIAMO IN CONTATTO</span><h2 id="connect-title">Un link. Tutto il mio mondo.</h2></div>${contactLinks(member)}</section></main><dialog class="qr-dialog" aria-labelledby="qr-title"><button class="dialog-close" type="button" data-close-qr aria-label="Chiudi">${icon('close')}</button><span class="eyebrow">FACCIAMO CONNESSIONE</span><h2 id="qr-title">${escape(member.name)} <span>× NoNick</span></h2><p>Inquadra con la fotocamera e apri il mio profilo.</p><div class="qr-image"><img src="${local(`${member.slug}/qr.svg`)}" width="280" height="280" alt="QR code per ${escape(url)}"></div><p class="qr-url">${escape(new URL(url).host + new URL(url).pathname.replace(/\/$/, ''))}</p><button class="button primary" type="button" data-copy>${icon('copy')}Copia link</button><p class="dialog-status" data-dialog-status role="status" aria-live="polite"></p><a class="qr-download" href="${local(`${member.slug}/qr.svg`)}" download="${escape(member.name)}-QR.svg">Scarica QR code</a></dialog>`;
  await writeFile(path.join(dir, 'index.html'), page({ title: `${member.name} · NoNick Cards`, description: `${member.name}, ${member.role} nel ${member.team}. Contatti, progetti e biglietto da visita digitale.`, canonical: url, content, member }));
  // Source payload for a signer; intentionally not a fake unsigned .pkpass.
  const pass = {
    formatVersion: 1, description: `${member.name} · NoNick Digital Business Card`, organizationName: 'NoNick',
    serialNumber: `nonick-${member.slug}-v1`, logoText: 'NoNick', foregroundColor: 'rgb(245, 249, 246)',
    backgroundColor: 'rgb(21, 43, 30)', labelColor: 'rgb(151, 238, 103)',
    generic: { primaryFields: [{ key: 'name', label: 'NONICK DEV TEAM', value: member.name }],
      secondaryFields: [{ key: 'role', label: 'RUOLO', value: member.role }],
      auxiliaryFields: [{ key: 'email', label: 'CONTATTO', value: member.email }],
      backFields: [{ key: 'profile', label: 'Profilo', value: url }, { key: 'store', label: 'NoNick Store', value: site.store }, { key: 'discord', label: 'Discord', value: site.discord }] },
    barcodes: [{ format: 'PKBarcodeFormatQR', message: url, messageEncoding: 'iso-8859-1', altText: `${new URL(baseUrl).host}/${member.slug}` }]
  };
  await mkdir(path.join(root, 'wallet'), { recursive: true });
  await writeFile(path.join(root, 'wallet', `${member.slug}.pass.json`), JSON.stringify(pass, null, 2) + '\n');
}

const homepage = `<main id="main" class="home-main"><section class="home-hero"><p class="eyebrow"><span class="tiny-mark" aria-hidden="true">✳</span> NONICK DIGITAL CARDS</p><h1>Il team.<br><span>A portata di link.</span></h1><p>Le persone dietro i mondi che creiamo.<br>Conosci il team NoNick e porta con te i nostri contatti.</p></section><section class="team-section" aria-labelledby="team-title"><div class="team-heading"><h2 id="team-title">Scegli una connessione</h2><span>${String(members.length).padStart(2, '0')} ${members.length === 1 ? 'profilo' : 'profili'}</span></div><div class="team-grid">${members.map(member => `<a class="member-tile" href="${local(`${member.slug}/`)}"><div class="member-tile-head"><span class="member-role">${escape(member.role)}</span>${logo()}</div><div class="member-tile-name"><span>${escape(member.team)}</span><h3>${escape(member.name)}</h3></div><div class="member-tile-foot"><span>${icon('pin')} ${escape(member.location)}</span><strong>Apri la card</strong></div></a>`).join('')}<div class="team-manifesto"><span class="manifesto-symbol" aria-hidden="true">✳</span><p>Creiamo luoghi.<br><span>Connettiamo persone.</span></p><span class="eyebrow">FIVE M. ONE TEAM.</span></div></div></section></main>`;
await writeFile(path.join(out, 'index.html'), page({ title: 'NoNick Cards · Il team, a portata di link', description: 'I biglietti da visita digitali del team NoNick. Scopri i profili, salva i contatti e condividi le connessioni.', canonical: `${baseUrl}/`, content: homepage }));
await writeFile(path.join(out, '404.html'), page({ title: 'Profilo non trovato · NoNick Cards', description: 'Questo profilo non è disponibile.', canonical: `${baseUrl}/`, content: `<main id="main" class="home-main"><section class="home-hero"><p class="eyebrow">404 / CONNESSIONE MANCANTE</p><h1>Questa card<br><span>non c’è.</span></h1><p>Il link potrebbe essere cambiato. Ritrova il tuo contatto nel team.</p><a class="button primary inline-button" href="${local('')}">Torna al team</a></section></main>` }));
await writeFile(path.join(out, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${baseUrl}/sitemap.xml\n`);
await writeFile(path.join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${escape(baseUrl)}/</loc></url>${members.map(member => `<url><loc>${escape(baseUrl)}/${member.slug}/</loc></url>`).join('')}</urlset>`);
console.log(`Built ${members.length} card(s): ${out}`);
