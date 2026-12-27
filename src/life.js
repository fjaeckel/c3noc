/* The people part: you, the angels, drinks and food, visitors, day goals, stickers, shirts. State in S, no DOM in here. */
const SIZES = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL'], SKILLS = {cable:'Cables', ladder:'Ladders', config:'Config', carry:'Carrying'};
const TELL = () => typeof ST === 'undefined' ? {} : ST;
const CORE2 = {kaktus:{id:'kaktus', n:'Kaktus', skill:'cable', trait:'quiet', size:'L', core:1}, flausch:{id:'flausch', n:'Flausch', skill:'config', trait:'quiet', size:'M', core:1}};
let folkMap = null;
/* everybody who can work, by id; without the story file the plain nicknames do */
function folk() {
  if (folkMap) return folkMap; const sk = Object.keys(SKILLS), tr = ['fast', 'thorough', 'thirsty', 'hungry', 'night', 'early', 'chatty', 'clumsy', 'lucky', 'quiet', 'teacher', 'legend'];
  const l = (TELL().ANGELS || []).length ? TELL().ANGELS : C.ANGELS.map((n, i) => ({id:'a' + i, n, skill:sk[i % 4], trait:tr[i % 12], size:SIZES[i * 3 % 7], bio:'Came for the talks, stayed for the cables.'}));
  return folkMap = Object.fromEntries(l.map(a => [a.id, a]));
}
const who = id => CORE2[id] || folk()[id] || {id, n:String(id), skill:'carry', trait:'quiet', size:'M'};
const crewOf = id => S.crew[id] || {shifts:0, hours:0, lvl:0, hurt:0};
const flat = v => v == null ? [] : typeof v === 'string' ? [v] : Array.isArray(v) ? v.flatMap(flat) : typeof v === 'object' ? (v.t || v.text || v.line ? [v.t || v.text || v.line] : Object.values(v).flatMap(flat)) : [];
/* one line out of a story list; `stage` counts from 1 for lists that escalate */
const line = (key, stage) => { let v = TELL()[key]; if (stage && v) v = Array.isArray(v) ? (typeof v[0] === 'string' ? v.slice(Math.floor((stage - 1) * v.length / 3), Math.ceil(stage * v.length / 3)) : v[stage - 1]) : v[stage] || v['s' + stage] || v; const l = flat(v); return l.length ? l[(k => { const lo = Math.min(...l.map((_, i) => +S.rot[k + i] || 0)), j = pick1(l.map((_, i) => i).filter(i => (+S.rot[k + i] || 0) === lo)); S.rot[k + j] = lo + 1; return j; })('t' + key + (stage || ''))] : ''; };
const store = (k, v) => { if (canStore()) try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* no room: the game goes on */ } };
const recall = k => { if (canStore()) try { return JSON.parse(localStorage.getItem(k)); } catch (e) { /* not ours */ } return null; };
const dayIdx = () => clampN(Math.floor((S.t - 9) / 24), 0, 10);

/* ---------------- drinks and food ---------------- */
const sip = () => isNight() && S.beer > 0 ? 'beer' : S.mate > 0 ? 'mate' : null;
/* a crisis has six chapters, told by the story file; by hours without: the first at once, the last after a day */
const CRISIS = {mate:['DRY', 'mst'], food:['HUNGRY', 'fst']}, chapter = (k, n) => (TELL()[CRISIS[k][0]] || [])[n - 1] || {title:k === 'mate' ? 'We are out of mate' : 'There is no lunch', text:'Everybody looks at the empty box.', chat:[]};
const stageOf = (k, h) => { if (!(h > 0)) return 0; const L = (TELL()[CRISIS[k][0]] || []).map(x => x.h), a = L.length ? L : [0, 2, 5, 9, 14, 20]; return Math.max(1, a.filter(x => h >= x).length); };
const PACE = {mst:[1, .75, .62, .5, .42, .36, .3], fst:[1, .85, .75, .62, .5, .42, .35]};
const slump = () => Math.min(PACE.mst[S.dry.mst] || .3, PACE.fst[S.dry.fst] || .35);
function drinks(dt, busy) {
  const what = sip(), need = busy.reduce((a, j) => a + (who(j.who).trait === 'thirsty' ? 2 : 1), 0) * D.SIP;
  if (what) S[what] = Math.max(0, S[what] - need * dt); const h = S.t % 24; if (h > 11 && S.mate > 0) S.mate = Math.max(0, S.mate - (D.GUESTS[S.phase] + Math.max(0, S.mate - 60) * .05) * dt);
  S.stats.work += busy.length * dt; if (!what) { S.stats.thirsty += busy.length * dt; if (busy.length) S.stats.mateDry += dt; }
  const d = S.dry; d.mate = what ? 0 : d.mate + (busy.length || S.t - S.me.woke > 0 && !S.sleep ? dt : 0);
  if (S.owed > 0 && S.vou > 0) { const n = Math.min(S.owed, S.vou); S.vou -= n; S.owed -= n; if (!S.owed) lunch(); }
  d.food = S.owed > 0 ? d.food + dt : 0; if (S.owed > 0) S.stats.foodDry += dt;
  for (const [k, h, f] of [['mate', d.mate, 'mst'], ['food', d.food, 'fst']]) {
    const st = stageOf(k, h); if (st === d[f]) continue; const up = st > d[f]; d[f] = st;
    if (up) { S.stats.crises++; mood(-1 - st); const c = chapter(k, st);
      say(`${c.title}. ${k === 'mate' ? 'There is no mate.' : 'There is no food.'}`, 'bad', true); wake(st > 1, c.title + '.'); emit('crisis', {k, stage:st, title:c.title, text:c.text}); }
    else if (!st) say(vary(k === 'mate' ? 'mateback' : 'foodback'), 'good');
  }
  if ((d.mst || d.fst) && rnd() < dt * .7) { const c = chapter(d.mst ? 'mate' : 'food', d.mst || d.fst).chat || []; if (c.length) say(c[turn1('dry' + (d.mst ? 'm' : 'f') + (d.mst || d.fst), c.length)], 'chat', true); }
  if (isNight() && S.beer <= 0 && busy.length && !d.beer) { d.beer = 1; const c = (TELL().BEERDRY || [])[0]; if (c) say(c.text, 'chat'); } else if (S.beer > 5) d.beer = 0;
  if (Math.max(d.mst, d.fst) > 3) for (const a of [...S.angels]) if (rnd() < dt * .2) { const c = keep(a.id); c.hurt++; S.angels = S.angels.filter(x => x !== a); say(`${who(a.id).n} goes home early. ${(d.mst > 3 ? who(a.id).dry : who(a.id).hungry) || ''}`, 'bad'); }
}
const lunchCost = now => D.LUNCH[clampN(Math.floor((S.t - 13) / 24) + (now ? 0 : 1), 0, 11)];   // the next lunch, or the one on the table
function lunch() { const m = S.me; m.energy = clampN(m.energy + 14, 0, 100); m.ate = S.t; m.meals++; }
const keep = id => S.crew[id] = S.crew[id] || {shifts:0, hours:0, lvl:0, hurt:0};

/* During the event somebody has to sit at the helpdesk and answer phone 1212, whatever else is burning. */
function desks(dt) {
  const h = S.t % 24, on = n => (h - dt) % 24 < n && h >= n; for (const [n, l] of [[10, 'Helpdesk, early shift'], [12, 'Phone 1212, day shift'], [18, 'Helpdesk, late shift'], [20, 'Phone 1212, night shift']]) if (on(n) && S.t < D.CLOSE - 4) job('desk', l, 6);
  mood(-.35 * dt * S.jobs.filter(j => j.kind === 'desk' && !j.run).length);
}

/* ---------------- who works on what ---------------- */
const SKILLOF = {fritz:'cable', evpn:'config', link:'cable', trace:'cable', clean:'cable', patch:'cable', path:'cable', ap:'ladder', harden:'config', tag:'config', svc:'config', bgp:'config', place:'carry', swap:'carry', core:'carry', pull:'carry', strip:'carry', chore:'carry', desk:'config'};
const INCSKILL = {splice:'cable', stack:'cable', look:'ladder', walk:'ladder', yolo:'carry', fuse:'carry', swap:'carry', fetch:'carry', talk:'carry'};
const skillOf = j => j.kind === 'inc' ? INCSKILL[j.k] || 'config' : j.kind === 'chore' && j.deploy ? 'config' : SKILLOF[j.kind] || 'carry';
const workers = () => { const c = coreAwake(); return [...(c > 0 ? ['flausch'] : []), ...(c > 1 ? ['kaktus'] : []), ...S.angels.map(a => a.id)]; };
function pace(id, j) {
  const w = who(id), h = S.t % 24, t = w.trait; let p = (w.skill === skillOf(j) ? 1.5 : 1) * (1 + .07 * Math.min(5, crewOf(id).lvl));
  p *= t === 'fast' ? 1.3 : t === 'thorough' ? .8 : t === 'night' ? (h >= 20 || h < 6 ? 1.5 : h < 13 ? .7 : 1) : t === 'early' ? (h >= 5 && h < 13 ? 1.4 : h >= 20 ? .7 : 1) : t === 'legend' ? (S.mate > 0 ? 2 : .5) : 1;
  if (j.kind !== 'desk') p *= 1 + .06 * Q.phones();   // an angel who can be called does not have to be found first
  p *= Q.helped(skillOf(j));
  return p * (1 - .06 * S.angels.filter(a => a.id !== id && who(a.id).trait === 'chatty').length);
}
function schedule() {
  const free = new Set(workers());
  for (const j of S.jobs) { if (j.who && (!free.has(j.who) || !ready(j))) j.who = null; if (j.who) free.delete(j.who); }
  for (const j of S.jobs) { if (j.who || !ready(j)) continue;
    if (!free.size) { if (j.kind !== 'inc') continue; const v = [...S.jobs].reverse().find(x => x.who && x.kind !== 'inc'); if (!v) continue; free.add(v.who); v.who = null; }   // trouble goes first
    let b = null, bv = -1; for (const w of free) { const v = pace(w, j); if (v > bv) { bv = v; b = w; } } j.who = b; free.delete(b); }
  for (const j of S.jobs) j.run = !!j.who;
}
/* clumsy hands, thirst and hunger make people do things twice */
function slip(j) {
  if (j.mine || j.again || j.kind === 'inc' || who(j.who).trait === 'thorough') return false; const p = (who(j.who).trait === 'clumsy' ? .14 : 0) + .03 * Math.max(S.dry.mst, S.dry.fst); if (rnd() > p) return false;
  j.again = 1; j.left = j.dur * .4; say(`${who(j.who).n} has to do it again: ${j.label}. Nobody saw it, except everybody.`, 'info'); return true;
}
/* their own line the first time, if it fits the hour; after that something from the pool of their trait */
function angelSays(id, k) {
  const w = who(id), h = S.t % 24, n = k === 'hi' ? crewOf(id).shifts || 0 : (crewOf(id).shifts || 1) - 1, hi = k === 'hi';
  const fits = w.trait === 'night' ? id === 'dropbear' && hi ? h > 6 && h < 20 : hi ? h >= 17 || h < 6 : h >= 4 && h < 11 : w.trait === 'early' ? hi ? h >= 4 && h < 10 : h >= 13 && h < 20 : true;
  const pool = (hi ? C.HI : C.BYE)[w.trait]; return pool && (n || !fits) || !w[k] ? pool ? pool[turn1(k + w.trait, pool.length)] : 'Moin.' : w[k];
}
function shiftEnds() {
  const gone = S.angels.filter(a => a.until <= S.t); if (!gone.length) return false; S.angels = S.angels.filter(a => a.until > S.t);
  const teach = gone.concat(S.angels).some(a => who(a.id).trait === 'teacher');
  for (const a of gone) { const w = who(a.id), c = keep(a.id), had = c.shifts; c.shifts++; c.hours += 8; c.lvl += teach && w.trait !== 'teacher' ? 2 : 1; if (S.dry.mst > 2 || S.dry.fst > 2) c.hurt++;
    say(`${w.n} goes home. ${angelSays(a.id, 'bye')}`, 'info', true); if (had === 1) say(`${w.n} has worked two shifts and earned an angel shirt.`, 'good');
    if (w.trait === 'lucky' && rnd() < .5) { const f = pick1([['o10', 1, 'a pair of 10G optics'], ['ap', 1, 'an access point'], ['inj', 2, 'two PoE injectors'], ['drum', 1, 'a fiber drum'], ['mate', 12, 'twelve bottles of mate'], ['vou', 1, 'a food voucher']]); if (f[0] in S) S[f[0]] += f[1]; else S.adj[f[0]] = (S.adj[f[0]] || 0) + f[1]; say(`${w.n} found ${f[2]} on the way out. Nobody asks where.`, 'good'); } }
  return true;
}
/* Heaven's list: a few names at a time, and those who were here before and were treated well like to come back */
function newOffer() {
  const n = clampN(pool() - S.angels.length, 0, S.phase === 'tear' ? 8 : 6), here = new Set(S.angels.map(a => a.id)), all = Object.keys(folk()).filter(id => !here.has(id) && crewOf(id).hurt < 2 && !(S.off[id] > S.t));
  const back = shuf(all.filter(id => crewOf(id).shifts)), fresh = shuf(all.filter(id => !crewOf(id).shifts)), ids = back.slice(0, Math.ceil(n / 2)); while (ids.length < n && fresh.length) ids.push(fresh.pop()); while (ids.length < n && back.length > ids.length) { const b = back.find(x => !ids.includes(x)); if (!b) break; ids.push(b); }
  S.offer = {t:S.t, ids:shuf(ids)};
}
const fee = id => who(id).trait === 'hungry' ? 2 : 1;
function join(id) { S.angels.push({id, name:who(id).n, until:S.t + 8}); S.offer.ids = S.offer.ids.filter(x => x !== id); S.off[id] = S.t + 20; }
function addAngels(n) { const f = shuf(Object.keys(folk()).filter(id => !S.angels.some(a => a.id === id))); for (const id of f.slice(0, n)) join(id); }

/* ---------------- you ---------------- */
const awake = () => S.sleep ? 0 : S.t - S.me.woke;
const shaky = () => clampN(Math.max(0, S.me.jit - .25) * 1.2 + (awake() > 24 ? .25 : 0) + (S.me.energy < 15 ? .15 : 0), 0, 1);
const COST = {rack:9, tangle:8, splice:8, crimp:7, clean:6, diff:8, channels:8, pipes:8, hotline:6, loophunt:7, memo:7, border:7, wind:7, squirrel:7, serial:7, stack:7};
/* more than one game fits most jobs; which one it is hangs on the job's number, so it stays the same while the job waits */
const KINDMINI = {fritz:['hotline'], evpn:['diff'], trace:['tangle', 'tangle', 'memo'], patch:['crimp', 'memo', 'tangle', 'clean'], clean:['clean'], harden:['diff', 'border', 'loophunt'], tag:['pipes', 'memo', 'diff'], ap:['channels', 'crimp'], place:['rack', 'serial', 'crimp'], swap:['rack', 'serial'], core:['rack', 'serial'], pull:['wind', 'rack', 'stack'], strip:['wind', 'stack', 'rack'], svc:['pipes', 'diff', 'serial'], bgp:['border', 'hotline', 'diff'], path:['pipes', 'border'], chore:['crimp', 'stack', 'hotline', 'wind', 'tangle']};
const INCMINI = {call:'hotline', scrub:'border', fetch:'hotline', walk:'loophunt', look:'tangle', talk:'hotline', yolo:'stack', fuse:'loophunt', splice:'splice', nut:'squirrel', chili:'squirrel', swap:'rack', stack:'rack', boot:'serial', more:'serial', local:'border', bit:'border', count:'diff', back:'diff', debug:'diff', join:'diff',
  flip:'serial', label:'memo', carry:'stack', gps:'channels', cpu:'rack', chat:'hotline', read:'hotline', mirror:'clean', rack:'tangle', button:'hotline', story:'hotline', keep:'border', cap:'border', run:'serial', remote:'serial', pool:'border', deed:'memo', four:'serial', stay:'serial', restore:'memo', first:'memo'};
/* on the first day you are fresh: hands-on work costs less */
const costOf = m => Math.round((COST[m] || 8) * (dayIdx() ? 1 : .6));
const hasMini = m => typeof MINI === 'undefined' || !MINI || MINI[m];
function miniOf(j) {
  const n = +String(j.id).replace(/\D/g, '') || 0;
  const l = j.kind === 'inc' ? [j.mini || INCMINI[j.k] || 'diff'] : j.kind === 'link' ? j.via === 'local' ? ['crimp', 'tangle'] : ['splice', 'tangle', 'clean'] : j.kind === 'chore' && j.deploy ? ['serial', 'diff', 'pipes', 'loophunt'] : KINDMINI[j.kind], m = l && l[n % l.length];
  return m && hasMini(m) ? m : m && ['diff', 'crimp', 'tangle'].find(hasMini);
}
const lvlOf = m => clampN(1 + Math.floor(dayIdx() / 3.4) + (((S.stats.minis || {})[m] || 0) > 4 ? 1 : 0), 1, 5);
/* a hands-on job is about to start: the interface plays it and reports back with ACT.miniDone */
function playNow(mini, o) { settle(); S.pend = {mini, lvl:lvlOf(mini), shaky:shaky(), seed:Math.floor(rnd() * 1e9), ctx:{}, title:'', ...o}; const p = S.pend; if (p.kind === 'job' && ((S.stats.minis || {})[mini] || 0) >= 5) p.auto = 1; emit('mini', p); return ok({mini, lvl:p.lvl, shaky:p.shaky, ctx:p.ctx}); }
/* a mini-game that never came to an end (a reload, a second one on top): the energy and the daily chance come back, a lost bet stays lost */
function settle() { const p = S.pend; S.pend = null; if (!p || typeof p !== 'object') return; const back = n => { S.me.energy = clampN(S.me.energy + n, 0, 100); };
  if (p.kind === 'run') { S.daily.run = 0; back(10); } else if (p.kind === 'dish') { S.daily.dish = 0; back(8); } else if (p.kind === 'job') back(costOf(p.mini)); else if (p.kind === 'fx') applyFx(p.lose, D.SPOTS[p.spot] ? p.spot : null, 1); }
function jobCtx(j) { if (['pull', 'strip'].includes(j.kind) && S.phase === 'tear') return {a:'the hall', b:'the truck', text:'truck'}; const l = j.kind === 'trace' ? S.pairs.find(p => p.id === j.arg) : null; return {...(j.kind === 'fritz' ? {script:'fritten'} : {}), a:j.spot ? spotN(j.spot) : l ? hallN(l.hall) : j.label, b:j.b ? spotN(j.b) : l ? D.CORES[l.label].n : 'the core', text:j.label}; }
function endMini(p, r) {
  const st = S.stats, stars = r.ok ? clampN(Math.round(+r.stars || 1), 1, 3) : 0; if (r.ok) { st.minis[p.mini] = (st.minis[p.mini] || 0) + 1; if (stars === 3) { st.perfect++; if (st.perfect >= 5) stick('perfect'); } }
  if (p.kind === 'job') {
    const j = S.jobs.find(j => j.id === p.job); if (!j) return ok(); if (!r.ok) { say(vary('oops'), 'info'); return ok(); }
    st.handy++; j.mine = 1; S.last = S.t; S.jobs = S.jobs.filter(x => x !== j); FIN[j.kind](j); if (stars === 3) { mood(.7); S.me.energy = clampN(S.me.energy + 3, 0, 100); } return ok();
  }
  if (p.kind === 'run') { const n = Number.isFinite(r.n) ? clampN(Math.round(r.n) * 4, 4, 48) : r.ok ? 12 + stars * 9 : 4; S.mate += n; st.runs++; stick('mate-run'); say(r.ok ? vary('run', n) : vary('runbad', n), r.ok ? 'good' : 'bad'); return ok({n}); }
  if (p.kind === 'dish') { const n = r.ok ? stars + 1 : 1; S.vou += n; st.dishes++; stick('dish'); say(vary('kitchen', `${n} ${n > 1 ? 'vouchers' : 'voucher'}`), 'good'); return ok({n}); }
  if (p.kind === 'inc') { const i = S.inc.find(i => i.id === p.inc); if (!i || i.state !== 'open') return ok(); if (r.ok) endGen(i, p.k); else { mood(-1); i.tried = 1; say('That did not help. It may even have watched you try.', 'bad'); } return ok(); }
  if (p.kind === 'fx') applyFx(r.ok ? p.win : p.lose, p.spot, 1); return ok();
}
const self = k => { const l = flat((TELL().SELF || {})[k]); return l.length ? l[turn1('self' + k, l.length)] : ''; };
const ME = {
  mate() { if (S.mate < 1) return no('There is no mate. That is the whole problem.'); if (S.me.jit > .92) return no('You can already hear colours. Wait a little.'); S.mate--; S.me.energy = clampN(S.me.energy + 12, 0, 100); S.me.jit = clampN(S.me.jit + .24, 0, 1); S.stats.sips++; return ok({out:self('mate')}); },
  beer() { if (!isNight()) return no('It is not even dark outside.'); if (S.beer < 1) return no('No beer left.'); S.beer--; S.me.jit = clampN(S.me.jit - .3, 0, 1); S.me.energy = clampN(S.me.energy + 2, 0, 100); return ok({out:self('beer')}); },
  eat() { if (S.vou < 1) return no('No vouchers. The kitchen smells wonderful from here.'); if (S.t - S.me.ate < 4) return no('You just ate. Leave some for the angels.'); S.vou--; S.me.ate = S.t; S.me.meals++; S.me.energy = clampN(S.me.energy + 24, 0, 100); return ok({out:self('eat')}); },
  shower() { if (S.me.shw === dayIdx() + 1) return no('One shower a day. You are not a dolphin.'); S.me.shw = dayIdx() + 1; S.me.jit = 0; S.me.energy = clampN(S.me.energy + 10, 0, 100); S.stats.showers++; mood(.6); return ok({out:self('shower') || 'You had a shower. The NOC is visibly grateful.'}); },
  sleep() { if (S.sleep) return no('You are asleep. Even in here.'); if (awake() < 7) return no('You just got up. The floor is not that comfortable.'); if (S.phase === 'tear') return no('Tonight nobody sleeps. The truck does not wait.'); bed(6); return ok(); },
};
function bed(h) { S.sleep = S.t + h; S.nap = S.t; S.speed = S.speed || 1; S.skip = 0; say(line('SLEEP') || 'You lie down on two cable crates. They are surprisingly fine.', 'info'); }
function getUp(call) { const h = S.t - S.nap; S.sleep = 0; S.me.slept += h; S.stats.slept += h; if (h > 2) S.me.woke = S.t; if (call) say(`Your phone rings: ${call} Good morning.`, 'bad'); emit('awake', {call}); }
function halt() { S.skip = 0; }
/* something happened that a sleeping or skipping player wants to know about */
function wake(sev, txt) { halt(); if (S.sleep && sev && S.t - S.nap > 1) getUp(txt); }
function you(dt) {
  const m = S.me; m.jit = Math.max(0, m.jit - .11 * dt);
  if (S.sleep) { m.energy = clampN(m.energy + 14 * dt, 0, 100); if (S.t >= S.sleep) getUp(''); return; }
  m.energy = clampN(m.energy - dt * (awake() > 24 ? 2.6 : 1.7), 0, 100);
  if (m.energy <= 0) stick('no-energy'); if (awake() > 24 && rnd() < dt * .35) say(line('TIRED') || 'You have been awake for a day. The switch at the wall just winked at you.', 'chat', true);
  if (awake() > 42) { S.stats.allnight = 1; stick('all-nighter'); say('You fall asleep while standing. Somebody puts a hoodie on you and a cone next to you.', 'bad'); bed(5); emit('crisis', {k:'sleep', stage:1, text:'You fell asleep while standing. Somebody put a hoodie on you and a cone next to you.'}); }
}

/* ---------------- the squirrel, and stickers that say CYBER ---------------- */
const nickOf = id => typeof CROWD === 'undefined' ? 'The switch' : CROWD.of(id).n;
function byteDone(i, k) {
  const l = linkById(i.link); if (k === 'chili' && l) l.armor = 1; if (k !== 'nut') return; const n = S.stats.nuts = (S.stats.nuts || 0) + 1;
  if (n < 3) { say(n < 2 ? 'Byte takes the snack, looks at you, and leaves the fiber alone. For today.' : 'Byte eats out of your hand now. It has also eaten a little of your lanyard.', 'good'); return; }
  S.flags.byte = 1; mood(4); stick('byte'); say('Byte has signed up at Heaven. It wears a lanyard and pulls fiber drums through the ceiling in one hour instead of three.', 'good');
}
function loose(dt) {
  const c = S.cy; if (S.t < c.next || S.phase === 'over') return false; c.next = S.t + between(1, 2.4); if (c.loose.length > 7) return false;
  const h = pick1(Object.values(D.SPOTS)), y = rnd() < .3; c.loose.push({id:S.seq = S.seq + 1, x:y ? between(330, 650) : h.at[0] + between(-16, 16), y:y ? between(341, 372) : h.at[1] + between(9, 17) * (rnd() < .5 ? -1 : 1), r:Math.round(between(-24, 24))}); return true;
}

/* ---------------- days ---------------- */
const TODAY = {
  fritz:[() => S.fb ? 1 : 0, () => 'Get the build-up online with the Fritten!Box'],  cores:[() => Object.keys(S.cores).length, n => `Have ${n} core routers running`], paths:[() => Object.values(S.paths).filter(p => p === 1).length, n => `Light ${n} backbone paths`], ups:[() => Object.values(S.ups).filter(u => u.up).length, n => `Bring up ${n} upstreams`],
  svc:[() => Object.keys(S.svc).length, n => `Run ${n} different services`], on:[() => Object.keys(S.sw).filter(Q.online).length, n => `Get ${n} spots online`], ap:[() => Object.values(S.sw).reduce((a, w) => a + w.ap, 0), n => `Have ${n} access points on the walls`],
  hard:[() => Object.values(S.sw).filter(w => w.hard).length, n => `Harden ${n} switches`], shifts:['shifts', n => `Book ${n} ${n > 1 ? 'angels' : 'angel'} from Heaven`], traced:['traced', n => `Trace ${n} fiber pairs today`], solved:['solved', n => `Solve ${n} tickets today`], fixed:['fixed', n => `Fix ${n} incidents today`],
  handy:['handy', n => `Do ${n} jobs with your own hands today`], packed:['packed', n => `Get ${n} pieces of gear packed`], given:['given', n => `Hand out ${n} angel shirts`], net:[() => S.goals.nn ? Math.round(S.goals.net / S.goals.nn * 100) : 0, n => `End the day with ${n} % network quality`], calm:[() => 0, () => 'Get through the day without a mate or food crisis'],
};
const goalNow = g => { const f = TODAY[g.k][0]; return typeof f === 'string' ? S.stats[f] - (S.goals.base[f] || 0) : f(); };
const goalText = g => TODAY[g.k][1](g.n);
function setGoals(d) { S.goals = {day:d, base:{...S.stats, minis:0}, net:0, nn:0, list:(D.GOALS[d] || []).map(g => ({...g, done:0}))}; }
function goals(dt) {
  const G2 = S.goals; if (S.phase === 'event') { G2.net += R.sat * dt; G2.nn += dt; }
  for (const g of G2.list) if (!g.done && !['net', 'calm'].includes(g.k) && goalNow(g) >= g.n) prize(g);
}
/* these two are judged at the end of the day */
function judge() { for (const g of S.goals.list) if (!g.done && (g.k === 'net' ? goalNow(g) >= g.n : g.k === 'calm' && S.stats.crises === (S.goals.base.crises || 0))) prize(g); }
function prize(g) { g.done = 1; S.stats.goals++; const r = g.r || {}; for (const k of ['vou', 'mate', 'beer']) if (r[k]) S[k] += r[k]; mood(1); say(`Day goal: ${goalText(g)}. ${prizeText(r)}`, 'good', true); emit('goal', {text:goalText(g), prize:prizeText(r)}); }
const prizeText = r => [r.vou && `+${r.vou} ${r.vou > 1 ? 'vouchers' : 'voucher'}`, r.mate && `+${r.mate} mate`, r.beer && `+${r.beer} beer`].filter(Boolean).join(', ');
function headlines(y) {
  const P = (TELL().PAPER || []).map((p, i) => typeof p === 'string' ? {h:p, i} : {...p, h:p.h || p.t || p.text || p.title || '', i}), out = [], ok1 = p => { const f = p.if; if (p.d && !p.d.includes(dayIdx())) return false; if (!f) return !p.ph || p.ph === S.phase; try { return !!f(S, Q, y); } catch (e) { return false; } };
  const fresh = P.filter(p => p.h && !S.papers.includes(p.i) && ok1(p)), a = shuf(fresh.filter(p => p.if)), b = shuf(fresh.filter(p => !p.if));
  for (const p of a.slice(0, 2).concat(b, a.slice(2))) if (out.length < 3) { out.push(p); S.papers.push(p.i); } return out.map(p => p.s ? {h:p.h, p:p.s} : {h:p.h});
}
let morningOf;   // whose morning is stored: reading 60 kB back for every menu would be silly
const hasRedo = () => { if (morningOf === undefined) morningOf = (recall('c3noc-day') || {}).seed ?? null; return morningOf === S.seed; };
function newDay(d) {
  judge(); thanks(); const m = S.me, six = m.slept >= 5.5 && m.meals >= 2 && m.shw === d; if (six) { S.vou += 1; mood(2); S.stats.six++; say('6-2-1 kept yesterday: ' + vary('six'), 'good', true); stick('621'); }
  const y = {}, b = S.goals.base; for (const k of ['solved', 'missed', 'fixed', 'handy', 'loops', 'shifts', 'tb']) y[k] = Math.round((S.stats[k] || 0) - (b[k] || 0)); y.net = S.goals.nn ? Math.round(S.goals.net / S.goals.nn * 100) : null; y.goals = S.goals.list.filter(g => g.done).length; y.six = six;
  /* what is over keeps its title only, so the save stays small */
  for (const i of S.inc) if (i.state !== 'open' && S.t - (i.end || 0) > 3) { i.acts = []; i.aff = []; for (const k of ['puzzle', '_bad', 'text', 'x']) delete i[k]; } for (const t of S.tickets) if (!['open', 'work'].includes(t.state)) { delete t.text; delete t.opts; }
  S.day = d; const v = S.phase === 'event' ? D.MORNING.party : D.MORNING.vou, mt = D.MORNING.mate, be = D.MORNING.beer; S.vou += v; S.mate += mt; S.beer += be; if (S.daily.loan) { const n = Math.min(S.vou, S.daily.loan); S.vou -= n; S.daily.loan = 0; say(`Petra collects ${n} vouchers before you are fully awake.`, 'info'); } m.slept = 0; m.meals = 0;
  const halls = S.phase === 'build' ? Object.keys(D.HALLS).filter(k => D.HALLS[k].opens && D.HALLS[k].opens === Math.floor(S.t / 24)).map(hallN) : [];
  setGoals(d); S.morning = {day:d, y, got:{vou:v, mate:mt, beer:be}, halls, heads:headlines(y), text:morningText(d)}; say('Good morning. ' + vary('morning', v), 'good', true);
  if (S.sleep) getUp(''); wake(0); calc(); store('c3noc-day', S); morningOf = S.seed; emit('morning', S.morning);
}
function morningText(d) { const M = TELL().MORNING, x = M && (M[d] || (Array.isArray(M) && M.find(m => m && m.day === d))); return !x ? null : typeof x === 'string' ? {t:x} : Array.isArray(x) ? {t:x.join('\n')} : {h:x.h || x.title || x.n || '', t:flat(x.t || x.text || x.p || x.lines).join('\n'), who:x.who}; }

const CYB = ['CYBER.', 'A CYBER sticker. It was not there a minute ago.', 'CYBER! Somebody has a plan, and the plan is yellow.', 'One more CYBER. The glue is still wet.', 'CYBER. It makes everything 40 % more CYBER.', 'You take it off the wall. Behind it is another one. You leave that one.', 'A CYBER sticker on a pigeon. The pigeon has let go of it.', 'CYBER. Security has been informed and wants one too.'];
/* ---------------- visitors ---------------- */
const beatOf = id => (TELL().BEATS || []).find(b => b.id === id);
const flagsOk = b => (b.need || []).every(f => f[0] === '!' ? !S.flags[f.slice(1)] : S.flags[f]);
function visitors() {
  if (S.visit) { const b = beatOf(S.visit.id); if (!b || S.t > S.visit.until) { if (b && S.t > b.to) S.seen[b.id] = -1; S.visit = null; S.nextVisit = S.t + 1; return true; } return false; }
  if (S.t < S.nextVisit && S.t - Math.max(S.last, S.me.woke) < .95 || S.sleep || S.phase === 'over') return false;
  const L = (TELL().BEATS || []).filter(b => !(b.id in S.seen) && b.from <= S.t && b.to >= S.t && flagsOk(b)); if (!L.length) { S.nextVisit = S.t + .5; return false; }
  const v = b => (b.p || 1) * 6 - Math.min(40, b.to - S.t) * .5 + rnd() * 6; let b = null, bv = -1e9; for (const x of L) { const n = v(x); if (n > bv) { bv = n; b = x; } }
  S.visit = {id:b.id, t:S.t, until:Math.min(S.t + 6, Math.max(b.to, S.t + 2))}; S.last = S.t; halt(); emit('visit', b); return true;
}
const afford = x => { if (!x) return null; for (const k in x.stock || {}) if (x.stock[k] < 0 && Q.left(k) < -x.stock[k]) return 'We have none left to give.'; for (const k of ['vou', 'mate', 'beer']) if ((x[k] || 0) < 0 && S[k] < -x[k]) return `We do not have that ${k === 'vou' ? 'many vouchers' : 'much ' + k} left.`; return null; };

/* ---------------- incidents from the big book ---------------- */
const INCT = k => C.INC[k] || (C.INC2 || {})[k];
function openGen(type) {
  const c = INCT(type), on = Object.keys(S.sw).filter(Q.online), i = {id:nid('i'), type, gen:1, start:S.t, state:'open', known:!!R.live.mon, aff:[], hit:clampN(c.hit ?? 1, 0, 1)}, x = {who:pick1(C.HOGS)};
  if (c.at === 'spot' || c.at === 'hall' || c.hits === 'spot') { const f = on.filter(o => !S.inc.some(k => k.state === 'open' && k.spot === o)); if (!f.length) return; const id = pick1(f); i.hall = D.SPOTS[id].hall; if (c.at !== 'hall') i.spot = id; x.spot = spotN(id); x.hall = hallN(i.hall); i._s = id; }
  if (i.hit < 1) i.aff = c.hits === 'all' ? on : c.hits === 'hall' && i.hall ? on.filter(o => D.SPOTS[o].hall === i.hall) : c.hits === 'spot' ? [i._s] : []; delete i._s;
  if (c.real) i.real = c.real; i.title = c.title; try { i.text = typeof c.text === 'function' ? c.text(x) : c.text; } catch (e) { i.text = c.title; } i.x = x;
  i.acts = (c.acts || []).map(a => ({k:a.k, label:a.label, sub:a.sub})); i.until = S.t + (c.life || 7); S.inc.push(i); if (i.known) announce(i);
}
function endGen(i, k) { const a = (INCT(i.type).acts || []).find(a => a.k === k); if (a) { applyFx(a.fx || {}, i.spot, 1, i.title); i.done = a.out || ''; if (a.out) say(a.out, 'good', true); } fixInc(i, !!(a && a.out)); }

/* ---------------- stickers and shirts ---------------- */
function stick(id) { if (S.stk[id]) return; const s = (TELL().STICKERS || []).find(s => s.id === id); S.stk[id] = +S.t.toFixed(1); const all = recall('c3noc-stickers'); store('c3noc-stickers', {...(all && typeof all === 'object' ? all : {}), [id]:1}); if (s) { say(`New sticker for your laptop: ${s.n}.`, 'good', true); emit('sticker', s); } }
function stickers() { for (const s of TELL().STICKERS || []) if (s.if && !S.stk[s.id]) { let y = false; try { y = !!s.if(S, Q); } catch (e) { y = false; } if (y) stick(s.id); } }
const earned = id => crewOf(id).shifts >= 2;
function shirtsCome() {
  const q2 = Object.keys(S.crew).filter(earned).sort((a, b) => S.crew[b].hours - S.crew[a].hours), queue = [...q2, 'kaktus', 'flausch'], box = Object.fromEntries(SIZES.map(s => [s, 0])), clampS = i => SIZES[clampN(i, 0, 6)];
  for (const id of queue) { const n = Math.max(0, SIZES.indexOf(who(id).size)); box[rnd() < .72 ? clampS(n) : clampS(n + pick1([-2, -1, 1, 2]))]++; } box[pick1(['XS', 'S', '3XL', '2XL'])]++;
  S.shirts = {queue, box, given:{}, mine:null, base:queue.length}; say('The angel shirts are here. They smell of fresh print and seven days of waiting.', 'good', true); halt(); emit('shirts', S.shirts);
}
const shirtLine = k => { const l = flat((TELL().SHIRT || {})[k]); return l.length ? pick1(l) : ''; };
function wear(id, size) {
  const h = S.shirts, w = who(id), d = SIZES.indexOf(size) - Math.max(0, SIZES.indexOf(w.size)); h.box[size]--; h.queue = h.queue.filter(x => x !== id); h.given[id] = size; S.stats.given++; mood(Math.abs(d) ? Math.abs(d) > 1 ? 0 : .3 : .8);
  const t = Math.abs(d) < 1 ? w.shirt || shirtLine('exact') || 'It fits. They do not say anything for a moment.' : shirtLine(d < 0 ? 'small' : 'big') || (d < 0 ? `${size}, for someone who wears ${w.size}. It is a very honest shirt now.` : `${size}, for someone who wears ${w.size}. It is a shirt, a dress and a small tent.`);
  return {ok:true, out:t, fit:Math.abs(d)};
}
function myShirt() { const h = S.shirts; if (!h || h.mine) return; const l = SIZES.filter(s => h.box[s] > 0); h.mine = l.length ? pick1(l) : 'M'; h.title = shirtLine('titles') || 'NOC ANGEL'; h.note = shirtLine('self'); if (l.length) h.box[h.mine]--; stick('shirt'); }
function wardrobe(sc) { const w = recall('c3noc-shirts'), l = Array.isArray(w) ? w.filter(x => x && typeof x === 'object').slice(-11) : []; l.push({size:(S.shirts || {}).mine || 'M', title:(S.shirts || {}).title || '', score:sc.total, grade:sc.grade, peak:Math.round(S.stats.peak), seed:S.seed, handy:S.stats.handy, given:S.stats.given}); store('c3noc-shirts', l); }

/* ---------------- actions ---------------- */
Object.assign(ACT, {
  me(k) { const e = live(); if (e) return e; if (!Object.hasOwn(ME, k)) return no('You cannot do that.'); const r = ME[k](); if (r.err) return r; after(); return r; },
  handy(id) { const j = S.jobs.find(j => j.id === id), e = live() || need1(j, 'That job is done already.') || need1(!S.sleep, 'You are asleep.') || need1(ready(j), 'Something else has to be finished first.'); if (e) return e; const m = miniOf(j), c = costOf(m); if (!m) return no('That one has to be done by somebody else.'); if (S.me.energy < c) return no('You are too tired. Eat, drink a mate or lie down.');
    S.me.energy -= c; return playNow(m, {kind:'job', job:id, ctx:jobCtx(j), title:j.label}); },
  run() { const e = live() || need1(S.daily.run !== dayIdx() + 1, 'One mate run a day. The bar still talks about the last one.') || need1(S.me.energy >= 10, 'You are too tired to steer a cargo bike.'); if (e) return e; S.daily.run = dayIdx() + 1; S.me.energy -= 10; return playNow('materun', {kind:'run', title:'Mate run', ctx:{a:'the NOC', b:'the bar', text:'Mate run'}}); },
  /* the way out when today's run is used up: once a day, and it is remembered */
  beg(k) { const e = live() || need1(k === 'mate' || k === 'food', 'Ask for what?') || need1(S.daily.beg !== dayIdx() + 1, 'You asked once today. There is a word for asking twice.'); if (e) return e; S.daily.beg = dayIdx() + 1;
    if (k === 'mate') { S.mate += 16; mood(-3); say('The bar “zeroday” lends you 16 bottles and writes it on the wall, where everybody can read it.', 'info'); } else { S.vou += 5; S.daily.loan = 6; say('Petra lends you five vouchers. Tomorrow morning Petra wants six. They smile the whole time.', 'info'); }
    after(); return ok(); },
  dish() { const e = live() || need1(S.daily.dish !== dayIdx() + 1, 'The kitchen says you did enough for today, and that you missed a spot.') || need1(S.me.energy >= 8, 'You are too tired. You would dry your hands on the soup.'); if (e) return e; S.daily.dish = dayIdx() + 1; S.me.energy -= 8; return playNow('dishes', {kind:'dish', title:'Dishes in the angel kitchen', ctx:{a:'the NOC', b:'the angel kitchen', text:'Dishes'}}); },
  miniDone(r = {}) { const p = S.pend; if (!p) return no('Nothing to finish.'); S.pend = null; const x = endMini(p, r && typeof r === 'object' ? r : {}); after(); return x || ok(); },
  handyDone(id, r) { return ACT.miniDone(r); },
  up() { if (S.sleep) getUp(''); S.skip = 0; return after(); },
  skip() { const e = live() || need1(!S.sleep, 'You are asleep already. Time flies.'); if (e) return e; S.skip = S.skip ? 0 : S.t + 6; if (S.skip) S.speed = S.speed || 1; emit('change'); return ok(); },
  beat(id, n) { const b = beatOf(id), e = live() || need1(b && S.visit && S.visit.id === id, 'They have left already.'); if (e) return e; const o = b.opts[+n]; if (!o) return no('Pick one of the answers.'); const a = afford(o.fx); if (a) return no(a);
    S.seen[id] = +n + 1; S.visit = null; S.nextVisit = S.t + (S.phase === 'tear' ? .7 : between(1.2, 2.4)); S.stats.beats++; applyFx(o.fx || {}, null, 0, b.title); after(); return ok({out:o.out}); },
  shirt(id, size) { const h = S.shirts, e = need1(h && h.queue.includes(id), 'They have their shirt already.') || need1(SIZES.includes(size) && h.box[size] > 0, 'That size is gone.'); if (e) return e; const r = wear(id, size); if (!h.queue.length) myShirt(); after(); return r; },
  shirtRest() { const h = S.shirts; if (!h) return no('The shirts are not here yet.'); for (const id of [...h.queue]) { const n = Math.max(0, SIZES.indexOf(who(id).size)), l = SIZES.filter(s => h.box[s] > 0).sort((a, b) => Math.abs(SIZES.indexOf(a) - n) - Math.abs(SIZES.indexOf(b) - n)); if (!l.length) break; wear(id, l[0]); } myShirt(); return after(); },
  cyber(id) { const c = S.cy, k = c.loose.find(x => x.id === id), e = live() || need1(k, 'Somebody else took it.'); if (e) return e; c.loose = c.loose.filter(x => x !== k); c.n++; c.found++; if (c.found >= 10) stick('cyber'); after(); return ok({out:CYB[(c.found - 1) % CYB.length]}); },
  stickOn(id) { const c = S.cy, e = live() || need1(S.sw[id] || S.cores[id], 'Nothing to stick it on.') || need1(c.n > 0, 'No CYBER sticker in your pocket. They turn up all over the map, just pick them up.') || need1((c.on[id] || 0) < 3, 'Any more CYBER and it would need its own ministry.'); if (e) return e; c.n--; c.on[id] = (c.on[id] || 0) + 1; mood(.4); const n = Object.values(c.on).reduce((a, b) => a + b, 0); if (n >= 23) stick('cybercyber'); after(); return ok({out:n % 5 ? '' : `${n} stickers on the gear. CYBER security is up by ${n} CYBER.`}); },
  redo() { const x = repair(recall('c3noc-day')); if (!x || x.seed !== S.seed || !sane(x)) return no('There is no morning to go back to.'); S = x; S.pend = null; S.speed = 0; return after(); },
});
/* once the truck has left nothing moves any more */
for (const k of ['weight', 'pull', 'unlink', 'svc', 'tag', 'tagAll', 'cancel', 'up']) { const f = ACT[k]; ACT[k] = (...a) => live() || f(...a); }
Object.assign(Q, {
  who, crewOf, goals:() => S.goals.list.map(g => ({text:goalText(g), done:!!g.done, now:g.k === 'calm' ? null : Math.min(g.n, Math.round(goalNow(g))), n:g.n, prize:prizeText(g.r || {}), k:g.k})), shaky, awake, fee, skillName:s => SKILLS[s] || s,
  handy:j => ready(j) && miniOf(j) ? costOf(miniOf(j)) : 0, canRun:() => S.daily.run !== dayIdx() + 1, canBeg:() => S.daily.beg !== dayIdx() + 1, canDish:() => S.daily.dish !== dayIdx() + 1, visit:() => S.visit && beatOf(S.visit.id), hasRedo,
  offer:() => S.offer.ids.map(id => ({...who(id), ...crewOf(id), fee:fee(id)})), wardrobe:() => { const w = recall('c3noc-shirts'); return Array.isArray(w) ? w : []; }, allStickers:() => ({...(recall('c3noc-stickers') || {}), ...S.stk}),
});
