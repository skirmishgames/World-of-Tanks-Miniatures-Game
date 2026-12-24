// Smoke test: serve the site, build a platoon, check every tab renders without console errors.
// Run: python3 -m http.server 8765 & node test/smoke.js [screenshotDir]
const { chromium } = require('playwright');
const URL = process.env.WOT_URL || 'http://localhost:8765/';
const shots = process.argv[2];

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined });
  const errors = [];
  const fail = (m) => { console.error('FAIL', m); process.exitCode = 1; };
  for (const vp of [{ width: 390, height: 844, name: 'phone' }, { width: 1280, height: 900, name: 'desktop' }]) {
    const page = await browser.newPage({ viewport: vp, acceptDownloads: true });
    page.on('pageerror', (e) => errors.push(vp.name + ': ' + e.message));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(vp.name + ': ' + m.text()); });
    await page.goto(URL + '#platoon');
    await page.waitForSelector('.nation-tabs');
    // Add a Tiger I and a T-34, fit cards
    if ((await page.locator('#catPanel .cat-item').count()) > 20) fail('catalogue should show one nation');
    await page.click('[data-nation="ussr"]');
    if (await page.isVisible('[data-add="t-34"]')) fail('type groups should start collapsed');
    await page.click('[data-type-sec="medium"] summary');
    if (!(await page.isVisible('[data-add="t-34"]'))) fail('Medium group did not open');
    await page.click('[data-nation="germany"]');
    await page.fill('#fQ', 'Tiger I');
    await page.click('[data-add="tiger-i"]');
    if (!(await page.isVisible('#fQ'))) await page.click('#catPanel summary');
    await page.fill('#fQ', '');
    await page.click('[data-nation="ussr"]');
    if (!(await page.isVisible('[data-add="t-34"]'))) fail('Medium group should stay open');
    await page.click('[data-add="t-34"]');
    // Preview a tank card from the list
    if (!(await page.isVisible('[data-nation="germany"]'))) await page.click('#catPanel summary');
    await page.click('[data-nation="germany"]');
    await page.click('[data-preview="tank:panther"]');
    if (!/Panther/.test(await page.textContent('#preview'))) fail('tank preview missing');
    if (shots) await page.screenshot({ path: `${shots}/${vp.name}-preview.png` });
    await page.click('#preview [data-close]');
    // Fit cards with the picker
    await page.click('[data-picker="0"]');
    if ((await page.locator('#picker details.pick-sec[open]').count()) !== 0) fail('sections should start collapsed');
    await page.click('#picker [data-sec="crew:Commander"] summary');
    await page.click('#picker [data-fitcard="crew|0|albrecht-dahl"]');
    if (!(await page.isVisible('#picker [data-sec="crew:Commander"] .tiles'))) fail('section closed after fitting');
    await page.click('#picker [data-cat="modules"]');
    await page.click('#picker [data-sec="modules:Engine"] summary');
    await page.click('#picker [data-fitcard="mod|engine|maybach-hl-230-trm-p45"]');
    await page.click('#picker [data-cat="equipment"]');
    await page.click('#picker [data-sec="equipment:Stays on the tank"] summary');
    await page.click('#picker [data-fitcard="up|equipment|coated-optics"]');
    await page.click('#picker [data-fitcard="up|equipment|camouflage-net"]');
    await page.click('#picker [data-cat="crew"]');
    if (shots) await page.screenshot({ path: `${shots}/${vp.name}-picker.png` });
    if (!(await page.evaluate(() => { const t = document.querySelector('.toast'); return !t || t.matches(':popover-open'); }))) fail('toast hidden behind picker');
    await page.click('#picker .pick-foot [data-close]');
    if ((await page.locator('.tank-entry .plate .art-tank').count()) !== 2) fail('tank art missing');
    if ((await page.locator('.tank-entry').first().locator('.fit-row').count()) !== 4) fail('fitted cards not listed');
    if (shots) await page.screenshot({ path: `${shots}/${vp.name}-fitted.png`, fullPage: true });
    const st = await page.textContent('.tank-entry .stat:nth-child(4)');
    if (!/5/.test(st) || !/Move 8/.test(st)) fail('effective Initiative wrong: ' + st);
    const tiger = await page.textContent('.tank-entry');
    if (!/Tiger I/.test(tiger)) fail('Tiger I entry missing');
    const cost = await page.textContent('.gauge .cost');
    if (!/^\s*1\d\d/.test(cost)) fail('unexpected total ' + cost);
    // Unique crew can't be picked twice
    await page.fill('#pLimit', '100'); await page.press('#pLimit', 'Enter');
    if (!(await page.isVisible('.warnings'))) fail('over-limit warning missing');
    if (shots) await page.screenshot({ path: `${shots}/${vp.name}-platoon.png`, fullPage: true });
    // Print
    const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#printBtn')]);
    if (!/\.pdf$/.test(dl.suggestedFilename())) fail('pdf not produced');
    if (shots) await dl.saveAs(`${shots}/sheet-${vp.name}.pdf`);
    for (const v of ['cards', 'rules', 'reference', 'scenarios', 'fan', 'about']) {
      await page.click(`.tab[data-view="${v}"]`);
      const len = (await page.textContent('#view-' + v)).length;
      if (len < 200) fail(v + ' looks empty');
      if (await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)) fail(v + ' scrolls sideways');
      if (shots) await page.screenshot({ path: `${shots}/${vp.name}-${v}.png`, fullPage: v !== 'cards' && v !== 'rules' });
    }
    // Quick reference icons and print buttons
    await page.click('.tab[data-view="reference"]');
    if ((await page.locator('#view-reference svg.ic').count()) < 40) fail('reference icons missing');
    if ((await page.locator('[data-print]').count()) !== 2) fail('print buttons missing');
    if (vp.name === 'desktop') {
      for (const f of ['A4', 'Letter']) {
        await page.evaluate((f) => { const st = document.getElementById('ps') || document.createElement('style'); st.id = 'ps'; st.textContent = '@page{size:' + f + ' portrait;margin:9mm}'; document.head.appendChild(st); document.body.classList.add('printing-ref'); document.body.classList.toggle('print-letter', f !== 'A4'); }, f);
        await page.emulateMedia({ media: 'print' });
        const pdf = await page.pdf({ preferCSSPageSize: true, printBackground: true });
        const pages = (pdf.toString('latin1').match(/\/Type\s*\/Page[^s]/g) || []).length;
        if (pages !== 2) fail(`quick reference prints ${pages} pages on ${f}`);
        await page.emulateMedia({ media: 'screen' });
        await page.evaluate(() => document.body.classList.remove('printing-ref', 'print-letter'));
      }
    }
    // Type filter in the builder
    await page.click('.tab[data-view="platoon"]');
    if (!(await page.isVisible('[data-nation="germany"]'))) await page.click('#catPanel summary');
    await page.click('[data-nation="germany"]');
    await page.click('.type-chips [data-type="heavy"]');
    const heavy = await page.locator('#catPanel .cat-item').count();
    if (heavy !== 4) fail('German heavy filter shows ' + heavy);
    if (!(await page.isVisible('[data-add="maus"]'))) fail('type chip should open its group');
    await page.click('.type-chips [data-type=""]');
    // Collection page
    await page.click('.tab[data-view="collection"]');
    await page.check('#view-collection [data-own="t-34"]');
    if (!/1<\/b> of/.test(await page.innerHTML('.coll-count'))) fail('collection count wrong');
    if (shots) await page.screenshot({ path: `${shots}/${vp.name}-collection.png`, fullPage: true });
    const [cdl] = await Promise.all([page.waitForEvent('download'), page.click('#collExport')]);
    if (cdl.suggestedFilename() !== 'wot-collection.json') fail('collection export');
    // Owned filter
    await page.click('.tab[data-view="cards"]');
    if (await page.locator('.card-group[open]').count()) fail('card groups should start closed');
    await page.click('[data-group="tanks:germany"] summary');
    if ((await page.locator('.card-grid .gcard:visible').count()) !== 16) fail('German cards did not open');
    await page.fill('#cQ', 'T-34');
    if (!(await page.locator('.card-grid .gcard:visible').count())) fail('search should open matches');
    await page.fill('#cQ', '');
    for (const [kind, total, groups] of [['crew', 88, 6], ['modules', 73, 5], ['upgrades', 40, 3], ['tanks', 65, 4]]) {
      await page.click(`[data-kind="${kind}"]`);
      const g = await page.locator('.card-group').count(), c = await page.locator('.card-group .gcard').count();
      if (g !== groups || c !== total) fail(`${kind}: ${g} groups, ${c} cards`);
    }
    await page.check('#cOwned');
    const n = await page.locator('.card-grid .gcard').count();
    if (n !== 1) fail('owned filter shows ' + n);
    await page.uncheck('#cOwned');
    // Persistence
    await page.reload();
    await page.click('.tab[data-view="platoon"]');
    if ((await page.locator('.tank-entry').count()) !== 2) fail('platoon not saved');
    // Dark mode
    await page.click('#themeBtn');
    if (shots) await page.screenshot({ path: `${shots}/${vp.name}-dark.png` });
    await page.close();
  }
  await browser.close();
  if (errors.length) { console.error(errors.join('\n')); process.exitCode = 1; }
  console.log(process.exitCode ? 'smoke test failed' : 'smoke test passed');
})();
