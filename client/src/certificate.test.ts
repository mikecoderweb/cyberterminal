import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { pdfFromJpeg } from './certificate';
import { ranks } from './game';

test('pdfFromJpeg: to\'g\'ri sarlavha, xref ofsetlari va rasm baytlari', () => {
  const jpeg = new Uint8Array([0xff, 0xd8, 1, 2, 3, 0xff, 0xd9]);
  const pdf = pdfFromJpeg(jpeg, 100, 50);
  const text = Buffer.from(pdf).toString('latin1');
  assert.ok(text.startsWith('%PDF-1.4'));
  assert.ok(text.endsWith('%%EOF\n'));
  assert.ok(text.includes('/MediaBox [0 0 100 50]'));
  assert.ok(text.includes(`/Length ${jpeg.length}`));
  assert.ok(Buffer.from(pdf).includes(Buffer.from(jpeg)));

  const a4 = Buffer.from(pdfFromJpeg(jpeg, 3200, 2262, [842, 595])).toString('latin1');
  assert.ok(a4.includes('/MediaBox [0 0 842 595]') && a4.includes('/Width 3200 /Height 2262') && a4.includes('q 842 0 0 595 0 0 cm'));

  // Har bir obyekt ofseti aynan "N 0 obj" ga ishora qilishi kerak
  const xref = Number(/startxref\n(\d+)/.exec(text)![1]);
  assert.ok(text.slice(xref).startsWith('xref'));
  const rows = text.slice(xref).split('\n').slice(3, 8);
  rows.forEach((row, i) => {
    const offset = Number(row.slice(0, 10));
    assert.ok(text.slice(offset).startsWith(`${i + 1} 0 obj`), `obyekt ${i + 1}`);
  });
});

test('certificate texts exist in every language, including all rank names and skills', () => {
  const keys = ['certTitle', 'certPresented', 'certReached', 'certXp', 'certDate', 'certPlatform', 'certTasks', 'certXpLabel', 'certLevel', 'certScan', 'certLanguage', 'certificates', 'certificateHint', 'certProgress', 'certLeft', 'certStart', 'certSampleName', 'certSample'];
  for (const lang of ['uz', 'en', 'ru']) {
    const data = JSON.parse(readFileSync(new URL(`./i18n/${lang}.json`, import.meta.url), 'utf8'));
    for (const key of keys) assert.ok(data.profile[key]?.length, `${lang} profile.${key}`);
    for (const key of ['title', 'subtitleGuest', 'subtitleUser', 'openProfile', 'signIn', 'signInShort', 'earned', 'locked', 'example', 'view', 'close', 'sampleNote', 'ready']) assert.ok(data.certs[key]?.length, `${lang} certs.${key}`);
    for (const rank of ranks) assert.ok(data.levels[rank.id].name && data.levels[rank.id].about, `${lang} levels.${rank.id}`);
  }
});

test('track certificates: texts in every language and a full ladder of sections', async () => {
  const { trackCertificateText, trackSampleOwner, linkedInUrl } = await import('./certificates');
  const { sectionsOf } = await import('./game');
  for (const lang of ['uz', 'en', 'ru']) {
    const data = JSON.parse(readFileSync(new URL(`./i18n/${lang}.json`, import.meta.url), 'utf8'));
    for (const key of ['trackCertTitle', 'trackCertReached', 'trackCertDone', 'trackCertSections', 'trackCertTrack', 'trackCerts', 'trackCertHint', 'trackCertProgress', 'trackCertLeft']) assert.ok(data.profile[key]?.length, `${lang} profile.${key}`);
    for (const key of ['linkedin', 'trackSampleNote']) assert.ok(data.certs[key]?.length, `${lang} certs.${key}`);
  }
  const t = ((key: string) => key) as never;
  const owner = trackSampleOwner(t, 'docker');
  const text = trackCertificateText(t, 'en', owner, true);
  assert.equal(text.rank, 'Docker');
  assert.equal(text.ladder.length, sectionsOf('docker').length);
  assert.equal(text.current, text.ladder.length - 1);
  assert.equal(text.stats[0].value, `${owner.total}/${owner.total}`);
  assert.ok(text.skills.includes('docker run'));
  assert.match(linkedInUrl('CyberTerminal — Docker', owner), /^https:\/\/www\.linkedin\.com\/profile\/add\?startTask=CERTIFICATION_NAME&name=/);
});

test('every track has an "about" text in every language and the sample name is a placeholder', async () => {
  const { systems } = await import('./systems');
  for (const lang of ['uz', 'en', 'ru']) {
    const data = JSON.parse(readFileSync(new URL(`./i18n/${lang}.json`, import.meta.url), 'utf8'));
    for (const key of ['title', 'what', 'why', 'life', 'projects']) assert.ok(data.about[key]?.length, `${lang} about.${key}`);
    for (const system of systems) for (const key of ['what', 'why', 'life', 'projects']) assert.ok(data.about[system.id]?.[key]?.length > 20, `${lang} about.${system.id}.${key}`);
    assert.ok(!/Aziz|Karimov|Alex|Morgan|Mike/i.test(data.profile.certSampleName), 'sample name must not be a real person');
  }
});
