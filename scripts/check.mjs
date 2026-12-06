import assert from 'node:assert/strict';
import { readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
const dist = path.join(root, 'dist');
const { site, members } = JSON.parse(await readFile(path.join(root, 'data/cards.json'), 'utf8'));
const base = new URL(process.env.SITE_URL || site.baseUrl);
const prefix = base.pathname.replace(/\/$/, '');
for (const filename of ['index.html', '404.html', ...members.map(member => `${member.slug}/index.html`)]) {
  const html = await readFile(path.join(dist, filename), 'utf8');
  const current = new URL(filename.replace(/index\.html$/, ''), base.href + (base.href.endsWith('/') ? '' : '/'));
  assert(html.includes('lang="it"'), `${filename}: language missing`);
  assert(!html.includes('undefined'), `${filename}: undefined value`);
  for (const match of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const target = new URL(match[1].replace(/&amp;/g, '&'), current);
    if (target.origin !== base.origin || match[1].startsWith('#')) continue;
    let relative = decodeURIComponent(target.pathname);
    if (prefix) { assert(relative.startsWith(prefix + '/')); relative = relative.slice(prefix.length); }
    let localPath = path.join(dist, relative);
    if (relative.endsWith('/')) localPath = path.join(localPath, 'index.html');
    assert((await stat(localPath)).isFile(), `${filename}: broken asset ${target.pathname}`);
  }
}
for (const member of members) {
  const card = await readFile(path.join(dist, member.slug, 'contact.vcf'), 'utf8');
  assert(card.startsWith('BEGIN:VCARD\r\nVERSION:3.0\r\n'));
  assert(card.endsWith('END:VCARD\r\n'));
  assert(card.includes(`EMAIL;TYPE=INTERNET,WORK:${member.email}`));
  for (const line of card.split('\r\n')) assert(Buffer.byteLength(line) <= 75, 'vCard line too long');
  const qr = await readFile(path.join(dist, member.slug, 'qr.svg'), 'utf8');
  assert(qr.includes('<svg') && qr.includes('<path'), 'QR SVG missing');
  const pass = JSON.parse(await readFile(path.join(root, 'wallet', `${member.slug}.pass.json`), 'utf8'));
  assert.equal(pass.barcodes[0].message, `${base.href.replace(/\/$/, '')}/${member.slug}/`);
  const html = await readFile(path.join(dist, member.slug, 'index.html'), 'utf8');
  assert.equal(html.includes('Aggiungi a Apple Wallet'), Boolean(member.walletUrl), 'Wallet should be available only with a real signed pass');
}
console.log(`Checked ${members.length} card(s): links, assets, vCards, QR assets and Wallet configuration.`);
