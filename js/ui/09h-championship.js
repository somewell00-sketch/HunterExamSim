/* ===================== THE HUNTER CHAMPIONSHIP: every four years, three days at Heaven's Arena ===================== */
// Any active Hunter may sign up (no one holding a seat): between a tenth and a half of them do, every rank and age.
// Day 1: three bouts each, two wins to go on; ★★★ Hunters skip it. Day 2: Swiss rounds, paired by record.
// Day 3: the top cut, best of three; the best campaigns of day 2 get a bye to the quarter-finals.
// The fights use the body and the Nen: the Hatsu's power and aim, its range, the vows and weaknesses under the day's
// conditions (night, rain, a closed ring), and the oldest rule of all: an ability the opponent has already seen is weaker.
const CH_EVERY = 4;
const chOk = h => usable(h) && !roleOf(h) && h.nen && h.nen.hatsu && h.attrs;
function chPow(h){
  const A = h.attrs || {}, N = h.nen || {}, X = N.hatsu || {}, g = k => A[k] == null ? 50 : A[k];
  const body = g('strength') * 0.2 + g('combat') * 0.3 + g('speed') * 0.15 + g('agility') * 0.15 + g('strategy') * 0.1 + g('determination') * 0.1;
  const nen = (N.output || 30) * 0.25 + (N.mastery || 20) * 0.35 + (N.control || 30) * 0.15 + (X.power || 40) * 0.15 + (X.accuracy || 40) * 0.1;
  const age = hunterAge(h), yrs = Math.min(20, Math.max(0, S.edition - h.edition));
  return body * 0.55 + nen * 0.6 + hStars(h) * 3 + yrs * 0.4 - Math.max(0, age - 50) * 0.6;
}
const chFar = h => /^(Long|Mid)/.test(((h.nen || {}).hatsu || {}).range || '');
// what the day's conditions do to one Hatsu, and the line that says so
function chEnv(h, env){
  const X = (h.nen || {}).hatsu || {}, vow = (X.vows || []).map(v => v.text).join(' ').toLowerCase(), wk = (X.weakness || '').toLowerCase(), ds = (X.description || '').toLowerCase();
  let m = 0, why = '';
  const say = (d, t) => { m += d; if(!why || Math.abs(d) > 6) why = t; };
  if(/only works at night/.test(vow)) say(env.night ? 6 : -10, env.night ? 'comes alive after dark' : 'is useless in daylight');
  if(/while it is raining/.test(vow)) say(env.rain ? 6 : -10, env.rain ? 'drinks the rain' : 'needs rain that never comes');
  if(/cannot be used indoors/.test(vow) && env.closed) say(-12, 'cannot be used under the arena roof');
  if(/water|rain|wet|damp|mud/.test(wk) && env.rain) say(-7, 'gutters in the rain');
  if(/light|bright|sun/.test(wk) && !env.night) say(-5, 'thins out under the floodlights');
  if(/cramped|tight|small|enclosed/.test(wk) && env.closed) say(-6, 'has no room in the closed ring');
  if(/stronger in (darkness|the dark|shadow)/.test(ds) && env.night) say(5, 'grows in the dark');
  if(/stronger in (storms|the rain|rain)/.test(ds) && env.rain) say(5, 'feeds on the storm');
  if(/stronger in (caves|halls|tight)/.test(ds) && env.closed) say(4, 'fills the closed ring');
  if(/stronger in (open|wide)/.test(ds) && !env.closed) say(4, 'has all the room it wants');
  return {m, why};
}
const chEnvTxt = e => [e.night ? 'at night' : 'by day', e.rain ? 'in the rain' : '', e.closed ? 'in the closed ring' : 'in the open ring'].filter(Boolean).join(', ');
// one bout; with detail, a few lines of how it went
function chBout(A, B, T, detail){
  const env = {night: Math.random() < 0.35, rain: Math.random() < 0.25, closed: Math.random() < 0.4};
  const ea = chEnv(A, env), eb = chEnv(B, env), seen = (x, y) => T.known.has(y.license + '>' + x.license);   // has y seen x's ability before?
  const pa = chPow(A) + ea.m - (seen(A, B) ? 6 : 0) - (T.inj[A.license] || 0), pb = chPow(B) + eb.m - (seen(B, A) ? 6 : 0) - (T.inj[B.license] || 0);
  const fa = chFar(A), fb = chFar(B), al = x => `“${((x.nen || {}).hatsu || {}).alias || 'Hatsu'}”`, fn = x => x.first || x.name.split(' ')[0];
  let ha = 100, hb = 100, how = null, r = 0, closed = false; const ex = [];
  if(detail){ const et = chEnvTxt(env); ex.push(et.charAt(0).toUpperCase() + et.slice(1) + '.');
    if(ea.why) ex.push(`${fn(A)}'s ${al(A)} ${ea.why}.`); if(eb.why) ex.push(`${fn(B)}'s ${al(B)} ${eb.why}.`);
    if(seen(B, A)) ex.push(`${fn(A)} has seen ${al(B)} before, and knows what is coming.`); if(seen(A, B)) ex.push(`${fn(B)} has seen ${al(A)} before, and knows what is coming.`); }
  while(r < 10 && !how){ r++;
    if(!closed && fa !== fb && r > 2 && Math.random() < 0.35){ closed = true; if(detail) ex.push(`${fn(fa ? B : A)} closes the distance.`); }
    const rng = (fa && !fb) ? (closed ? -4 : 6) : (fb && !fa) ? (closed ? 4 : -6) : 0;
    const ra = pa + rng + gaussR(0, 10), rb = pb - rng + gaussR(0, 10), [w, l] = ra >= rb ? [A, B] : [B, A];
    const dmg = Math.round(8 + Math.abs(ra - rb) * 0.25 + Math.random() * 6);
    if(w === A) hb -= dmg; else ha -= dmg;
    // a few beats, not every blow: the opening, the big hits, the turn
    const last = ex[ex.length - 1] || '';
    if(detail && ex.length < 8 && (r === 1 || dmg >= 17) && !last.startsWith(fn(w))) ex.push(r === 1 ? `${fn(w)} opens with ${al(w)}.` : pickR([`${fn(w)} lands ${al(w)} clean`, `${al(w)} catches ${fn(l)} off guard`, `${fn(w)} breaks through with ${al(w)}`, `${fn(l)} reads it a moment too late: ${al(w)} connects`]) + (dmg >= 21 ? `, and ${fn(l)} goes down to one knee.` : '.'));
    if(ha <= 0 || hb <= 0) how = 'knockout';
    else if(hb < 22 - ((B.attrs || {}).determination || 50) * 0.15 || ha < 22 - ((A.attrs || {}).determination || 50) * 0.15) how = 'surrender';
  }
  const win = how ? (ha <= 0 || (how === 'surrender' && ha < hb) ? B : A) : (ha >= hb ? A : B), lose = win === A ? B : A;
  how = how || 'decision';
  if(detail) ex.push(how === 'knockout' ? `${fn(lose)} does not get up. ${fn(win)} wins.` : how === 'surrender' ? `${fn(lose)} raises a hand. ${fn(win)} wins.` : `Time. The judges give it to ${fn(win)}.`);
  T.known.add(A.license + '>' + B.license); T.known.add(B.license + '>' + A.license);
  const hurt = 100 - (lose === A ? ha : hb) > 90 ? 4 : 0; if(hurt) T.inj[lose.license] = Math.min(12, (T.inj[lose.license] || 0) + hurt);
  return {w: win, l: lose, how, env, ex};
}
const gaussR = (m, s) => { let u = 0, v = 0; while(!u) u = Math.random(); while(!v) v = Math.random(); return m + s * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
// Swiss pairing: same record together, no rematch if it can be helped; an odd one out gets a bye (a win)
function chSwiss(P, R, key, T, day, rnd){
  const H = (l, x) => (T.hist[l] = T.hist[l] || []).push(x);
  const L = P.slice().sort((a, b) => R.get(b.license)[key] - R.get(a.license)[key] || Math.random() - 0.5), out = [];
  while(L.length > 1){ const a = L.shift(); let j = L.findIndex(b => !R.get(a.license).opp.includes(b.license)); if(j < 0) j = 0; out.push([a, L.splice(j, 1)[0]]); }
  if(L.length) { const b = R.get(L[0].license); b[key]++; b.bye = (b.bye || 0) + 1; H(L[0].license, [day, rnd, null, 1]); }
  out.forEach(([a, b]) => { const x = chBout(a, b, T, false), rw = R.get(x.w.license), rl = R.get(x.l.license); rw[key]++; rl[key === 'w1' ? 'l1' : 'l2']++; rw.opp.push(x.l.license); rl.opp.push(x.w.license); H(x.w.license, [day, rnd, x.l.license, 1]); H(x.l.license, [day, rnd, x.w.license, 0]); });
}
function champYear(prev, ed, add){
  if(ed % CH_EVERY) return;
  const pool = HUNTERS.filter(chOk); if(pool.length < 24) return;
  const frac = 0.1 + Math.random() * 0.4; let ent = pool.filter(() => Math.random() < frac); if(ent.length < 16) ent = pool.slice().sort(() => Math.random() - 0.5).slice(0, 16);
  const T = {known: new Set(), inj: {}, hist: {}}, R = new Map(ent.map(h => [h.license, {w1: 0, l1: 0, w2: 0, l2: 0, opp: []}]));
  // day 1: everyone but the ★★★, three rounds, two wins to go on
  const d1 = ent.filter(h => hStars(h) < 3), stars = ent.filter(h => hStars(h) >= 3);
  for(let i = 0; i < 3; i++) chSwiss(d1, R, 'w1', T, 1, i + 1);
  const through = d1.filter(h => R.get(h.license).w1 >= 2);
  // day 2: Swiss rounds, the number set by the field
  const D2 = through.concat(stars); D2.forEach(h => R.get(h.license).opp = []);
  const nR = Math.min(7, Math.max(4, Math.ceil(Math.log2(Math.max(2, D2.length)))));
  for(let i = 0; i < nR; i++) chSwiss(D2, R, 'w2', T, 2, i + 1);
  const res = h => { const o = R.get(h.license).opp.map(l => R.get(l)).filter(Boolean); return o.length ? o.reduce((a, x) => a + x.w2 / Math.max(1, x.w2 + x.l2), 0) / o.length : 0; };
  const stand = D2.map(h => ({h, w: R.get(h.license).w2, l: R.get(h.license).l2, res: res(h)})).sort((a, b) => b.w - a.w || b.res - a.res || chPow(b.h) - chPow(a.h));
  // day 3: the top cut, best of three; with a big enough field the four best campaigns wait in the quarter-finals
  const cut = stand.length >= 24 ? 12 : 8, seeds = stand.slice(0, cut).map(x => x.h), M = [];
  const bo3 = (a, b, rd) => { const g = []; let wa = 0, wb = 0; while(wa < 2 && wb < 2){ const x = chBout(a, b, T, true); g.push({w: x.w.license, how: x.how, ex: x.ex}); if(x.w === a) wa++; else wb++; }
    const w = wa > wb ? a : b; M.push({rd, a: a.license, b: b.license, s: [wa, wb], w: w.license, g});
    (T.hist[a.license] = T.hist[a.license] || []).push([3, rd, b.license, w === a ? 1 : 0, `${wa}–${wb}`]); (T.hist[b.license] = T.hist[b.license] || []).push([3, rd, a.license, w === b ? 1 : 0, `${wb}–${wa}`]); return w; };
  let qf;
  if(cut === 12){ const r1 = [[4, 11], [5, 10], [6, 9], [7, 8]].map(([i, j]) => bo3(seeds[i], seeds[j], 'Round of 12')); qf = [[seeds[0], r1[3]], [seeds[3], r1[0]], [seeds[1], r1[2]], [seeds[2], r1[1]]]; }
  else qf = [[seeds[0], seeds[7]], [seeds[3], seeds[4]], [seeds[1], seeds[6]], [seeds[2], seeds[5]]];
  const q = qf.map(([a, b]) => bo3(a, b, 'Quarter-final')), sf = [bo3(q[0], q[1], 'Semi-final'), bo3(q[2], q[3], 'Semi-final')], champ = bo3(sf[0], sf[1], 'Final');
  const runner = sf[0] === champ ? sf[1] : sf[0];
  // what it leaves behind: names, fame, and a school's gates crowded for the next four years
  champ.rp = (champ.rp || 0) + 150; champ.titles = (champ.titles || 0) + 1; runner.rp = (runner.rp || 0) + 70; runner.ru = (runner.ru || 0) + 1;
  seeds.forEach(h => { if(h !== champ && h !== runner) h.rp = (h.rp || 0) + 25; });
  const sc = typeof schOf === 'function' && champ.school && schOf(champ.school);
  if(sc && sc.st !== 'closed') sc.champ = {ed, lic: champ.license};
  const fin = M[M.length - 1];
  add(champ, 'champ', `${champ.name} wins the Hunter Championship at Heaven's Arena, ${fin.s[0] > fin.s[1] ? fin.s.join('–') : fin.s.slice().reverse().join('–')} over ${runner.name} in the final${champ.titles > 1 ? `: a ${['', '', 'second', 'third', 'fourth', 'fifth'][champ.titles] || champ.titles + 'th'} title` : ''}. ${ent.length} Hunters signed up.${sc && sc.st !== 'closed' ? ` Applicants line up at the gates of ${sc.name}.` : ''}`, 9, runner);
  // where everyone finished, kept for good (the day-by-day detail of old championships is trimmed)
  const RES = {}; d1.forEach(h => { const r = R.get(h.license); if(r.w1 < 2) RES[h.license] = ['d1', 0, r.w1, r.l1]; });
  stand.forEach((x, i) => { RES[x.h.license] = ['d2', i + 1, x.w, x.l]; });
  const lostIn = {}; M.forEach(m => { const l = m.w === m.a ? m.b : m.a; lostIn[l] = m.rd; });
  Object.keys(lostIn).forEach(l => { RES[l][0] = lostIn[l] === 'Final' ? 'F' : lostIn[l]; }); RES[champ.license][0] = 'C';
  WORLD.champs = WORLD.champs || [];
  WORLD.champs.push({res: RES, ed, n: ent.length, frac: Math.round(frac * 100), stars: stars.map(h => h.license),
    d1: d1.map(h => [h.license, R.get(h.license).w1, R.get(h.license).l1]), d2: stand.map(x => [x.h.license, x.w, x.l, Math.round(x.res * 100)]), nR, cut, m: M, hist: T.hist, champ: champ.license, runner: runner.license, school: sc ? sc.id : null});
  // only the last few keep every bout; older ones keep the podium and the top cut
  WORLD.champs.slice(0, -6).forEach(c => { if(c.d1){ delete c.d1; delete c.hist; c.d2 = (c.d2 || []).slice(0, c.cut); (c.m || []).forEach(m => m.g.forEach(g => delete g.ex)); } });
}
// a school that produced the champion draws more students until the next championship
// one Hunter's championships, newest first: how far they got each time
function champRuns(lic){
  return (WORLD.champs || []).map(c => { let r = c.res && c.res[lic];
    if(!r){ // older records: work it out from what is left
      const d1 = (c.d1 || []).find(x => x[0] === lic), i2 = (c.d2 || []).findIndex(x => x[0] === lic);
      if(c.champ === lic) r = ['C', i2 + 1, 0, 0]; else if(c.runner === lic) r = ['F', i2 + 1, 0, 0];
      else { const m = (c.m || []).find(m => (m.a === lic || m.b === lic) && m.w !== lic); if(m) r = [m.rd, i2 + 1, 0, 0]; else if(i2 >= 0) r = ['d2', i2 + 1, c.d2[i2][1], c.d2[i2][2]]; else if(d1) r = ['d1', 0, d1[1], d1[2]]; } }
    return r ? {ed: c.ed, r, n: c.n} : null; }).filter(Boolean).reverse();
}
const CH_STAGE = {C: 'Champion', F: 'Finalist', 'Semi-final': 'Semi-final', 'Quarter-final': 'Quarter-final', 'Round of 12': 'Round of 12', d2: 'Day 2', d1: 'Day 1'};
function champRunsHtml(h){
  const L = champRuns(h.license); if(!L.length) return '';
  const best = ['C', 'F', 'Semi-final', 'Quarter-final', 'Round of 12', 'd2', 'd1'].find(k => L.some(x => x.r[0] === k));
  return `<div class="ch-runs"><div class="section-h">Hunter Championship</div><p class="muted" style="margin:0 0 6px">${L.length} championship${L.length === 1 ? '' : 's'} entered · best: ${CH_STAGE[best]}</p>
    ${L.map(({ed, r, n}) => { const [k, rk, w, l] = r, top = !['d1', 'd2'].includes(k);
      return `<div class="ch-run${k === 'C' ? ' c' : k === 'F' ? ' f' : ''}"><span>${ordinal(ed)}</span><b>${CH_STAGE[k] || k}</b><span class="muted">${k === 'd1' ? `${w}–${l}, out on the first day` : k === 'd2' ? `${ordinal(rk)} of the Swiss rounds, ${w}–${l}` : rk ? `top cut · ${ordinal(rk)} after the Swiss rounds` : 'top cut'} · ${n} entered</span><button type="button" class="ch-op" data-champ="${ed}">Open ›</button></div>`; }).join('')}</div>`;
}
const schChampW = (sid, ed) => { const s = sid && typeof schOf === 'function' && schOf(sid); return s && s.champ && ed - s.champ.ed < CH_EVERY ? 2.2 : 1; };

/* ---------- the pages ---------- */
function champListHtml(){
  const C = (WORLD.champs || []).slice().reverse(); if(!C.length) return '';
  const hl = l => { const h = hLic(l); return h ? `<a data-hunter="${esc(h.license)}">${esc(h.name)}</a>` : '—'; };
  return `<div style="margin-top:18px"><div class="section-h">The Hunter Championship</div><p class="muted" style="margin:0 0 8px">Every ${CH_EVERY} years, three days in the tower: an open first day, Swiss rounds, and a top cut fought best of three.</p>
    <div class="tablebox"><table class="hatable ch-t"><thead><tr><th>Year</th><th>Champion</th><th>Final</th><th class="num">Entered</th><th></th></tr></thead><tbody>${C.map(c => { const s = c.school && schOf(c.school), f = (c.m || []).slice(-1)[0];
      return `<tr><td>${ordinal(c.ed)}</td><td>${hl(c.champ)}${s ? `<br><small class="muted">${esc(capS(s.name))}</small>` : ''}</td><td>${f ? `${Math.max(...f.s)}–${Math.min(...f.s)} over ` : ''}${hl(c.runner)}</td><td class="num">${c.n}</td><td><button type="button" class="btn small" data-champ="${c.ed}">Open ›</button></td></tr>`; }).join('')}</tbody></table></div></div>`;
}
let CH_DAY = 3;
// who someone met, round by round: like the expanded row of a standings table
function chRoundsHtml(c, lic){
  const L = (c.hist || {})[lic] || []; if(!L.length) return '<p class="muted">No record of the rounds.</p>';
  const r1 = new Map((c.d1 || []).map(x => [x[0], `${x[1]}–${x[2]}`])), r2 = new Map((c.d2 || []).map(x => [x[0], `${x[1]}–${x[2]}`]));
  const nm = l => { const h = hLic(l); return h ? `<a data-hunter="${esc(h.license)}">${esc(h.name)}</a>${hStars(h) ? ` <span class="stars">${starStr(hStars(h))}</span>` : ''}` : '—'; };
  return `<div class="ch-rounds">${L.map(([d, r, o, w, sc]) => `<div class="${w ? 'w' : 'l'}"><small>${d === 3 ? esc(r) : `Day ${d} · R${r}`}</small><span>${o ? nm(o) : '<span class="muted">bye</span>'}</span><span class="muted">${o ? (d === 1 ? r1.get(o) : d === 2 ? r2.get(o) : '') || '' : ''}</span><b>${w ? 'W' : 'L'}${sc ? ' ' + sc : ''}</b></div>`).join('')}</div>`;
}
// the three days of one championship: tabs and their content (the World page and any older link use it)
function champBody(c){
  const hl = l => { const h = hLic(l); return h ? `<a data-hunter="${esc(h.license)}">${esc(h.name)}</a>${hStars(h) ? ` <span class="stars">${starStr(hStars(h))}</span>` : ''}` : '—'; };
  const rec = (w, l) => `${w}–${l}`;
  const d1 = c.d1 ? (() => { const L = c.d1.slice().sort((a, b) => b[1] - a[1]), go = L.filter(x => x[1] >= 2);
    return `<p class="muted">${c.d1.length} Hunters fought three bouts; two wins sent them on. ${c.stars.length} ★★★ Hunter${c.stars.length === 1 ? '' : 's'} waited for day 2.</p>
      <div class="hcard"><div><small>Signed up</small><b>${c.n}</b></div><div><small>3–0</small><b>${L.filter(x => x[1] === 3).length}</b></div><div><small>2–1</small><b>${L.filter(x => x[1] === 2).length}</b></div><div><small>Went home</small><b>${L.length - go.length}</b></div></div>
      <details class="ch-more"><summary>Everyone, by record</summary><div class="ch-list">${L.map(x => `<span class="${x[1] >= 2 ? '' : 'muted'}">${hl(x[0])} <b>${rec(x[1], x[2])}</b>${c.hist ? ` <button type="button" class="ch-op" data-chp1="${esc(x[0])}" aria-label="Rounds">›</button>` : ''}</span>`).join('')}</div></details>`; })() : '<p class="muted">The record of the first day has faded.</p>';
  const d2 = `<p class="muted">${c.nR} Swiss rounds: each round, Hunters with the same record meet. Ties are broken by the strength of the opponents faced. The top ${c.cut} go to day 3${c.cut === 12 ? ', and the first four wait in the quarter-finals' : ''}.</p>
    <div class="tablebox"><table class="hatable ch-t d2"><thead><tr><th class="num">#</th><th>Hunter</th><th class="num">Record</th><th class="num" title="Opponents' win rate on day 2">Opp.</th><th></th></tr></thead><tbody>${(c.d2 || []).map((x, i) => `<tr class="${i < c.cut ? 'ch-in' : ''}"><td class="num">${i + 1}</td><td>${hl(x[0])}${c.stars.includes(x[0]) ? ' <small class="muted">from day 2</small>' : ''}${c.cut === 12 && i < 4 ? ' <small class="ch-bye">bye</small>' : ''}</td><td class="num">${rec(x[1], x[2])}</td><td class="num">${x[3]}%</td><td>${c.hist ? `<button type="button" class="ch-op" data-chp="${esc(x[0])}" aria-label="Rounds">Rounds ›</button>` : ''}</td></tr><tr class="ch-ex" hidden><td colspan="5"></td></tr>`).join('')}</tbody></table></div>`;
  const rounds = ['Round of 12', 'Quarter-final', 'Semi-final', 'Final'].filter(r => (c.m || []).some(m => m.rd === r));
  const d3 = rounds.map(r => `<div class="section-h">${r === 'Final' ? 'The final' : r === 'Round of 12' ? r : r + 's'}</div>${c.m.filter(m => m.rd === r).map(m => `<div class="ch-m${r === 'Final' ? ' fin' : ''}"><div class="ch-mh"><span class="${m.w === m.a ? 'win' : ''}">${hl(m.a)}</span><b>${m.s[0]}–${m.s[1]}</b><span class="${m.w === m.b ? 'win' : ''}">${hl(m.b)}</span></div>
    ${m.g.map((g, i) => `<details class="ch-g"><summary>Game ${i + 1}: ${esc((hLic(g.w) || {}).name || '')}, by ${g.how}</summary>${(g.ex || []).length ? `<ul>${g.ex.map(t => `<li>${esc(t)}</li>`).join('')}</ul>` : '<p class="muted">No account kept.</p>'}</details>`).join('')}</div>`).join('')}`).join('');
  const tab = (d, t) => `<button type="button" data-chday="${d}" aria-pressed="${CH_DAY === d}">${t}</button>`;
  CH_CUR = c;
  return `<div class="seg ch-days" role="group" aria-label="Day">${tab(1, 'Day 1 · Opening')}${tab(2, 'Day 2 · Swiss')}${tab(3, 'Day 3 · Top cut')}</div>
    <div id="chD1"${CH_DAY === 1 ? '' : ' hidden'}>${d1}</div><div id="chD2"${CH_DAY === 2 ? '' : ' hidden'}>${d2}</div><div id="chD3"${CH_DAY === 3 ? '' : ' hidden'}>${d3}</div>`;
}
// its own page in the World, leafed through like the Herald
let CH_I = null;
function champPageHtml(){
  const C = WORLD.champs || []; if(!C.length) return '';
  if(CH_I == null || CH_I >= C.length || CH_I < 0) CH_I = C.length - 1;
  const c = C[CH_I], n = C.length, hl = l => { const h = hLic(l); return h ? `<a data-hunter="${esc(h.license)}">${esc(h.name)}</a>` : '—'; }, sc = c.school && schOf(c.school);
  return `<div class="herald ch-page"><div class="hd-mast"><button type="button" class="hd-nav" data-chi="${CH_I - 1}" ${CH_I > 0 ? '' : 'disabled'} aria-label="Earlier championship">‹</button><div><b>The Hunter Championship</b><small>Heaven's Arena · after the ${ordinal(c.ed)} exam${CH_I < n - 1 ? ' · <span class="hd-old">an earlier one</span>' : ''}</small></div><button type="button" class="hd-nav" data-chi="${CH_I + 1}" ${CH_I < n - 1 ? '' : 'disabled'} aria-label="Later championship">›</button></div>
    <p class="ch-sum">Champion: <b>${hl(c.champ)}</b>${sc ? ` <span class="muted">· ${esc(capS(sc.name))}</span>` : ''} · finalist: ${hl(c.runner)} · <span class="muted">${c.n} Hunters signed up, about ${c.frac}% of those who could</span></p>
    ${champBody(c)}</div>`;
}
// a modal stays for anything that still calls it
function openChamp(ed){ const i = (WORLD.champs || []).findIndex(x => x.ed === +ed); if(i < 0) return; CH_I = i; closeModal(); wdTab = 'champ'; if(typeof showTab === 'function') showTab('world'); renderWorld(); }
let CH_CUR = null;
document.addEventListener('click', e => {
  const o = e.target.closest && e.target.closest('[data-champ]'); if(o){ openChamp(o.dataset.champ); return; }
  const ci = e.target.closest && e.target.closest('[data-chi]'); if(ci && !ci.disabled){ CH_I = +ci.dataset.chi; renderWorld(); return; }
  // the whole row opens the rounds too (the button may be off-screen on a phone)
  const row = e.target.closest && !e.target.closest('a') && e.target.closest('.ch-t.d2 tbody tr:not(.ch-ex)');
  const p = (e.target.closest && e.target.closest('[data-chp]')) || (row && row.querySelector('[data-chp]'));
  if(p && CH_CUR){ const tr = p.closest('tr').nextElementSibling; if(tr){ if(tr.hidden){ tr.firstElementChild.innerHTML = chRoundsHtml(CH_CUR, p.dataset.chp); tr.hidden = false; p.textContent = 'Rounds ˅'; } else { tr.hidden = true; p.textContent = 'Rounds ›'; } } return; }
  const p1 = e.target.closest && e.target.closest('[data-chp1]');
  if(p1 && CH_CUR){ const sp = p1.closest('span'), nx = sp.nextElementSibling; if(nx && nx.classList.contains('ch-ex1')){ nx.remove(); p1.textContent = '›'; } else { const d = document.createElement('div'); d.className = 'ch-ex1'; d.innerHTML = chRoundsHtml(CH_CUR, p1.dataset.chp1); sp.after(d); p1.textContent = '˅'; } return; }
  const d = e.target.closest && e.target.closest('[data-chday]'); if(d){ CH_DAY = +d.dataset.chday; document.querySelectorAll('[data-chday]').forEach(b => b.setAttribute('aria-pressed', b === d)); [1, 2, 3].forEach(k => { const x = $('chD' + k); if(x) x.hidden = k !== CH_DAY; }); }
});
