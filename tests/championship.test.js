// The Hunter Championship: every four years, three days, a champion; the pages for each day open.
const assert = require('assert'), {openGame, runExams} = require('./lib');
(async () => {
  const {browser, page, errors} = await openGame({fast: true});
  await runExams(page, 90);
  const r = await page.evaluate(() => { render = window.__render; const bad = [], C = WORLD.champs || [];
    if(C.length < 10) bad.push('only ' + C.length + ' championships');
    C.forEach(c => { if(c.champ === c.runner) bad.push('champion is runner-up');
      if(c.ed % 4) bad.push('off-year ' + c.ed);
      const f = c.m[c.m.length - 1]; if(!f || f.rd !== 'Final' || Math.max(...f.s) !== 2) bad.push('no proper final ' + c.ed);
      if(c.m.filter(m => m.rd === 'Quarter-final').length !== 4) bad.push('quarters ' + c.ed);
      if(c.d1 && c.d1.some(x => x[1] + x[2] !== 3)) bad.push('day 1 not three bouts');
      if(c.d1 && c.stars.some(l => c.d1.some(x => x[0] === l))) bad.push('a ★★★ fought on day 1'); });
    const last = C[C.length - 1]; [1, 2, 3].forEach(d => { CH_DAY = d; openChamp(last.ed); if(!document.getElementById('chD' + d) || document.getElementById('chD' + d).hidden) bad.push('day ' + d); });
    if(!/The Hunter Championship/.test(document.getElementById('pane-world').innerHTML)) bad.push('no championship page in the World');
    // leaf back to the first one
    CH_I = 0; renderWorld(); if(!document.getElementById('pane-world').innerHTML.includes(ordinal(C[0].ed))) bad.push('no earlier championship');
    // every entrant has a result; the champion's profile lists the run; the tags count from the records
    if(Object.keys(last.res || {}).length !== last.n) bad.push('results for ' + Object.keys(last.res || {}).length + ' of ' + last.n);
    const ch = hLic(last.champ); if(ch){ openHunter(ch.license); const t = document.querySelector('.sheet').textContent; if(!/Hunter Championship/.test(t) || !/Champion/.test(t)) bad.push('no runs on the profile'); closeModal(); }
    const fin = C.map(c => c.runner).find((l, i, A) => A.indexOf(l) !== i); if(fin && !specialTags(hLic(fin)).some(x => /finalist ×/.test(x))) bad.push('finalist tag does not count');
    if(!document.querySelector) bad.push('x');
    wdTab = 'arena'; renderWorld(); if(!/Hunter Championship/.test(document.getElementById('pane-world').innerHTML)) bad.push('no championship list in the arena');
    const fx = C.map(c => c.frac), st = C.map(c => hStars(hLic(c.champ) || {})).reduce((a, s) => (a[s] = (a[s] || 0) + 1, a), {});
    return {bad, n: C.length, minF: Math.min(...fx), maxF: Math.max(...fx), entered: C.map(c => c.n).join(','), st: JSON.stringify(st), schools: C.filter(c => c.school).length}; });
  await browser.close();
  assert.deepStrictEqual(errors, []); assert.deepStrictEqual(r.bad, []);
  assert.ok(r.minF >= 10 && r.maxF <= 50, 'sign-up share out of range');
  console.log(`championship: ${r.n} held, ${r.minF}–${r.maxF}% signed up (${r.entered}), champions by stars ${r.st}, ${r.schools} from a school`);
})().catch(e => { console.error(e.message); process.exit(1); });
