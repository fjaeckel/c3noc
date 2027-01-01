/* The simulation. State in S (plain JSON), derived numbers in R (rebuilt by calc()). No DOM in here. */
let S = null, R = null;
const G = {on(){}};
const SAVE = 'c3noc', ON = 1e-9;
const emit = (ev, d) => { try { G.on(ev, d); } catch (e) { if (typeof console !== 'undefined') console.error(e); } };
const rnd = () => { let a = S.rng = (S.rng + 0x6D2B79F5) | 0; a = Math.imul(a ^ a >>> 15, a | 1); a ^= a + Math.imul(a ^ a >>> 7, a | 61); return ((a ^ a >>> 14) >>> 0) / 4294967296; };
/* the least used line of a pool, in order: a thing that happens thirty times must not say the same sentence thirty times */
const turn1 = (k, n) => { const c = i => +S.rot[k + i] || 0; let b = 0; for (let i = 1; i < n; i++) if (c(i) < c(b)) b = i; S.rot[k + b] = c(b) + 1; return b; };
const vary = (k, x = '') => { const l = C.AGAIN[k]; return l[turn1(k, l.length)].replace(/#/g, x); };
const pick1 = a => a[Math.floor(rnd() * a.length)], between = (a, b) => a + rnd() * (b - a), shuf = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const clampN = (v, a, b) => Math.max(a, Math.min(b, v)), nid = p => p + (S.seq = (S.seq || 0) + 1);
/* until a core router stands there, whatever is plugged in at the NOC is plugged into the Fritten!Box */
const onFritz = id => id === 'cw' && S.fb === 1 && !S.cores.cw && !S.jobs.some(j => j.kind === 'core' && j.arg === 'cw');
const spotN = id => onFritz(id) ? 'the Fritten!Box' : (D.SPOTS[id] || {}).n || (D.CORES[id] || {}).n || id, hallN = id => (D.HALLS[id] || {}).n || id;
const jobsOf = f => S.jobs.filter(f), ok = (x = {}) => ({ok:true, ...x}), no = err => ({err});
const swOf = id => S.sw[id], model = id => S.sw[id] && D.MODELS[S.sw[id].model], linkById = id => S.links.find(l => l.id === id);
const near = (a, b) => a === b || D.NEAR.some(p => p.includes(a) && p.includes(b));
const inEvent = () => S.phase === 'event';

function say(msg, kind = 'info', quiet) { S.log.push({t:S.t, msg, kind}); if (S.log.length > 60) S.log.shift(); if (!quiet) emit('toast', {msg, kind}); }
const mood = d => { S.mood = clampN(S.mood + d, 0, 100); };

/* ---------------- new game, save, load ---------------- */
function makePairs() {
  const P = [], halls = Object.keys(D.HALLS), n = h => Object.values(D.SPOTS).filter(s => s.hall === h).length;
  for (const h of halls) {
    const c = n(h), west = /^(A|TT|C1|D1)/.test(h), cnt = c + 2, truth = [];
    for (let i = 0; i < Math.max(1, Math.floor(c / 2)); i++) truth.push(i ? pick1(['ok', 'dirty']) : 'ok');
    while (truth.length < cnt) truth.push(pick1(['dirty', 'dead', 'dead', 'dead', 'other', 'other']));
    shuf(truth).forEach((t, i) => P.push({id:`${D.HALLS[h].c}-${String(i * 2 + 1 + Math.floor(rnd() * 2)).padStart(2, '0')}`, hall:h, label:rnd() < .72 ? (west ? 'cw' : 'ce') : (west ? 'ce' : 'cw'), st:'?', used:null, _t:t, ...(t === 'other' ? {_o:pick1(halls.filter(x => x !== h && x !== 'TT'))} : {})}));
  }
  return P;
}
/* every field of a game with its starting value: a new field goes in here, and old saves get it from here too */
const blank = seed => ({v:VERSION, seed, rng:seed | 0, seq:0, t:D.T0, phase:'build', speed:1, mood:70, angels:[], vou:D.START.vou, mate:D.START.mate, beer:D.START.beer, jobs:[], fb:0, evpn:0, cores:{}, paths:{}, ups:{}, sw:{}, links:[], pairs:[], svc:{}, vlans:{}, tickets:[], inc:[],
    stats:{peak:0, peakAt:0, solved:0, missed:0, loops:0, traced:0, moodSum:0, moodN:0, appPeak:0, tb:0, lost:0, thirsty:0, work:0, shifts:0, early:0, packed:0, fixed:0, handy:0, perfect:0, mateDry:0, foodDry:0, crises:0, broke:0, slept:0, showers:0, sips:0, six:0, runs:0, dishes:0, beats:0, goals:0, given:0, allnight:0, rec:0, black:0, calls:0, pulled:0, counted:0, minis:{}}, log:[], adj:{}, px:{}, tp:{}, ax:{}, loads:[], hist:[], plan:[], iplan:[], hole:{}, day:0, last:D.T0,
    me:{energy:85, jit:0, woke:D.T0 - 1, ate:D.T0 - 1, shw:0, meals:0, slept:6}, crew:{}, off:{}, offer:{t:0, ids:[]}, flags:{}, seen:{}, visit:null, nextVisit:D.T0 + .4, owed:0, dry:{mate:0, food:0, mst:0, fst:0}, rot:{}, daily:{run:0, dish:0, beg:0, loan:0}, sleep:0, nap:0, skip:0, pend:null, stk:{}, cy:{n:1, found:0, loose:[], on:{}, next:D.T0 + .5}, shirts:null, papers:[], voc:{st:{}, dark:{}, tape:{}}, poc:{at:{}, tape:{}, quiet:0}, fav:{day:-1, next:0, on:{}, met:{}}, signs:1, dep:{wait:0, ok:0, strap:0}, party:{n:0, bye:0, done:0, say:-1}, goals:null, morning:null});
function newGame(seed) {
  seed = +seed | 0; S = blank(seed);
  S.pairs = makePairs();
  /* spread evenly: of a few candidate hours in its window, a ticket takes the one with the most room around it, and never the dead of night */
  const spread = (list, from, to) => { let best = from, room = -1; for (let i = 0; i < 9; i++) { const t = between(from, to), h = t % 24, r = Math.min(9, ...list.map(x => Math.abs(x - t))) - (h >= 2.5 && h < 9 ? 5 : 0); if (r > room) { room = r; best = t; } } list.push(best); return best; };
  const used = [], tk = shuf(C.TICKETS).sort((a, b) => (a.to - a.from) - (b.to - b.from)).filter((t, i, l) => l.length <= 108 || rnd() < 108 / l.length);
  S.plan = tk.map(t => ({tpl:t.id, t:spread(used, Math.max(t.from, D.T0 + 3), Math.max(t.from + 1, t.to))})).sort((a, b) => a.t - b.t);
  const ev = ['scan','vrouter','notrouter','phantom','counter','yolofull','pings','loop','loop','loop','loop','loop','rogue','hog','hog','ra','swdead','cut','apgone','rogue','rogue','ra','hog','hog','hog','pixel','power','cut','swdead','swdead','upstream','ddos','dnsload','pool','apgone','wave'];
  /* the big book: heavier ones may come twice, each new kind once before any repeats */
  const book = C.INC2 || {}, inPh = ph => shuf(Object.keys(book).filter(k => (book[k].ph || ['event']).includes(ph))), bk = inPh('build').slice(0, 9), be = inPh('event').filter(k => !bk.includes(k)); be.push(...be.filter(k => book[k].w > 2));
  const all = shuf(ev.concat(be.slice(0, 62 - ev.length))), iu = [], bu = [];
  S.iplan = [['flight', between(26, 34)], ['loop', between(76, 100)], ['cut', between(100, 124)], ['swdead', between(120, 145)], ['apgone', between(140, 165)], ['squirrel', between(48, 72)], ['squirrel', between(96, 118)], ['squirrel', between(148, 168)], ['squirrel', between(184, 200)], ['squirrel', between(208, 226)], ['squirrel', between(232, 248)], ['pulled', between(62, 78)], ['pulled', between(104, 120)], ['pulled', between(142, 160)], ['pulled', between(181, 192)], ['pulled', between(204, 214)], ['pulled', between(224, 236)], ['pulled', between(244, 253)]].concat(bk.map(k => [k, spread(bu, 34, D.OPEN - 6)]), all.map(k => [k, spread(iu, D.OPEN + 1, D.CLOSE - 3)])).sort((a, b) => a[1] - b[1]);
  setGoals(0); calc(); newOffer(); S.morning = {day:0, first:1, y:{}, got:{}, halls:[], heads:headlines({}), text:morningText(0)}; say(C.FIRST.hello, 'info', true);
}
const canStore = () => { try { return typeof localStorage !== 'undefined' && !!localStorage; } catch (e) { return false; } };
/* Writing 60 kB on every change is slow on a phone: changes only mark the game as unsaved, and it is written every few seconds,
   when the page goes away (G.flush) and at the big moments. save() writes at once. */
let unsaved = false, saveT = 0;
function save() { unsaved = false; if (S && canStore()) try { localStorage.setItem(SAVE, JSON.stringify(S)); } catch (e) { /* full or private: play on without saving */ } }
const saveSoon = () => { unsaved = true; if (!saveT && typeof setTimeout === 'function') saveT = setTimeout(() => { saveT = 0; G.flush(); }, 5000); };
G.flush = () => { if (unsaved) save(); };
/* Saves must never be lost. When the shape changes: raise VERSION and add the step from the old one here, for example 2:x => { x.new = x.old; }.
   A new field needs no step: repair() takes it from blank(). Texts that were removed (tickets, visitors, incidents) are taken out of the save. */
const MIGRATE = {};
const kindOf = v => v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v === 'number' ? Number.isFinite(v) ? 'number' : 'bad' : typeof v;
/* games from before the halls had these names: fiber labels and stored texts get the new ones, ids (a bare 'A1') stay */
const SIGNS = {A4U:'C3U', A4:'C3', AX:'M', A1:'C0', TT:'T', A2:'C2', B1U:'D1U', B2U:'D2U', B3U:'D3U', B4U:'D4U', B1:'D1', B2:'D2', B3:'D3', B4:'D4', B5:'D5', B7:'D7', C1:'MU', FEU:'EU', FE:'E'};
const resign = s => s in SIGNS ? s : s.replace(/\b([A-F][\dETX]U?|TT|FEU)-(\d\d)\b/g, (m, h, n) => SIGNS[h] ? SIGNS[h] + '-' + n : m).replace(/\b(A[124]|B[1-57])\b(?!-\d)/g, m => SIGNS[m] || m).replace(/Central Entrance/g, 'Main Entrance').replace(/Central, upstairs/g, 'Main Entrance, upstairs').replace(/C3 conference floors/g, 'C3 upstairs').replace(/glass hall/g, 'winter garden').replace(/“zeroday”/g, '“uptime”').replace(/“rubiks”/g, '“loopback”');
function newSigns(x) { const walk = v => { if (typeof v === 'string') return resign(v); if (v && typeof v === 'object') for (const k of Object.keys(v)) v[k] = walk(v[k]); return v; }; for (const k of ['pairs', 'links', 'jobs', 'tickets', 'inc', 'log', 'morning', 'offer', 'pend']) if (x[k]) x[k] = walk(x[k]); x.cy && Array.isArray(x.cy.loose) && (x.cy.loose = []); x.signs = 1; }
function repair(x) {
  const o = v => kindOf(v) === 'object', num = Number.isFinite; if (!o(x) || !num(x.t) || !(x.v <= VERSION)) return null;
  while (x.v < VERSION) { if (!MIGRATE[x.v]) return null; MIGRATE[x.v](x); x.v++; }
  /* games from before the Fritten!Box and EVPN: whoever has a way out is past the first, and VLANs that worked keep working */
  if (![0, 1, 2].includes(x.fb)) x.fb = o(x.ups) && Object.keys(x.ups).length ? 2 : o(x.cores) && Object.keys(x.cores).length || o(x.sw) && Object.keys(x.sw).length ? 1 : 0;
  if (![0, 1].includes(x.evpn)) x.evpn = o(x.vlans) && Object.keys(x.vlans).length ? 1 : 0;
  if (x.signs !== 1) newSigns(x);
  const b = blank(num(x.seed) ? x.seed : 1), fill = (a, d) => { for (const k in d) if (d[k] === null ? a[k] === undefined : kindOf(a[k]) !== kindOf(d[k])) a[k] = d[k]; };
  const lostPairs = !Array.isArray(x.pairs) || !x.pairs.length, fresh = ['day', 'rng'].filter(k => !num(x[k])); const noTeams = !o(x.voc); if (x.phase === 'over') { if (!o(x.party)) x.party = {done:1}; if (!o(x.dep)) x.dep = {ok:(x.stats || {}).packed}; } fill(x, b); for (const k of ['stats', 'me', 'dry', 'daily', 'cy', 'offer', 'voc', 'poc', 'fav', 'dep', 'party']) fill(x[k], b[k]);
  if (noTeams) for (let t = Math.max(x.t + 4, 62); t < D.CLOSE - 4; t += 19) x.iplan.push(['pulled', t]);   // games from before people pulled cables
  x.t = clampN(x.t, D.T0, D.TRUCK + 1); if (!['build', 'event', 'tear', 'over'].includes(x.phase)) x.phase = x.t < D.OPEN ? 'build' : x.t < D.CLOSE ? 'event' : 'tear'; if (![0, 1, 2, 4].includes(x.speed)) x.speed = 1; if (fresh.includes('day')) x.day = clampN(Math.floor((x.t - 9) / 24), 0, 10); if (fresh.includes('rng')) x.rng = Math.floor(x.t * 1000);
  for (const k of ['vou', 'mate', 'beer', 'owed']) x[k] = Math.max(0, x[k]); x.mood = clampN(x.mood, 0, 100); x.me.energy = clampN(x.me.energy, 0, 100);
  const only = (t, f) => { for (const k in t) if (!f(k, t[k])) delete t[k]; }, spots = l => Array.isArray(l) && l.every(s => D.SPOTS[s]), P = folk(), end = q => D.CORES[q] || x.sw[q];
  for (const k of ['adj', 'px', 'tp', 'ax', 'hole', 'off', 'stats']) only(x[k], (q, v) => num(v) || k === 'stats' && q === 'minis'); only(x.stats.minis, (k, v) => num(v)); only(x.cy.on, (k, v) => num(v)); only(x.stk, (k, v) => num(v)); x.cy.loose = x.cy.loose.filter(c => o(c) && [c.x, c.y, c.r, c.id].every(num));
  only(x.cores, k => D.CORES[k]); only(x.paths, k => D.PATHS[k]); only(x.svc, (k, v) => D.SVCS[k] && v > 0); only(x.ups, (k, v) => D.UPS[k] && o(v)); for (const k in x.ups) fill(x.ups[k], {up:true, w:1, down:false}); only(x.vlans, (k, v) => o(v) && spots(v.spots));
  only(x.sw, (k, v) => D.SPOTS[k] && o(v) && D.MODELS[v.model]); for (const k in x.sw) fill(x.sw[k], {on:false, built:true, dead:false, hard:false, ap:0, inj:0, vl:[], boot:0});
  x.links = x.links.filter(l => o(l) && l.id && x.sw[l.a] && end(l.b) && [1, 10, 40, 100].includes(l.speed)); x.pairs = x.pairs.filter(p => o(p) && D.HALLS[p.hall] && D.CORES[p.label] && (p._t !== 'other' || D.HALLS[p._o]));
  x.tickets = x.tickets.filter(t => o(t) && C.TICKETS.some(c => c.id === t.tpl && c.kind === t.kind) && spots(t.spots) && num(t.due) && (t.kind !== 'vlan' || x.vlans[t.vid])); x.inc = x.inc.filter(i => o(i) && INCT(i.type) && Array.isArray(i.acts) && num(i.until)); for (const i of x.inc) i.aff = (i.aff || []).filter(s => D.SPOTS[s]);
  x.plan = x.plan.filter(p => o(p) && num(p.t) && C.TICKETS.some(c => c.id === p.tpl)); x.iplan = x.iplan.filter(i => Array.isArray(i) && INCT(i[0]) && num(i[1])); x.iplan.sort((a, b) => a[1] - b[1]); only(x.voc.st, k => D.STAGES[k]); only(x.voc.dark, k => D.STAGES[k]); only(x.voc.tape, k => D.STAGES[k]); only(x.poc.at, k => D.DECT.includes(k)); only(x.poc.tape, k => D.DECT.includes(k)); for (const k of ['on', 'met']) only(x.fav[k], (i, v) => D.FRIENDS[i] && num(v)); x.loads = x.loads.filter(l => o(l) && num(l.g) && num(l.until)); x.log = x.log.filter(l => o(l) && typeof l.msg === 'string'); x.hist = x.hist.filter(h => Array.isArray(h) && h.every(num));
  x.angels = x.angels.filter(a => o(a) && P[a.id] && num(a.until)); x.offer.ids = x.offer.ids.filter(i => P[i]); only(x.crew, (k, v) => P[k] && o(v)); for (const k in x.crew) fill(x.crew[k], {shifts:0, hours:0, lvl:0, hurt:0});
  const arg = {core:D.CORES, path:D.PATHS, bgp:D.UPS, svc:D.SVCS, strip:D.HALLS, rack:D.STAGES}; x.jobs = x.jobs.filter(j => o(j) && Object.hasOwn(FIN, j.kind) && num(j.left) && (!arg[j.kind] || arg[j.kind][j.arg]) && (!['trace', 'clean'].includes(j.kind) || x.pairs.some(p => p.id === j.arg)) && (!['place', 'swap', 'link', 'ap', 'harden', 'patch', 'pull'].includes(j.kind) || x.sw[j.spot]) && (j.kind !== 'link' || end(j.b)) && (j.kind !== 'swap' || D.MODELS[j.model]) && (j.kind !== 'tag' || x.vlans[j.vid]) && (j.kind !== 'inc' || x.inc.some(i => i.id === j.inc && i.state === 'open')));
  for (const j of x.jobs) { if (!num(j.dur)) j.dur = Math.max(.1, j.left); if (typeof j.label !== 'string') j.label = 'A job'; } for (const k in x.sw) if (!x.sw[k].built && !x.jobs.some(j => j.kind === 'place' && j.spot === k)) x.sw[k].built = true; for (const t of x.tickets) if (t.state === 'work' && !x.jobs.some(j => j.ticket === t.id)) t.state = 'open';
  if (x.visit && !(o(x.visit) && num(x.visit.until) && beatOf(x.visit.id))) x.visit = null; const h = x.shirts, was = S; S = x;
  if (h && !(o(h) && Array.isArray(h.queue) && o(h.box) && o(h.given) && SIZES.every(s => num(h.box[s])) && num(h.base) && (h.mine === null || SIZES.includes(h.mine)))) x.shirts = null; else if (h) { h.queue = h.queue.filter(i => P[i] || CORE2[i]); only(h.given, k => P[k] || CORE2[k]); }
  if (x.morning && !(o(x.morning) && num(x.morning.day) && o(x.morning.y) && o(x.morning.got) && Array.isArray(x.morning.halls) && Array.isArray(x.morning.heads))) x.morning = null; if (x.morning) { if (!o(x.morning.text)) x.morning.text = null; x.morning.heads = x.morning.heads.filter(o); }
  if (lostPairs) x.pairs = makePairs(); const ids = new Set([...x.links, ...x.jobs].map(l => l.id)); for (const p of x.pairs) if (p.used && !ids.has(p.used)) p.used = null;
  if (!o(x.goals) || !o(x.goals.base) || !Array.isArray(x.goals.list) || ![x.goals.day, x.goals.net, x.goals.nn].every(num)) setGoals(x.phase === 'tear' || x.phase === 'over' ? 11 : x.day); else x.goals.list = x.goals.list.filter(g => o(g) && TODAY[g.k] && num(g.n));
  /* gear that stands in the halls exists: a lost correction must not make the shelf owe us something */
  for (const k of [...Object.keys(D.MODELS), ...Object.keys(D.STOCK)]) if (k !== 'srv' && stockRaw(k) < 0) x.adj[k] = (x.adj[k] || 0) - stockRaw(k);
  S = was; return x;
}
/* The last gate after repair(): the shape and every id in a save must be ours, or a new game starts and the old text is kept under c3noc-lost. */
function sane(x) {
  const o = v => v && typeof v === 'object' && !Array.isArray(v), a = Array.isArray, num = Number.isFinite;
  if (!o(x) || x.v !== VERSION || !['build','event','tear','over'].includes(x.phase) || ![0, 1, 2].includes(x.fb) || ![0, 1].includes(x.evpn) || ![x.t, x.rng, x.seq, x.mood, x.vou, x.mate, x.beer, x.day, x.speed].every(num)) return false;
  if (!['cores','paths','ups','sw','svc','vlans','stats','adj','px','tp','ax','hole','me','crew','off','offer','flags','seen','dry','daily','stk','goals','cy'].every(k => o(x[k])) || !a(x.cy.loose) || !o(x.cy.on) || ![x.cy.n, x.cy.found, x.cy.next].every(num) || !Object.values(x.cy.on).every(num) || !x.cy.loose.every(c => o(c) && [c.x, c.y, c.r, c.id].every(num)) || !['angels','jobs','links','pairs','tickets','inc','log','loads','hist','plan','iplan','papers'].every(k => a(x[k]))) return false;
  if (![x.dep, x.party].every(o) || ![x.dep.wait, x.dep.ok, x.dep.strap, x.party.bye, x.party.done, x.party.say].every(num) || !PARTY[x.party.n]) return false;
  if (![x.voc, x.poc].every(v => o(v) && o(v.tape)) || !o(x.voc.st) || !o(x.voc.dark) || !o(x.poc.at) || !Object.keys(x.voc.st).every(k => D.STAGES[k]) || !Object.keys(x.poc.at).every(k => D.DECT.includes(k))) return false;
  if (!o(x.fav) || ![x.fav.day, x.fav.next].every(num) || ![x.fav.on, x.fav.met].every(m => o(m) && Object.keys(m).every(k => D.FRIENDS[k] && num(m[k])))) return false;
  const end = b => D.SPOTS[b] || b === 'cw' || b === 'ce', tpl = id => C.TICKETS.some(t => t.id === id);
  if (!['energy','jit','woke','ate','shw','meals','slept'].every(k => num(x.me[k])) || !['mate','food','mst','fst'].every(k => num(x.dry[k])) || ![x.owed, x.sleep, x.nap, x.skip, x.nextVisit, x.daily.run, x.daily.dish, x.daily.beg, x.daily.loan, x.offer.t].every(num) || !a(x.offer.ids) || !x.offer.ids.every(i => folk()[i])) return false;
  if (!Object.values(x.crew).every(c => o(c) && ['shifts','hours','lvl','hurt'].every(k => num(c[k]))) || !Object.keys(x.crew).every(i => folk()[i]) || !o(x.goals.base) || !a(x.goals.list) || ![x.goals.day, x.goals.net, x.goals.nn].every(num) || !x.goals.list.every(g => o(g) && TODAY[g.k] && num(g.n))) return false;
  if (x.shirts !== null && !(o(x.shirts) && a(x.shirts.queue) && o(x.shirts.box) && o(x.shirts.given) && SIZES.every(s => num(x.shirts.box[s])) && x.shirts.queue.concat(Object.keys(x.shirts.given)).every(i => folk()[i] || CORE2[i]) && num(x.shirts.base) && (x.shirts.mine === null || SIZES.includes(x.shirts.mine)))) return false;
  if (x.visit !== null && !(o(x.visit) && num(x.visit.until) && beatOf(x.visit.id))) return false;
  if (x.morning !== null && !(o(x.morning) && num(x.morning.day) && o(x.morning.y) && o(x.morning.got) && a(x.morning.halls) && a(x.morning.heads) && x.morning.heads.every(o) && (x.morning.text === null || o(x.morning.text)))) return false;
  return o(x.stats.minis) && Object.entries(x.stats).every(([k, v]) => k === 'minis' || num(v)) && Object.values(x.stats.minis).every(num) && Object.keys(x.sw).every(k => D.SPOTS[k] && o(x.sw[k]) && D.MODELS[x.sw[k].model] && a(x.sw[k].vl) && num(x.sw[k].ap)) && x.links.every(l => o(l) && x.sw[l.a] && end(l.b) && [1, 10, 40, 100].includes(l.speed))
    && x.pairs.every(p => o(p) && D.HALLS[p.hall] && D.CORES[p.label]) && x.tickets.every(t => o(t) && tpl(t.tpl) && a(t.spots)) && x.plan.every(p => o(p) && tpl(p.tpl)) && x.jobs.every(j => o(j) && num(j.left) && num(j.dur) && FIN[j.kind])
    && x.inc.every(i => o(i) && INCT(i.type) && a(i.acts) && a(i.aff)) && Object.keys(x.ups).every(u => D.UPS[u]) && Object.keys(x.paths).every(p => D.PATHS[p]) && Object.keys(x.cores).every(c => D.CORES[c]) && Object.keys(x.svc).every(s => D.SVCS[s])
    && Object.values(x.vlans).every(v => o(v) && a(v.spots) && v.spots.every(s => D.SPOTS[s])) && x.loads.every(l => o(l) && num(l.g)) && x.angels.every(n => o(n) && num(n.until) && folk()[n.id]) && x.log.every(o) && x.iplan.every(i => a(i) && INCT(i[0]) && num(i[1]));
}
G.start = () => {
  let x = null, raw = null; const get = k => { try { const y = repair(JSON.parse(localStorage.getItem(k))); return y && sane(y) ? y : null; } catch (e) { return null; } };
  if (canStore()) { try { raw = localStorage.getItem(SAVE); } catch (e) { raw = null; } if (raw) { x = get(SAVE); if (!x) { try { localStorage.setItem('c3noc-lost', raw); } catch (e) { /* no room */ } x = get('c3noc-day'); } } }
  if (x) { S = x; S.skip = 0; settle(); calc(); } else newGame((typeof Date !== 'undefined' ? Date.now() : 1) & 0x7fffffff);
  if (!G.wired && typeof addEventListener === 'function' && typeof document !== 'undefined') { G.wired = 1; addEventListener('pagehide', G.flush); document.addEventListener('visibilitychange', () => { if (document.hidden) G.flush(); }); }
  emit('change'); return S;
};

/* ---------------- derived numbers ---------------- */
const incOn = (type, f = () => true) => S.inc.some(i => i.state === 'open' && i.type === type && f(i));
const pathUp = id => S.paths[id] === 1;
function curve() {
  const h = S.t % 24, f = clampN(.62 + .55 * Math.sin((h - 9.5) / 24 * 2 * Math.PI), .22, 1);
  if (S.phase === 'build') return f * clampN((S.t / 24 - 1) * .05, .02, .26);
  if (S.phase === 'event') return .8 * f * [.88, 1, 1, .9][clampN(Math.floor(S.t / 24) - 7, 0, 3)];
  return .3 * Math.exp(-(S.t - D.CLOSE) / 5) + .04;
}
const feeder = (h, plan) => Object.keys(S.sw).find(x => { const w = S.sw[x]; return D.MODELS[w.model].dist && !w.dead && (plan || w.built && w.on) && near(D.SPOTS[x].hall, h); }) || null;
function calc() {
  const r = {active:{}, chain:{}, path:{}, load:{}, q:{}, want:{}, up:{}, bb:{}, cov:{}, total:0};
  /* which uplink carries each switch: the primary, or the backup spanning tree keeps blocked until it is needed */
  const good = {}, visit = (id, seen) => {
    if (id === 'cw' || id === 'ce') return S.cores[id] || id === 'cw' && S.fb === 1 ? id : null;
    if (id in good) return good[id] && id; if (seen.has(id)) return null; seen.add(id);
    const w = S.sw[id]; if (!w || !w.on || w.dead) { good[id] = null; return null; }
    for (const l of S.links.filter(l => l.a === id && !l.down).sort((a, b) => a.backup - b.backup)) if (visit(l.b, new Set(seen))) { good[id] = l; return id; }
    good[id] = null; return null; };
  for (const id in S.sw) visit(id, new Set());
  for (const id in S.sw) { const ch = [], ls = []; let c = id, n = 0; while (good[c] && n++ < 40) { ch.push(c); ls.push(good[c].id); r.active[c] = good[c]; c = good[c].b; } r.chain[id] = ch.length ? ch : [id]; r.path[id] = c === 'cw' || c === 'ce' ? ls : []; r.up[id] = c; }
  /* who has light: PoE of their own, a distribution switch in the hall or next door, or injectors */
  r.lit = {}; r.feed = {}; for (const h in D.HALLS) r.feed[h] = feeder(h); for (const id in S.sw) { const w = S.sw[id]; r.lit[id] = D.MODELS[w.model].poe || r.feed[D.SPOTS[id].hall] ? w.ap : Math.min(w.ap, w.inj || 0); }
  /* demand */
  const f = curve(), sumL = {}, core = {cw:0, ce:0};
  for (const id in S.sw) {
    const s = D.SPOTS[id], w = S.sw[id], m = D.MODELS[w.model], cap = Math.max(0, m.ports - w.ap - (S.px[id] || 0) - (S.tp[id] || 0)), seat = s.seats ? Math.min(1, cap / s.seats) : 1, air = s.ap ? Math.min(1, r.lit[id] / (s.ap + (S.ax[id] || 0))) : 1;
    r.cov[id] = s.ap ? .55 * seat + .45 * air : seat;
    if (!r.path[id].length) continue;
    let g = s.w * f * (s.ap ? .6 * seat + .4 * air : seat); for (const l of S.loads) if (l.spot === id && l.until > S.t) g += l.g; g += video(id);
    r.want[id] = g; for (const l of r.path[id]) sumL[l] = (sumL[l] || 0) + g; core[r.up[id]] += g;
  }
  for (const l of S.links) { const w = sumL[l.id] || 0; r.load[l.id] = {g:Math.min(w, l.speed), want:w, cap:l.speed, pct:Math.min(1, w / l.speed)}; }
  /* out of the building */
  const ring = S.cores.cw && S.cores.ce && pathUp('cwce'), pop = {hh:{c:'cw', p:'cwhh'}, ber:{c:'ce', p:'ceber'}}, wUp = {}, wBb = {cwce:0, cwhh:0, ceber:0}, share = {};
  for (const c of ['cw', 'ce']) {
    const list = Object.keys(D.UPS).filter(u => { const x = S.ups[u], p = pop[D.UPS[u].pop]; return x && x.up && !x.down && x.w > 0 && S.cores[D.UPS[u].pop] && pathUp(p.p) && S.cores[p.c] && (p.c === c || ring); }), tot = list.reduce((a, u) => a + D.UPS[u].cap * S.ups[u].w, 0);
    share[c] = list.map(u => [u, D.UPS[u].cap * S.ups[u].w / tot]);
    for (const [u, k] of share[c]) { const g = core[c] * k, p = pop[D.UPS[u].pop]; wUp[u] = (wUp[u] || 0) + g; wBb[p.p] += g; if (p.c !== c) wBb.cwce += g; }
  }
  if (S.ddos && S.ddos.until > S.t) { const us = share.cw.length ? share.cw : share.ce; for (const [u, k] of us) { const g = S.ddos.g * k; wUp[u] = (wUp[u] || 0) + g; wBb[pop[D.UPS[u].pop].p] += g; } }
  const ld = (w, cap) => ({g:Math.min(w || 0, cap), want:w || 0, cap, pct:Math.min(1, (w || 0) / cap)}), fit = l => l.want > l.cap ? l.cap / l.want : 1;
  r.ups = {}; r.bb = {}; for (const u in D.UPS) r.ups[u] = ld(wUp[u], D.UPS[u].cap); for (const p in D.PATHS) r.bb[p] = ld(wBb[p], D.PATHS[p].cap);
  const cq = {}; for (const c of ['cw', 'ce']) cq[c] = share[c].reduce((a, [u, k]) => { const p = pop[D.UPS[u].pop]; return a + k * Math.min(fit(r.ups[u]), fit(r.bb[p.p]), p.c === c ? 1 : fit(r.bb.cwce)); }, 0);
  /* build-up internet: the whole congress on one phone line, and the box does DHCP and DNS by itself */
  r.fb = S.fb === 1 && !share.cw.length; if (r.fb) cq.cw = Math.min(1, D.FRITZ.cap / Math.max(D.FRITZ.cap, core.cw)); r.out = !!share.cw.length;
  r.inet = cq;
  /* services: without them the network is up and nobody can use it */
  const v = Object.fromEntries(Object.keys(D.SVCS).map(k => [k, Math.max(0, (S.svc[k] || 0) - S.inc.filter(i => i.state === 'open' && i.svc === k).length)])), sick = (k, one, two) => !v[k] ? null : v[k] > 1 ? two : one;
  r.live = v; r.svc = Math.min(!v.dhcp ? .2 : 1, !v.dns ? .3 : incOn('dnsload') ? sick('dns', .4, .75) : 1) * (!v.radius ? .8 : 1) * (!v.nat64 ? .85 : 1) * (incOn('pool') ? .75 : 1) * (incOn('scan') ? .7 : 1) * (incOn('vrouter') ? .7 : 1) * (incOn('notrouter') ? .8 : 1); if (r.fb) r.svc = Math.max(r.svc, .95);
  let sum = 0, wt = 0;
  for (const id in D.SPOTS) {
    const s = D.SPOTS[id], k = s.seats + s.ap * 4; wt += k;
    if (!S.sw[id] || !r.path[id].length) { r.q[id] = 0; continue; }
    let q = Math.min(1, ...r.path[id].map(l => fit(r.load[l]))) * (cq[r.up[id]] || .15) * r.svc;
    for (const i of S.inc) if (i.state === 'open' && (i.aff || []).includes(id)) q *= i.gen ? (i.hit ?? 1) : i.type === 'loop' ? .08 : i.type === 'rogue' || i.type === 'ra' ? .5 : 1;
    if ((S.hole[id] || 0) > S.t) q = .1;
    r.q[id] = q; r.total += r.want[id] * q; sum += q * r.cov[id] * k;
  }
  r.sat = sum / wt; R = r;
}

/* wifi clients: about 58 to an access point at the busiest hour, and only where the wifi works */
const clients = () => Object.keys(S.sw).reduce((a, id) => a + (R.path[id].length ? R.lit[id] * 58 * curve() * Math.max(.1, R.svc) : 0), 0);
/* ---------------- queries ---------------- */
const clockOf = t => `${String(Math.floor(t % 24)).padStart(2, "0")}:00`;
const DAYN = d => d < 7 ? `Day −${7 - d}` : d < 11 ? `Day ${d - 6}` : 'Teardown';
const countJobs = (kind, f = () => true) => S.jobs.filter(j => j.kind === kind && f(j)).length;
function stockUsed(item) {
  if (D.MODELS[item]) return Object.values(S.sw).filter(w => w.model === item).length + S.jobs.filter(j => j.kind === 'swap' ? j.model === item : j.kind === 'inc' && j.k === 'swap' && (S.sw[j.spot] || {}).model === item).length;
  const sw = Object.values(S.sw);
  if (item === 'ap') return sw.reduce((a, w) => a + w.ap, 0) + S.jobs.filter(j => j.kind === 'ap').reduce((a, j) => a + Math.max(0, j.add), 0);
  if (item === 'inj') return sw.reduce((a, w) => a + (w.inj || 0), 0) + S.jobs.filter(j => j.kind === 'ap').reduce((a, j) => a + (j.inj || 0), 0);
  if (item === 'srv') return Math.ceil(slotsUsed() / D.SLOTS_PER_SRV);
  if (item === 'drum') return S.links.filter(l => l.via === 'drum').length + countJobs('link', j => j.via === 'drum');
  const sp = +item.slice(1); return S.links.filter(l => l.speed === sp).length + countJobs('link', j => j.speed === sp);
}
const stockRaw = item => ((D.MODELS[item] ? D.MODELS[item].qty : D.STOCK[item]) || 0) + (S.adj[item] || 0) - stockUsed(item);
const slotsUsed = () => Object.entries(S.svc).reduce((a, [k, n]) => a + n * D.SVCS[k].slots, 0) + S.jobs.filter(j => j.kind === 'svc').reduce((a, j) => a + D.SVCS[j.arg].slots, 0);
/* the morning after the Tschunk of day 2: until 11 the NOC lies under the table */
const hungover = () => !!S.flags.tschunk_all && S.t >= 219 && S.t < 227;
const coreAwake = () => { const h = S.t % 24; if (hungover()) return 0; return S.phase === 'build' ? (h >= 3 && h < 9 ? 0 : 2) : S.phase === 'event' ? (h >= 3 && h < 9 ? 1 : 2) : 2; };
const pool = () => S.phase === 'build' ? [4, 4, 5, 6, 7, 8, 8, 8][clampN(Math.floor(S.t / 24), 0, 7)] : S.phase === 'event' ? 8 : 16;
const isNight = () => { const h = S.t % 24; return h >= 20 || h < 6; };
const Q = {
  now() { const d = Math.floor(S.t / 24), h = Math.floor(S.t % 24), m = Math.floor((S.t % 1) * 60 + ON); return {day:S.phase === 'tear' || S.phase === 'over' ? 'Teardown' : DAYN(d), date:`${20 + d} Dec`, clock:`${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`, dayNo:d}; },
  isOpen:h => S.t >= D.HALLS[h].opens * 24 + (D.HALLS[h].opens ? 8 : 0),
  online:id => !!(R.path[id] || []).length, path:id => R.path[id] || [], chain:id => R.chain[id] || [id],
  load:id => R.load[id] || {g:0, want:0, cap:1, pct:0}, pathLoad:id => R.bb[id], upLoad:id => R.ups[id], total:() => R.total,
  quality:id => R.q[id] || 0, seesLoad:() => (R.live.mon || 0) > 0,
  why(id) {
    const w = S.sw[id], s = D.SPOTS[id]; if (!w) return 'No switch here yet.'; if (w.dead) return 'The switch has fainted. Send somebody else.';
    if (!w.built) return 'An angel is still putting the switch in.'; if (!w.on) return 'The switch is off or still booting.';
    const ls = S.links.filter(l => l.a === id);
    if (!R.path[id].length) { if (!ls.length) return 'It has power, but no uplink.'; if (ls.every(l => l.down)) return 'Its uplink fiber is cut.'; const b = ls[0].b; return D.CORES[b] ? `${spotN(b)} is not running yet.` : `${spotN(b)}, the switch above it, is offline.`; }
    const i = S.inc.find(i => i.state === 'open' && i.known && (i.aff || []).includes(id)); if (i) return i.title + '.';
    const full = R.path[id].map(linkById).find(l => R.load[l.id].want > l.speed); if (full) return S.svc.mon ? `The ${full.speed}G uplink of ${spotN(full.a)} is full: it wants ${R.load[full.id].want.toFixed(1)} Gbit/s.` : 'It is slow. Without monitoring we can only guess why.';
    if (R.fb) { if (R.inet.cw < .95) return 'Everybody shares one Fritten!Box, and it is full. Time for a real way out.'; } else if (!R.inet[R.up[id]]) return 'No way out to the internet from its core.'; if (R.inet[R.up[id]] < .95) return 'The way out of the building is full.';
    if (!R.fb) for (const [k, t] of [['dhcp', 'Nobody gets an address: DHCP is not running.'], ['dns', 'Names do not resolve: DNS is not running.'], ['radius', 'The encrypted wifi lets nobody in: RADIUS is not running.'], ['nat64', 'Old sites do not load: NAT64 is not running.']]) if (!R.live[k]) return t;
    for (const k of ['scan', 'vrouter', 'notrouter']) if (incOn(k)) return `${C.INC[k].title}.`;
    if (incOn('dnsload')) return 'DNS answers slowly.'; if (incOn('pool')) return 'The DHCP pool is empty.'; if ((S.hole[id] || 0) > S.t) return 'Blackholed for now because of the flood.';
    const m = model(id), apw = s.ap + (S.ax[id] || 0); if (R.lit[id] < w.ap) return `${R.lit[id] ? 'Some' : 'All'} access points here are dark. They get their power from a Purr in this hall or next door, and none is running.`; if (w.ap < apw) return `Wifi is thin: ${w.ap} of ${apw} access points.`; if (m.ports - w.ap - (S.px[id] || 0) - (S.tp[id] || 0) < s.seats) return 'Too few ports for all the seats.'; return '';
  },
  left:item => Math.max(0, stockRaw(item)),
  feeder, lit:id => R.lit[id] || 0, onFritz, fritz:() => ({st:S.fb, on:!!R.fb, job:S.jobs.find(j => j.kind === 'fritz') || null, load:R.fb ? Object.keys(S.sw).reduce((a, id) => a + (R.want[id] || 0), 0) : 0}),
  ports(id) { const m = model(id), w = S.sw[id]; if (!m) return {used:0, total:0}; const x = w.ap + (S.px[id] || 0) + (S.tp[id] || 0); return {used:Math.min(m.ports, x + D.SPOTS[id].seats), total:m.ports}; },
  dash() { const up = Object.values(R.ups).filter((u, i) => (S.ups[Object.keys(D.UPS)[i]] || {}).up), cap = up.reduce((a, u) => a + u.cap, 0), on = Object.keys(S.sw).filter(Q.online), k = S.sw.b3k && Q.online('b3k');
    return {total:R.total, util:cap ? R.total / cap : 0, tb:S.stats.tb, peak:S.stats.peak, clients:incOn('counter') ? 8000 : Math.round(clients()), aps:on.reduce((a, id) => a + R.lit[id], 0), routers:Object.keys(S.cores).length, switches:on.length, ports:on.reduce((a, id) => a + model(id).ports, 0), nat:R.live.nat64 ? Math.round(clients() * 11) : null, kitchen:k ? Math.round(50 + 45 * Math.sin(S.t * 1.7)) : null, angels:S.angels.length, shifts:S.stats.shifts, hist:S.hist, mon:!!R.live.mon}; },
  slots:() => ({used:slotsUsed(), total:(D.STOCK.srv + (S.adj.srv || 0)) * D.SLOTS_PER_SRV}),
  targets(id) {
    const w = S.sw[id], me = D.SPOTS[id]; if (!w) return []; const up = D.MODELS[w.model].up, out = [], all = [100, 40, 10, 1], drum = Q.left('drum') > 0;
    const free = S.pairs.filter(p => !p.used && p.st !== 'dead'), under = x => { let n = 0; const seen = new Set(), go = y => { if (y === id) return true; if (seen.has(y) || n++ > 60) return false; seen.add(y); return S.links.filter(l => l.a === y).concat(S.jobs.filter(j => j.kind === 'link' && j.spot === y).map(j => ({b:j.b}))).some(l => go(l.b)); }; return go(x); };
    const add = (b, hall, cap) => { const max = Math.min(up, cap), routes = [], house = !(cap === 1 && D.CORES[b]);
      const local = D.CORE_HALLS[b] ? D.CORE_HALLS[b].includes(me.hall) : near(me.hall, hall);
      if (local) routes.push({via:'local', label:'Our own cable', known:'ok', maxSpeed:max, note:'Short hop, half an hour of work'});
      if (house) for (const p of free) {
        if (D.CORES[b] ? p.hall === me.hall && p.label === b && p.st !== 'other' : p.st === 'other' && p.hall !== p.other && ((p.hall === me.hall && p.other === hall) || (p.other === me.hall && p.hall === hall)))
          routes.push({via:'pair', pair:p.id, label:p.st === 'other' ? `${p.hall} to ${p.other}` : `sticker says ${D.CORES[p.label].n}`, known:p.st, maxSpeed:p.st === 'dirty' ? Math.min(10, max) : max, note:{'?':'Nobody has checked this pair', ok:'Traced, clean', dirty:'Dirty: 10G at most until cleaned', other:'Traced: this is where it really goes'}[p.st]});
      }
      if (drum && !local) routes.push({via:'drum', label:'Fiber drum', known:'ok', maxSpeed:max, note:S.flags.byte ? 'Byte pulls it through the ceiling in one hour' : 'Always works, takes three hours'});
      if (routes.length) out.push({b, name:spotN(b), hall, routes, speeds:all.filter(v => v <= max)}); };
    for (const c of ['cw', 'ce']) if (S.cores[c] || countJobs('core', j => j.arg === c)) add(c, c === 'cw' ? 'AX' : 'FE', 100); else if (onFritz(c) && S.links.filter(l => l.b === c).length + countJobs('link', j => j.b === c) < D.FRITZ.ports) add(c, 'AX', 1);
    for (const b in S.sw) if (b !== id && !S.sw[b].dead && !under(b) && S.links.filter(l => l.b === b).length + countJobs('link', j => j.b === b) < 4) add(b, D.SPOTS[b].hall, D.MODELS[S.sw[b].model].up);
    return out;
  },
  vlanOk(vid) { const v = S.vlans[vid]; if (!v) return {ok:false, missing:[]}; const miss = new Set(), ends = new Set(v.spots.map(s => R.up[s])); let why = ''; for (const s of v.spots) { if (!Q.online(s)) { miss.add(s); continue; } for (const c of Q.chain(s)) if (!S.sw[c].vl.includes(+vid) && !(S.evpn && model(c).dist)) miss.add(c); }
    if (!miss.size && [...ends].some(c => !S.cores[c])) why = 'fritz'; else if (ends.has('cw') && ends.has('ce') && !S.evpn) why = 'evpn'; return {ok:!miss.size && !why, missing:[...miss], why}; },
  hands() { const core = coreAwake(), a = S.angels.length, total = core + a, busy = S.jobs.filter(j => j.run).length; return {total, busy, core, angels:a, free:Math.max(0, total - busy), avail:S.offer.ids.length}; },
  drink:() => isNight() && S.beer > 0 ? {what:'beer', left:Math.round(S.beer)} : {what:'mate', left:Math.round(S.mate)},
  need() {
    const N = Object.keys(D.SPOTS).length, sw = Object.keys(S.sw), L = [], add = (k, done, extra = '', o = {}) => L.push({k, done, text:C.FIRST[k] + extra, ...o}), todo = f => Object.values(D.SPOTS).find(s => Q.isOpen(s.hall) && f(s)), id = s => s ? {spot:s.id} : {};
    if (S.phase === 'build') {
      const cs = Object.keys(S.cores).length, ps = Object.keys(S.paths).length, us = Object.values(S.ups).filter(u => u.up).length;
      add('fritz', S.fb > 0, '', {go:'core'}); add('cores', cs === 4, ` (${cs}/4)`, {go:'core'}); add('paths', ps === 3, ` (${ps}/3)`, {go:'core'}); add('evpn', !!S.evpn, '', {go:'core'}); add('bgp', us >= 2, ` (${us}/5)`, {go:'core'});
      add('shift', S.stats.shifts > 0, '', {go:'angels'}); add('services', Object.keys(D.SVCS).every(k => S.svc[k]), '', {go:'core'});
      add('switch', sw.length === N, ` (${sw.length}/${N})`, id(todo(s => !S.sw[s.id]))); const on = sw.filter(Q.online).length;
      add('uplink', on === N, ` (${on}/${N} online)`, id(todo(s => S.sw[s.id] && !Q.online(s.id) && !S.jobs.some(j => j.spot === s.id))));
      const ap = sw.reduce((a, x) => a + S.sw[x].ap, 0), apn = Object.values(D.SPOTS).reduce((a, s) => a + s.ap, 0); add('aps', ap >= apn, ` (${ap}/${apn})`, id(todo(s => S.sw[s.id] && S.sw[s.id].ap < s.ap && !S.jobs.some(j => j.kind === 'ap' && j.spot === s.id))));
      const hd = sw.filter(x => S.sw[x].hard).length; add('harden', sw.length > 0 && hd === sw.length, ` (${hd}/${sw.length})`, id(todo(s => S.sw[s.id] && !S.sw[s.id].hard && D.MODELS[S.sw[s.id].model].hard && !S.jobs.some(j => j.kind === 'harden' && j.spot === s.id))));
      add('tickets', !S.tickets.some(t => t.state === 'open'), '', {go:'tix'});
    } else if (S.phase === 'event') {
      const bad = Object.values(D.SPOTS).map(s => ({s, v:Q.quality(s.id) * (R.cov[s.id] || 0)})).filter(x => x.v < .85).sort((a, b) => a.v - b.v).slice(0, 6);
      for (const {s} of bad) L.push({k:'fix-' + s.id, done:false, text:`${s.n}: ${Q.why(s.id) || 'Not at its best.'}`, spot:s.id}); if (!bad.length) L.push({k:'calm', done:true, text:'Everything is up. Do not say it out loud.'});
    } else if (S.phase === 'tear') {
      add('tear', Q.gear().out === 0); if (S.dep.wait) L.push({k:'sort', done:false, text:`The storage hall: ${S.dep.wait} pieces to count and sort`}); for (const h in D.HALLS) { const ss = Object.keys(S.sw).filter(x => D.SPOTS[x].hall === h); if (!ss.length) continue; const k = ss.map(x => D.SPOTS[x].keep || 0).filter(x => x > S.t); L.push({k:'strip-' + h, done:false, text:`${hallN(h)}: ${ss.length} ${ss.length > 1 ? 'switches' : 'switch'} to pack${k.length ? `, one is needed until ${clockOf(Math.max(...k))}` : ''}`, hall:h, spot:ss[0]}); }
    }
    return L;
  },
  gear() { const sw = Object.values(S.sw), out = sw.length + sw.reduce((a, w) => a + w.ap + (w.inj || 0), 0) + S.links.length + S.links.filter(l => l.via === 'drum').length + ['cw', 'ce'].filter(c => S.cores[c]).length; return {out, packed:S.stats.packed, total:out + S.stats.packed}; },
  score() {
    const s = S.stats, h = S.shirts, net = s.moodN ? s.moodSum / s.moodN : 0, given = h ? Object.keys(h.given).length : 0, tk = s.solved + s.missed ? s.solved / (s.solved + s.missed) : 0, g = Q.gear(), back = g.total ? (g.packed * .6 + Math.min(S.dep.ok, g.packed) * .4) / g.total : 0, drink = s.work ? 1 - s.thirsty / s.work : 1;
    const rows = [{n:'The network during the event', v:Math.round(clampN((net - .66) / .31, 0, 1) * 40), max:40, note:`${Math.round(net * 100)} % of what people needed`}, {n:'Tickets', v:Math.round(clampN((tk - .4) / .56, 0, 1) * 20), max:20, note:`${s.solved} solved, ${s.missed} missed`}, {n:'Mood', v:Math.round(S.mood * .1), max:10, note:`${Math.round(S.mood)} of 100 at the end`},
      {n:'Gear back on the truck', v:Math.round(back * 10), max:10, note:g.out ? `${g.out} pieces stayed behind` : uncounted() + S.dep.wait ? `All there, but ${uncounted() + S.dep.wait} pieces were never counted` : 'Everything came home, counted and in the right box'}, {n:'Fed and watered', v:Math.round(clampN(1 - (s.mateDry + s.foodDry) / 40, 0, 1) * 6 + clampN(drink, 0, 1) * 4), max:10, note:s.mateDry + s.foodDry > 1 ? `${Math.round(s.mateDry)} hours without mate, ${Math.round(s.foodDry)} without food` : 'Nobody went thirsty or hungry'},
      {n:'Angel shirts', v:h ? Math.round(clampN(given / 14, 0, 1) * 6 + (h.base ? given / h.base : 0) * 4) : 0, max:10, note:h ? `${given} handed out${h.queue.length ? `, ${h.queue.length} still waiting in line` : ''}` : 'None yet'}], total = rows.reduce((a, r) => a + r.v, 0);
    return {total, grade:(C.REVIEW.grades.find(g => total >= g.min) || {}).name || '', rows};
  },
};

/* ---------------- jobs ---------------- */
const CALM = ['inc', 'chore', 'pull', 'strip', 'desk', 'sort', 'strap'];
const NETBOGGED = ['place', 'swap', 'link', 'harden', 'trace', 'patch', 'tag', 'ap'];
function job(kind, label, dur, o = {}) { const j = {id:nid('j'), kind, label, dur:dur *= CALM.includes(kind) ? 1 : D.WORK, left:dur, run:false, ...o}; if (NETBOGGED.includes(kind)) j.nb = D.NETBOG[Math.min(2, R.live.netbog || 0)]; S.jobs.push(j); schedule(); return j; }
const ready = j => !j.spot || ['place', 'swap', 'inc', 'chore', 'strip', 'desk'].includes(j.kind) || !!(S.sw[j.spot] && S.sw[j.spot].built);
/* the first real way out ends its shift: the box goes, its four cables move over to the router, with real optics where we have some */
function fritzBye() {
  if (S.fb !== 1 || !R.out) return; S.fb = 2; S.flags.fritz_gone = 1; S.nextVisit = Math.min(S.nextVisit, S.t + .3);
  for (const l of S.links) if (l.fb) { delete l.fb; if (l.speed === 1 && model(l.a).up >= 10 && Q.left('o10') > 0) l.speed = 10; }
  calc(); say(`Core West has a real way out. The Fritten!Box is unplugged and its cables move over to the router.${S.svc.dhcp && S.svc.dns ? '' : ' It also was our DHCP and DNS, so those are on us now.'}`, S.svc.dhcp && S.svc.dns ? 'good' : 'info'); }
function after() { calc(); fritzBye(); schedule(); stickers(); vlanCheck(); saveSoon(); emit('change'); return ok(); }
const dropLink = l => { S.links = S.links.filter(x => x !== l); const p = S.pairs.find(p => p.used === l.id); if (p) p.used = null; for (const i of S.inc) if (i.state === 'open' && ['cut', 'phantom', 'squirrel'].includes(i.type) && i.link === l.id) fixInc(i, true); };
function dropSwitch(id) { for (const l of S.links.filter(l => l.a === id || l.b === id)) dropLink(l); for (const j of [...S.jobs]) if (j.spot === id || (j.kind === 'link' && j.b === id)) unjob(j); const w = S.sw[id]; if (w && w.dead && S.phase !== 'tear') S.adj[w.model] = (S.adj[w.model] || 0) - 1; delete S.sw[id];   // a dead one does not go back on the shelf alive
  for (const i of S.inc) if (i.state === 'open' && i.type === 'apgone' && i.spot === id) S.adj.ap = (S.adj.ap || 0) + i.n;
  for (const i of S.inc) if (i.state === 'open' && i.spot === id && ['loop','rogue','ra','hog','pixel','swdead','apgone'].includes(i.type)) fixInc(i, true); }
function unjob(j) { S.jobs = S.jobs.filter(x => x !== j); const p = S.pairs.find(p => p.used === j.id); if (p) p.used = null; if (j.ticket) { const t = S.tickets.find(t => t.id === j.ticket); if (t && t.state === 'work') t.state = 'open'; } }

const FIN = {
  fritz() { S.fb = 1; S.flags.fritz_on = 1; say('The Fritten!Box blinks, thinks, and is online: 250 Mbit/s for everybody.', 'good'); },
  evpn() { S.evpn = 1; say('EVPN is up. VLANs now travel from core to core, and every Purr picks up the ones it needs.', 'good'); vlanCheck(); },
  core(j) { S.cores[j.arg] = 1; say(`${D.CORES[j.arg].n} is up.`, 'good'); },
  path(j) { S.paths[j.arg] = 1; say(`${D.PATHS[j.arg].n}: light on both ends.`, 'good'); },
  bgp(j) { S.ups[j.arg] = {up:true, w:1, down:false}; say(`BGP session with ${D.UPS[j.arg].n} is established.`, 'good'); },
  svc(j) { S.svc[j.arg] = (S.svc[j.arg] || 0) + 1; say(`${D.SVCS[j.arg].n} is running${S.svc[j.arg] > 1 ? ', twice' : ''}.`, 'good'); mayBreak(D.SVCS[j.arg].n, .35, j.arg); if (j.arg === 'dns' && S.svc.dns > 1) for (const i of S.inc) if (i.state === 'open' && i.type === 'dnsload') fixInc(i); },
  place(j) { const w = S.sw[j.spot]; w.built = true; w.boot = S.t + (D.MODELS[w.model].slow ? .8 : .2); },
  swap(j) { const w = S.sw[j.spot], m = D.MODELS[j.model]; if (w.dead) S.adj[w.model] = (S.adj[w.model] || 0) - 1; w.model = j.model; w.dead = false; w.hard = false; w.vl = w.vl.slice(0, m.vl); w.boot = S.t + (m.slow ? .8 : .2); w.on = false;
    w.ap = Math.min(w.ap, m.ports - 1); w.inj = m.poe ? 0 : feeder(D.SPOTS[j.spot].hall, 1) ? Math.min(w.ap, w.inj || 0) : Math.min(w.ap, Math.max(0, Q.left('inj') + (w.inj || 0))); if (!m.poe && !feeder(D.SPOTS[j.spot].hall, 1)) w.ap = w.inj; for (const l of [...S.links]) if ((l.a === j.spot || l.b === j.spot) && l.speed > m.up) dropLink(l);
    for (const i of S.inc) if (i.state === 'open' && i.type === 'swdead' && i.spot === j.spot) fixInc(i); say(`${spotN(j.spot)} now has a ${m.n}. Harden it again.`, 'good'); },
  link(j) {
    const p = j.pair && S.pairs.find(p => p.id === j.pair);
    if (p) { p.used = null; reveal(p); const goes = h => h && !D.CORES[j.b] && [h, D.SPOTS[j.spot].hall].every(x => x === p.hall || x === p.other);
      if (p.st === 'dead' || (p.st === 'other' && !goes((D.SPOTS[j.b] || {}).hall))) { say(p.st === 'dead' ? vary('pair', p.id) : `Pair ${p.id} does not go to ${spotN(j.b)}. It ends in ${hallN(p.other)}.`, 'bad'); return; }
      if (p.st === 'dirty' && j.speed > 10) { say(`Pair ${p.id} is dirty: no link at ${j.speed}G. Clean it, or use 10G.`, 'bad'); return; } }
    if (!j.mine && beerSlip(j)) return;
    if (!S.sw[j.spot] || (!D.CORES[j.b] && !S.sw[j.b])) return;
    if (j.speed > model(j.spot).up || !D.CORES[j.b] && j.speed > model(j.b).up) { say(`The switch was swapped meanwhile and cannot do ${j.speed}G. No link at ${spotN(j.spot)}.`, 'bad'); return; }
    for (const l of S.links.filter(l => l.a === j.spot && !!l.backup === !!j.backup)) dropLink(l);
    const l = {id:nid('l'), a:j.spot, b:j.b, speed:j.speed, via:j.via, backup:!!j.backup, down:false, ...(onFritz(j.b) ? {fb:1} : {})}; if (p) { l.pair = p.id; p.used = l.id; } S.links.push(l); if (S.phase === 'tear') S.stats.packed = Math.max(0, S.stats.packed - (l.via === 'drum' ? 2 : 1));
    say(`${spotN(j.spot)} has a ${j.speed}G ${j.backup ? 'backup ' : ''}uplink to ${spotN(j.b)}.`, 'good', true); },
  ap(j) { const w = S.sw[j.spot], m = model(j.spot); w.ap = clampN(w.ap + j.add, 0, m.ports - 1); if (m.poe) w.inj = 0; else if (feeder(D.SPOTS[j.spot].hall, 1)) w.inj = Math.min(w.ap, w.inj || 0); else { const old = clampN(w.ap - j.add, 0, m.ports - 1), more = clampN(w.ap - old, 0, Q.left('inj')); if (j.add > 0) w.ap = old + more; w.inj = Math.min(w.ap, (w.inj || 0) + (j.add > 0 ? more : 0)); } if (j.ticket) { S.ax[j.spot] = (S.ax[j.spot] || 0) + j.add; doneT(j.ticket); } },
  harden(j) { S.sw[j.spot].hard = true; },
  trace(j) { const p = S.pairs.find(p => p.id === j.arg); reveal(p); S.stats.traced++; say(`Pair ${p.id}: ${({ok:'clean light, the sticker is right', dirty:'light, but dirty', dead:'dead', other:`really goes to ${hallN(p.other)}`})[p.st]}.`, p.st === 'ok' ? 'good' : 'info'); },
  clean(j) { const p = S.pairs.find(p => p.id === j.arg); if (p.st === 'dirty') p.st = p._t = 'ok'; say(`Pair ${p.id} is clean now.`, 'good', true); },
  patch(j) { if (!j.mine && beerSlip(j)) return; if (j.ten) S.tp[j.spot] = (S.tp[j.spot] || 0) + j.n; else S.px[j.spot] = (S.px[j.spot] || 0) + j.n; if (j.load) S.loads.push({spot:j.spot, g:j.load, until:D.CLOSE}); doneT(j.ticket); },
  tag(j) { const v = S.vlans[j.vid]; for (const s of v.spots) if (Q.online(s)) for (const c of Q.chain(s)) addTag(c, +j.vid); },
  desk() { say(vary('desk'), 'good', true); },
  chore(j) { if (j.deploy) { say(`Deployed: ${j.deploy}.`, 'good'); mayBreak(j.deploy, .6); } },
  inc(j) { const i = S.inc.find(i => i.id === j.inc); if (i && i.state === 'open') finishAct(i, j.k); },
  pull(j) { packed(j.spot); dropSwitch(j.spot); },
  strip(j) { for (const id of Object.keys(S.sw).filter(x => D.SPOTS[x].hall === j.arg && !((D.SPOTS[x].keep || 0) > S.t))) { packed(id); dropSwitch(id); } for (const c in D.CORE_HALLS) if (D.CORE_HALLS[c][0] === j.arg && S.cores[c] && !S.links.some(l => l.b === c)) { delete S.cores[c]; S.stats.packed++; } say(vary('packed', hallN(j.arg)), 'good'); },
};
const packed = id => { const w = S.sw[id]; if (S.phase !== 'tear' || !w) return; S.stats.packed += 1 + w.ap + (w.inj || 0) + S.links.filter(l => l.a === id || l.b === id).reduce((a, l) => a + (l.via === 'drum' ? 2 : 1), 0); };
const addTag = (id, vid) => { const w = S.sw[id], m = model(id); if (w && !w.vl.includes(vid) && w.vl.length < m.vl) { w.vl.push(vid); return true; } return !!w && w.vl.includes(vid); };
const reveal = p => { if (p.st === '?') { p.st = p._t; if (p._t === 'other') p.other = p._o; } };
function beerSlip(j) { if (!isNight() || S.beer <= 0 || !S.angels.length || rnd() > .07) return false; const k = {...j, id:nid('j'), left:.5, dur:.5, run:false}; if (k.pair) { const p = S.pairs.find(p => p.id === k.pair); if (p) p.used = k.id; } S.jobs.push(k); say(`Beer o’clock: ${j.label.toLowerCase()} went into the wrong port. Half an hour more.`, 'info'); return true; }

/* ---------------- tickets ---------------- */
const tplOf = t => C.TICKETS.find(x => x.id === t.tpl);
function openTicket(tpl) {
  const c = C.TICKETS.find(x => x.id === tpl); if (!c) return; const t = {id:nid('t'), tpl, kind:c.kind, team:c.team, title:c.title, text:c.text, spots:c.spots || [], n:c.n, start:S.t, hrs:c.hrs, due:S.t + c.hrs, state:'open'};
  if (c.opts) t.opts = c.opts.map(o => ({label:o.label, sub:o.sub})); if (c.vlan) { t.vid = c.vlan.id; S.vlans[c.vlan.id] = {name:c.vlan.name, team:c.team, spots:c.spots}; }
  S.tickets.push(t); S.last = S.t; halt(); emit('ticket', t);
}
function doneT(id) { const t = S.tickets.find(t => t.id === id); if (!t || t.state === 'done' || t.state === 'missed') return; const c = tplOf(t); t.state = 'done'; S.stats.solved++; mood(1.2); say(`${t.team}: ${c.done}`, 'good'); }
function vlanCheck() { for (const t of S.tickets) if (t.kind === 'vlan' && t.state === 'open' && Q.vlanOk(t.vid).ok) doneT(t.id); }
function applyFx(x, spot, auto, why) { x = x || {};
  if (x.mood) mood(x.mood); if (x.vou) S.vou = Math.max(0, S.vou + x.vou); for (const k of ['mate', 'beer']) if (x[k]) S[k] = Math.max(0, S[k] + x[k]);
  if (x.stock) for (const k in x.stock) S.adj[k] = (S.adj[k] || 0) + Math.max(x.stock[k], -Q.left(k)); if (x.load) S.loads.push({spot:x.load[0], g:x.load[1], until:S.t + x.load[2]}); if (x.angels) addAngels(x.angels); if (x.energy) S.me.energy = clampN(S.me.energy + x.energy, 0, 100); for (const f of x.set || []) S.flags[f] = 1; if (x.sticker) stick(x.sticker);
  if (x.hours || x.deploy) job('chore', x.deploy ? `Deploy ${x.deploy}` : why ? `A favour: ${why}` : 'A favour that takes a while', x.hours || 1.5, x.deploy ? {deploy:x.deploy} : {});
  if (x.mini) { if (auto) applyFx(x.win, spot, 1); else playNow(x.mini, {kind:'fx', win:x.win || {}, lose:x.lose || {}, spot:spot || null, title:why || ''}); }
}

/* ---------------- incidents ---------------- */
const fixInc = (i, quiet) => { i.state = 'fixed'; i.end = S.t; S.stats.fixed++; S.loads = S.loads.filter(l => l.inc !== i.id); for (const j of [...S.jobs]) if (j.inc === i.id) S.jobs = S.jobs.filter(x => x !== j); if (!quiet) say(i.done = C.AGAIN['f_' + i.type] ? vary('f_' + i.type) : INCT(i.type).fixed, 'good'); if (i.type === 'ddos') S.ddos = null; };
const mac = () => Array.from({length:6}, () => Math.floor(rnd() * 256).toString(16).padStart(2, '0')).join(':'), fmt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ' ');
const DESC = ['table 12', 'printer, do not touch', 'speaker desk', 'badge station', 'soldering corner', 'spare', 'camera', 'info screen', 'table 7', 'unlabelled', 'tea kettle?', 'monitor wall', 'workshop table'];
function puzzle(type, who) {
  const d = shuf(DESC), rows = []; let q, cols, bad, port = shuf(Array.from({length:46}, (_, i) => i + 1));
  if (type === 'loop') { q = 'Two ports see the same storm? One cable. Which port do we shut?'; cols = ['port', 'broadcast/s', 'MAC moves/s', 'description']; for (let i = 0; i < 5; i++) rows.push(['ge-0/0/' + port[i], fmt(between(800000, 1000000)), fmt(between(0, 3)), d[i]]); bad = ['ge-0/0/' + port[9], fmt(between(800000, 1000000)), fmt(between(20000, 60000)), d[9]]; }
  if (type === 'rogue') { q = 'Who is answering that should not? Our server is 151.217.0.2.'; cols = ['time', 'server', 'offers', 'from MAC']; const good = mac(); for (let i = 0; i < 4; i++) rows.push([`+${i}.${Math.floor(rnd() * 9)}s`, '151.217.0.2', `151.217.${port[i]}.${port[i + 5]}`, good]); bad = ['+0.0s', pick1(['192.168.0.1', '192.168.178.1', '10.0.0.138']), '192.168.0.' + port[20], mac()]; }
  if (type === 'ra') { q = 'One of these routers is not ours. Ours use the virtual address fe80::1.'; cols = ['source', 'prefix', 'lifetime', 'from MAC']; const v = '00:00:5e:00:02:01'; for (let i = 0; i < 3; i++) rows.push(['fe80::1', `2001:db8:40c3:${port[i]}::/64`, '1800 s', v]); bad = [`fe80::${mac().slice(0, 5).replace(':', '')}`, 'fd00:bad:cafe::/64', '1800 s', mac()]; }
  if (type === 'hog' || type === 'pixel') { q = 'Who fills the uplink?'; cols = ['port', 'in Gbit/s', 'out Gbit/s', 'description']; for (let i = 0; i < 5; i++) rows.push(['ge-0/0/' + port[i], between(.01, .3).toFixed(2), between(.01, .5).toFixed(2), d[i]]); bad = ['ge-0/0/' + port[9], type === 'pixel' ? '0.98' : between(.1, .3).toFixed(2), type === 'pixel' ? '0.41' : '0.99', d[9]]; }
  if (type === 'scan') { q = 'Whose connections fill the table?'; cols = ['client', 'open states', 'targets', 'device']; for (let i = 0; i < 5; i++) rows.push([`151.217.${port[i]}.${port[i + 6]}`, fmt(between(20, 400)), fmt(between(3, 90)), d[i]]); bad = [`151.217.${port[12]}.${port[13]}`, fmt(between(700000, 990000)), fmt(between(700000, 990000)), d[9]]; }
  if (type === 'dnsload') { q = 'One client asks far too much. Which one gets a rate limit?'; cols = ['client', 'queries/s', 'NXDOMAIN', 'asks for']; const n = ['media.ccc.de', 'updates', 'ntp', 'the weather', 'cat pictures']; for (let i = 0; i < 5; i++) rows.push([`151.217.${port[i]}.${port[i + 6]}`, fmt(between(2, 60)), fmt(between(0, 6)) + ' %', n[i]]); bad = [`151.217.${port[12]}.${port[13]}`, fmt(between(30000, 80000)), '99 %', 'random letters']; }
  const at = Math.floor(rnd() * (rows.length + 1)); rows.splice(at, 0, bad); return {p:{q, cols, rows}, bad:at};
}
function openInc(type) {
  if (type === 'pulled') return openPull(); if (!C.INC[type]) return openGen(type);
  const on = Object.keys(S.sw).filter(x => Q.online(x)), soft = on.filter(x => !S.sw[x].hard), free = on.filter(x => !S.inc.some(i => i.state === 'open' && i.spot === x));
  const i = {id:nid('i'), type, start:S.t, state:'open', known:!!S.svc.mon, acts:[], aff:[]}, x = {}; let life = 7;
  const at = id => { i.spot = id; i.hall = D.SPOTS[id].hall; x.spot = spotN(id); x.hall = hallN(i.hall); }, act = (k, label, sub) => i.acts.push({k, label, sub}), pz = t => { const z = puzzle(t); i.puzzle = z.p; i._bad = z.bad; };
  if (!on.length && type !== 'flight') return;
  if (type === 'loop') {
    S.stats.loops++; const id = pick1(on); if (!S.sw[id].hard && rnd() < .4 && S.angels.some(a => who(a.id).trait === 'thorough')) { say(`${who(S.angels.find(a => who(a.id).trait === 'thorough').id).n} saw the loop at ${spotN(id)} before it was one, and simply took the cable away.`, 'good'); return; } if (S.sw[id].hard) { say(`Someone plugged a loop at ${spotN(id)}. Loop protection shut the port. Nobody noticed.`, 'good'); return; }
    at(id); const vl = S.sw[id].vl; i.aff = on.filter(o => Q.chain(o).includes(id) || S.sw[o].vl.some(v => vl.includes(v))); x.n = i.aff.length; pz('loop'); act('off', 'Switch the whole switch off and on', 'Everybody there drops for an hour');
  } else if (type === 'rogue' || type === 'ra') {
    const id = pick1(on); if (S.sw[id].hard) { say(type === 'ra' ? `Router advertisements from a laptop at ${spotN(id)}: dropped by RA guard.` : `A rogue DHCP server at ${spotN(id)}: DHCP snooping ate its offers.`, 'good'); return; }
    at(id); x.who = pick1(C.ROGUES); i.aff = on.filter(o => D.SPOTS[o].hall === i.hall); pz(type); act('walk', 'Send an angel to walk the tables', '1.5 hours of looking under things');
  } else if (type === 'hog' || type === 'pixel') {
    if (!free.length) return; const id = pick1(free); at(id); x.who = pick1(C.HOGS); const l = linkById(Q.path(id)[0]); S.loads.push({spot:id, g:Math.min(l.speed * .9, type === 'pixel' ? 34 : 14), until:S.t + 7, inc:i.id}); pz(type); act('talk', 'Go and talk to them', '1 hour, friendly'); act('yolo', 'Offer them a place in the YOLOCOLO', '2 hours of carrying, everybody is happy');
  } else if (type === 'power') { at(pick1(on)); i.aff = Object.keys(S.sw).filter(o => D.SPOTS[o].hall === i.hall); for (const o of i.aff) { S.sw[o].on = false; S.sw[o].boot = S.t + 5; } act('fuse', 'Find the fuse and the kettle', '1 hour'); life = 5; }
  else if (type === 'cut') { const ls = S.links.filter(l => l.via !== 'local' && !l.down); if (!ls.length) return; const l = pick1(ls); l.down = true; i.link = l.id; at(l.a); x.link = `${spotN(l.a)} to ${spotN(l.b)}`; x.who = pick1(['a forklift', 'a catering cart', 'a stage riser on wheels']); act('splice', 'Splice it', '2 hours of steady hands'); life = 99; }
  else if (type === 'swdead') { if (!free.length) return; const id = pick1(free); at(id); S.sw[id].dead = true; x.nick = nickOf(id); act('swap', 'Send the same model as a stand-in', '1.5 hours, if one is left'); life = 99; }
  else if (type === 'upstream') { const us = Object.keys(S.ups).filter(u => S.ups[u].up && !S.ups[u].down); if (!us.length) return; i.up = pick1(us); S.ups[i.up].down = true; x.who = D.UPS[i.up].n; act('call', 'Call them', '1 hour in a queue with music'); life = 6; }
  else if (type === 'wave') { if (!pathUp('ceber')) return; S.paths.ceber = 'down'; i.link = 'ceber'; act('call', 'Call the carrier', '1.5 hours in a queue with worse music'); life = 7; }
  else if (type === 'ddos') { const id = pick1(on); at(id); x.n = 90; S.ddos = {g:90, until:S.t + 6}; act('hole', 'Blackhole the target', `Instant, but ${spotN(id)} is dark for 2 hours`); act('scrub', 'Ask the upstreams to filter', '1.5 hours, nobody goes dark'); }
  else if (type === 'pings') { for (const id of shuf(on).slice(0, 8)) S.loads.push({spot:id, g:1.5, until:S.t + 6, inc:i.id}); act('limit', 'Rate limit it per /64', 'Instant, and exactly how the canvas does it too'); act('join', 'Write a one-liner and join in', '1 hour with fping. The NOC logo needs 4 096 pixels'); life = 6; }
  else if (type === 'scan') { x.who = pick1(['A research project', 'A very curious table', 'Somebody with a new tool']); pz('scan'); act('limit', 'Limit states per client', 'Instant, for everyone'); }
  else if (type === 'vrouter') { act('solo', 'Switch one of the two off', 'Instant. For redundancy'); act('boot', 'Reboot it and be patient', 'Half an hour'); }
  else if (type === 'notrouter') { act('bit', 'Set the router bit everywhere by hand', '1 hour, on every single device'); }
  else if (type === 'squirrel') {
    if (S.flags.byte) { S.adj.o10 = (S.adj.o10 || 0) + 1; say('Byte the squirrel comes by and puts a pair of 10G optics on your desk. We do not ask. It would not tell.', 'good'); return; }
    const ls = S.links.filter(l => !l.down && !l.armor && l.speed > 1), hi = ls.filter(l => l.speed > 10), n = S.stats.squirrel = (S.stats.squirrel || 0) + 1; if (!ls.length) return; const l = pick1(n > 3 && hi.length ? hi : ls); l.down = true; i.link = l.id; at(l.a); x.n = n - 1; x.link = `${spotN(l.a)} to ${spotN(l.b)}`;
    act('splice', 'Splice it', '2 hours, with an audience in the ceiling'); act('nut', 'Offer it a snack instead', `1 food voucher and 1 hour. Trust: ${S.stats.nuts || 0} of 3`); act('chili', 'Splice it and add chili sauce', '3 hours. It never touches that one again'); life = 99; }
  else if (type === 'phantom') { const ls = S.links.filter(l => l.speed === 10 && !l.down); if (!ls.length) return; const l = pick1(ls); l.down = true; i.link = l.id; at(l.a); act('stack', 'Put another switch in between', '1 hour. Do not ask why it works'); life = 99; }
  else if (type === 'counter') { act('count', 'Count from a bigger table', 'Half an hour. Harmless, but it hurts to look at'); life = 40; }
  else if (type === 'flight') { S.adj.srv = (S.adj.srv || 0) - 2; act('fetch', 'Call the people who always help', '2 hours, and they come right over'); life = 30; i.known = true; }
  else if (type === 'yolofull') { if (!on.includes('yol')) return; at('yol'); const l = linkById(Q.path('yol')[0]); S.loads.push({spot:'yol', g:l.speed * .85, until:S.t + 5, inc:i.id}); act('local', 'Ask them to mirror inside the building', '1 hour, with compliments on the graph'); act('photo', 'Join the photo', 'Instant. It goes on a while longer, but you look great'); life = 5; }
  else if (type === 'dnsload') { if (!S.svc.dns) return; x.n = '40 000'; pz('dnsload'); if (S.svc.dns < 2) act('copy', 'Start a second DNS server', 'Needs a free server slot'); }
  else if (type === 'pool') { if (!S.svc.dhcp) return; act('lease', 'Shorter leases', 'Instant. Phones chat more, nobody minds'); act('more', 'Find more addresses', '1 hour, solves it for good'); }
  else if (type === 'apgone') { const c = on.filter(o => S.sw[o].ap > 2); if (!c.length) return; const id = pick1(c); at(id); i.n = x.n = 1 + Math.floor(rnd() * 2); S.sw[id].ap -= i.n; S.sw[id].inj = Math.min(S.sw[id].inj || 0, S.sw[id].ap); S.adj.ap = (S.adj.ap || 0) - i.n; act('look', 'Go looking for them', '1.5 hours'); life = 99; }
  i.until = S.t + life; i.title = type === 'squirrel' ? C.INC.squirrel.titles[Math.min(4, x.n)] : C.INC[type].title; if (C.INC[type].real) i.real = C.INC[type].real; i.text = C.INC[type].text(x); retell(i, x); S.inc.push(i); if (i.known) announce(i);
}
/* Every rollout may take something else down with it: a service copy, or the config of a switch. */
/* the same accident, told another way (C.INC_MORE) */
function retell(i, x) { const alt = C.INC_MORE[i.type], v = alt ? turn1('i_' + i.type, alt.length + 1) : 0; if (!v) return; i.title = alt[v - 1].title; const s = alt[v - 1].text(x); i.text = s[0].toUpperCase() + s.slice(1); }
function mayBreak(what, p, self) {
  if (rnd() > p) return; const ks = Object.keys(S.svc).filter(k => k !== self && R.live[k]), sw = Object.keys(S.sw).filter(Q.online);
  const i = {id:nid('i'), type:'deploy', start:S.t, until:S.t + 9, state:'open', known:!!S.svc.mon, aff:[], acts:[{k:'back', label:'Roll it back', sub:'Half an hour, it comes back later'}, {k:'debug', label:'Find out why', sub:'1.5 hours, fixed for good'}]};
  let hit; if (ks.length && (!sw.length || rnd() < .7)) { i.svc = pick1(ks); hit = D.SVCS[i.svc].n; } else if (sw.length) { const id = pick1(sw); i.spot = id; i.hall = D.SPOTS[id].hall; S.sw[id].on = false; S.sw[id].boot = S.t + 9; hit = `The switch at ${spotN(id)}`; } else return;
  i.title = C.INC.deploy.title; i.text = C.INC.deploy.text({who:what, link:hit}); retell(i, {who:what, link:hit}); i.what = what; S.inc.push(i); S.stats.broke = (S.stats.broke || 0) + 1; calc(); if (i.known) announce(i);
}
const announce = i => { i.known = true; S.last = S.t; say((i.title + (i.spot ? ': ' + spotN(i.spot) : '') + '.').replace(/([.?!]”?)\.$/, '$1'), 'bad', true); wake(['loop', 'power', 'swdead', 'ddos', 'upstream', 'dnsload', 'wave'].includes(i.type) || i.gen && i.aff.length > 3, `${i.title}.`); emit('incident', i); };
function finishAct(i, k) {
  if (i.gen) return k === 'late' || k === 'end' ? fixInc(i, k === 'late') : endGen(i, k);
  if (k === 'swap') { const w = S.sw[i.spot]; if (w && w.dead) FIN.swap({spot:i.spot, model:w.model}); return; }
  if (i.type === 'power') for (const o of i.aff) if (S.sw[o]) S.sw[o].boot = S.t + (D.MODELS[S.sw[o].model].slow ? .8 : .2);
  if (i.type === 'deploy') { if (i.spot && S.sw[i.spot]) S.sw[i.spot].boot = S.t + .1; if (k === 'back' && S.phase !== 'tear') { fixInc(i); if (rnd() < .5) job('chore', `Deploy ${i.what}, second try`, 1, {deploy:i.what}); return; } }
  if (k === 'join') mood(5); if (i.type === 'flight') S.adj.srv = (S.adj.srv || 0) + 2;
  if (i.type === 'squirrel') byteDone(i, k); if (i.type === 'pulled') pullDone(i, k);
  if (['cut', 'phantom', 'squirrel'].includes(i.type)) { const l = linkById(i.link); if (l) l.down = false; } if (i.type === 'upstream' && S.ups[i.up]) S.ups[i.up].down = false; if (i.type === 'wave') S.paths.ceber = 1;
  if (i.type === 'apgone') { S.adj.ap = (S.adj.ap || 0) + i.n; const w = S.sw[i.spot]; if (w) { w.ap = Math.min(w.ap + i.n, model(i.spot).ports - 1); if (!model(i.spot).poe && !feeder(D.SPOTS[i.spot].hall, 1)) { w.inj = Math.min(w.ap, w.inj + Q.left('inj')); w.ap = w.inj; } } } if (k === 'yolo') { mood(1); if (S.sw.yol) S.loads.push({spot:'yol', g:3, until:S.t + 10}); }
  fixInc(i);
}

/* ---------------- actions ---------------- */
const need1 = (cond, msg) => cond ? null : no(msg), live = () => S.phase === 'over' ? no('The congress is over. Start a new one.') : null;
const switchHere = id => !D.SPOTS[id] ? no('No such place.') : !S.sw[id] ? no('Put a switch there first.') : S.sw[id].dead ? no('They have fainted. Send a stand-in first.') : null;
const ACT = {
  speed(n) { S.speed = [0, 1, 2, 4].includes(n) ? n : 1; if (!S.speed) S.skip = 0; emit('change'); return ok(); },
  reset(seed) { newGame(seed ?? ((typeof Date !== 'undefined' ? Date.now() : 1) & 0x7fffffff)); save(); emit('change'); return ok(); },
  /* one angel by name, or a number of them: then Heaven picks, the useful ones first */
  shift(x) { const e = live(); if (e) return e; let ids = [];
    if (S.offer.ids.includes(x)) ids = [x]; else { const n = Math.floor(+x), need = {}; if (!(n > 0)) return no('They are not on the list any more.'); for (const j of S.jobs) if (!j.run) need[skillOf(j)] = (need[skillOf(j)] || 0) + 1; ids = [...S.offer.ids].sort((a, b) => (need[who(b).skill] || 0) - (need[who(a).skill] || 0) || fee(a) - fee(b)).slice(0, n); }
    if (!ids.length) return no('Heaven has nobody free right now.'); const cost = ids.reduce((a, i) => a + fee(i), 0); if (S.vou < cost) return no(`Only ${S.vou} food vouchers left. Angels do not work hungry.`);
    S.vou -= cost; S.stats.shifts += ids.length; for (const i of ids) { join(i); say(`${who(i).n}: ${angelSays(i, 'hi')}`, 'good', ids.length > 1); } return after(); },
  fritz() { const e = live() || need1(S.fb !== 2, 'It has done its duty. Let it sleep.') || need1(!S.fb && !countJobs('fritz'), 'It is plugged in, or about to be.') || need1(S.phase !== 'tear', 'Too late to build.'); if (e) return e; job('fritz', 'Plug in the Fritten!Box', D.FRITZ.asks); return after(); },
  evpn() { const e = live() || need1(!S.evpn && !countJobs('evpn'), 'That is running, or somebody is on it.') || need1(S.cores.cw && S.cores.ce && S.paths.cwce, 'Needs both cores and the ring between them.') || need1(S.phase !== 'tear', 'Too late to build.'); if (e) return e; job('evpn', 'Configure EVPN between the cores', D.EVPN.asks); return after(); },
  core(id) { const c = D.CORES[id], e = live() || need1(c, 'No such site.') || need1(S.fb, 'First some internet for build-up. Plug in the Fritten!Box.') || need1(!S.cores[id] && !countJobs('core', j => j.arg === id), 'Already there or on its way.') || need1(S.phase !== 'tear', 'Too late to build.'); if (e) return e; job('core', `Install ${c.n}`, c.asks, {arg:id}); return after(); },
  path(id) { const p = D.PATHS[id], e = live() || need1(p, 'No such path.') || need1(!S.paths[id] && !countJobs('path', j => j.arg === id), 'Already lit or being lit.') || need1(S.cores[p.a] && S.cores[p.b], `Needs a router at both ends: ${D.CORES[p.a].n} and ${D.CORES[p.b].n}.`); if (e) return e; job('path', p.n, p.asks, {arg:id}); return after(); },
  bgp(id) { const u = D.UPS[id], e = live() || need1(u, 'No such upstream.') || need1(!S.ups[id] && !countJobs('bgp', j => j.arg === id), 'That session exists already.') || need1(S.cores[u.pop], `Needs the router in ${D.CORES[u.pop].n} first.`); if (e) return e; job('bgp', `BGP with ${u.n}`, 1.5, {arg:id}); return after(); },
  weight(id, w) { const u = D.UPS[id] && S.ups[id]; if (!u) return no('No session yet.'); u.w = clampN(Math.round(+w) || 0, 0, 3); return after(); },
  place(id, m) { const s = D.SPOTS[id], M = D.MODELS[m], e = live() || need1(s && M, 'No such place or switch.') || need1(Q.isOpen(s.hall), `${hallN(s.hall)} is not ours yet.`) || need1(!S.sw[id], 'There is a switch already.') || need1(S.phase !== 'tear', 'We are packing, not building.') || need1(Q.left(m) > 0, 'None of those left in the truck.'); if (e) return e;
    S.sw[id] = {model:m, on:false, built:false, dead:false, hard:false, ap:0, inj:0, vl:[], boot:0}; job('place', `${M.n} to ${s.n}`, m === 'desk' ? .5 : M.slow ? 1.8 : 1.4, {spot:id}); return after(); },
  pull(id) { const w = D.SPOTS[id] && S.sw[id]; if (!w) return no('Nothing to pull here.'); if (!w.built) { dropSwitch(id); return after(); } if (jobsOf(j => j.kind === 'pull' && j.spot === id).length) return no('Already being packed.'); job('pull', `Pack up ${spotN(id)}`, .6 + w.ap * .06, {spot:id}); return after(); },
  swap(id, m) { const w = S.sw[id], M = D.MODELS[m], e = live() || need1(w && M, 'No switch here.') || need1(w.built, 'It is not even in yet.') || need1(w.dead || w.model !== m, 'That is the same model.') || need1(Q.left(m) > 0, 'None of those left in the truck.') || need1(!countJobs('swap', j => j.spot === id), 'Already being swapped.'); if (e) return e; job('swap', `Swap ${spotN(id)} to ${M.n}`, 1.5, {spot:id, model:m}); return after(); },
  ap(id, n, ticket) { const e = live() || switchHere(id); if (e) return e; if (countJobs('ap', j => j.spot === id)) return no('An angel is already on the ladder there.'); const w = S.sw[id], m = model(id); n = clampN(Math.floor(+n) || 0, 0, 40); const add = n - w.ap; if (!add) return no('That is how many hang there now.');
    if (add > 0 && Q.left('ap') < add) return no(Q.left('ap') < 1 ? 'No access points left. Somebody has to give one back first.' : Q.left('ap') === 1 ? 'Only one access point left.' : `Only ${Q.left('ap')} access points left.`); if (add > 0 && m.ports - w.ap - (S.px[id] || 0) - (S.tp[id] || 0) < add) return no('Not enough free ports on that switch.');
    const inj = m.poe || feeder(D.SPOTS[id].hall, 1) ? 0 : add; if (inj > 0 && Q.left('inj') < inj) return no(`No PoE here: put a Purr in this hall or next door. Only ${Math.max(0, Q.left('inj'))} injectors are left.`); job('ap', `${Math.abs(add)} access points ${add > 0 ? 'up' : 'down'} at ${spotN(id)}`, .2 + Math.abs(add) * .16, {spot:id, add, inj, ...(ticket ? {ticket} : {})}); return after(); },
  harden(id) { const e = live() || switchHere(id) || need1(model(id).hard, 'That box has no config at all.') || need1(!S.sw[id].hard && !countJobs('harden', j => j.spot === id), 'Already hardened or in progress.'); if (e) return e; job('harden', `Harden ${spotN(id)}`, .5, {spot:id}); return after(); },
  trace(id) { const p = S.pairs.find(p => p.id === id), e = live() || need1(p, 'No such pair.') || need1(p.st === '?', 'We know that pair already.') || need1(Q.isOpen(p.hall), `${hallN(p.hall)} is not ours yet.`) || need1(!p.used && !countJobs('trace', j => j.arg === id), 'Somebody is on it.'); if (e) return e; job('trace', `Trace pair ${id}`, .7, {arg:id}); return after(); },
  clean(id) { const p = S.pairs.find(p => p.id === id), e = live() || need1(p && p.st === 'dirty', 'Nothing to clean there.') || need1(!countJobs('clean', j => j.arg === id), 'Somebody is on it.'); if (e) return e; job('clean', `Clean pair ${id}`, .7, {arg:id}); return after(); },
  link(id, b, o) { o = o || {}; const e = live() || switchHere(id); if (e) return e; const t = Q.targets(id).find(t => t.b === b), r = t && t.routes.find(r => r.via === o.via && (o.via !== 'pair' || r.pair === o.pair)), sp = +o.speed;
    if (!r) return no('That route is not possible.'); if (!t.speeds.includes(sp) || sp > r.maxSpeed) return no(`That link cannot do ${sp}G.`); if (sp > 1 && Q.left('o' + sp) < 1) return no(`No ${sp}G optics left.`); if (o.via === 'pair' && sp === 1) return no('1G is copper only.'); if (countJobs('link', j => j.spot === id && !!j.backup === !!o.backup)) return no('An uplink for it is already in the works.');
    if (o.backup && !S.links.some(l => l.a === id && !l.backup)) return no('First a normal uplink, then a backup.');
    const j = job('link', `Uplink ${spotN(id)} to ${t.name}`, {local:.5, pair:1, drum:S.flags.byte ? 1 : 3}[o.via], {spot:id, b, via:o.via, speed:sp, backup:!!o.backup, ...(o.via === 'pair' ? {pair:o.pair} : {})}); if (o.via === 'pair') S.pairs.find(p => p.id === o.pair).used = j.id; return after(); },
  unlink(id) { const l = linkById(id); if (!l) return no('No such link.'); if (S.phase === 'tear') S.stats.packed += l.via === 'drum' ? 2 : 1; dropLink(l); return after(); },
  svc(k, d) { const s = D.SVCS[k]; if (!s) return no('No such service.'); if (d < 0) { if (!S.svc[k]) return no('It is not running.'); if (!--S.svc[k]) delete S.svc[k]; return after(); } const e = live() || need1((S.svc[k] || 0) + countJobs('svc', j => j.arg === k) < 2, 'Two copies are enough.') || need1(Q.slots().used + s.slots <= Q.slots().total, 'All server slots are taken.'); if (e) return e; job('svc', `Set up ${s.n}`, s.hrs, {arg:k}); return after(); },
  tag(vid, id, onoff) { vid = +vid; const e = live() || need1(Object.hasOwn(S.vlans, vid), 'No such VLAN.') || switchHere(id); if (e) return e; const w = S.sw[id], m = model(id); if (!onoff) w.vl = w.vl.filter(v => v !== vid); else if (!m.vl) return no('That box does not know what a VLAN is.'); else if (!addTag(id, vid)) return no(`That switch is full: it only remembers ${m.vl} VLANs.`); return after(); },
  tagPath(vid) { const v = Object.hasOwn(S.vlans, vid) && S.vlans[vid], e = live() || need1(v, 'No such VLAN.') || need1(!countJobs('tag', j => j.vid === +vid), 'Somebody is on it.'); if (e) return e; const off = v.spots.filter(s => !Q.online(s)); if (off.length) return no(`${spotN(off[0])} is offline, there is no path to tag yet.`); job('tag', `Tag VLAN ${vid} along the way`, 1, {vid:+vid}); return after(); },
  tagAll(vid) { if (!Object.hasOwn(S.vlans, vid)) return no('No such VLAN.'); let full = 0; for (const id in S.sw) if (!S.sw[id].dead && !addTag(id, +vid)) full++; after(); return full ? ok({msg:`Tagged everywhere, except on ${full} that cannot take more.`}) : ok(); },
  ticket(id, a) { const t = S.tickets.find(t => t.id === id); let e = live() || need1(t && t.state === 'open', 'That ticket is closed or in progress.'); if (e) return e; const c = tplOf(t), s = t.spots[0];
    if (a === 'no') { t.state = 'declined'; mood(-1.5); S.stats.missed++; return after(); }
    if (t.kind === 'choice') { const o = c.opts[+a]; if (!o) return no('Pick one of the answers.'); const x = o.fx || {}; for (const k in x.stock || {}) if (x.stock[k] < 0 && Q.left(k) < -x.stock[k]) return no('We have none left to give.'); for (const k of ['vou', 'mate', 'beer']) if ((x[k] || 0) < 0 && S[k] < -x[k]) return no('We do not have that many left.'); t.state = 'done'; S.stats.solved++; applyFx(x, s, 0, t.title); say(`${t.team}: ${o.out}`, 'good'); return after(); }
    if (t.kind === 'vlan') { const v = Q.vlanOk(t.vid); return v.ok ? after() : v.why ? no(v.why === 'evpn' ? 'East and West do not share VLANs yet. That needs EVPN between the cores.' : 'The Fritten!Box has never heard of VLANs. This needs a real core.') : no(`Still missing on ${v.missing.map(spotN).slice(0, 2).join(' and ')}${v.missing.length > 2 ? ` and ${v.missing.length - 2} more` : ''}.`); }
    if (!Q.online(s)) return no(`${spotN(s)} is not online yet.`); const m = model(s), w = S.sw[s];
    if (t.kind === 'wifi') { const r = ACT.ap(s, w.ap + t.n, t.id); if (r.ok) { t.state = 'work'; emit('change'); } return r; }
    if (t.kind === 'ten' && !m.ten) return no(`They need 10G ports, and the ${m.n} has none.`); if (m.ports - w.ap - (S.px[s] || 0) - (S.tp[s] || 0) < t.n) return no('No free ports left on that switch.');
    t.state = 'work'; job('patch', `Patch ${t.n} ports for ${t.team}`, .5 + t.n * .1, {spot:s, n:t.n, ten:t.kind === 'ten', load:c.load || 0, ticket:t.id}); return after(); },
  inc(id, k, arg) { const i = S.inc.find(i => i.id === id); const e = live() || need1(i && i.state === 'open', 'That one is over already.'); if (e) return e;
    if (k === 'pick') { if (!i.puzzle) return no('Nothing to pick.'); if (+arg === i._bad) { mood(.8); finishAct(i, k); return after(); } mood(-1.5); say('Wrong one. An innocent table is offline and quite surprised.', 'bad'); after(); return ok(); }
    const a = i.acts.find(a => a.k === k); if (!a) return no('Not possible.'); if (S.jobs.some(j => j.inc === id)) return no('Somebody is on it.');
    if (i.gen) { const g = INCT(i.type).acts.find(a => a.k === k); if (!g) return no('Not possible.'); const f = afford(g.fx); if (f) return no(f); if (!(g.hrs > 0)) { if (g.mini && hasMini(g.mini)) return playNow(g.mini, {kind:'inc', inc:id, k, title:i.title, ctx:{a:i.spot ? spotN(i.spot) : 'the NOC', b:'the core', text:i.title}}); endGen(i, k); after(); return ok({out:g.out}); }
      job('inc', `${g.label}${i.spot ? ': ' + spotN(i.spot) : ''}`, g.hrs, {inc:id, k, ...(g.mini ? {mini:g.mini} : {}), ...(i.spot ? {spot:i.spot} : {})}); S.jobs.unshift(S.jobs.pop()); return after(); }
    if (k === 'off') { const w = S.sw[i.spot]; w.on = false; w.boot = S.t + 1; fixInc(i); return after(); } if (k === 'hole') { S.hole[i.spot] = S.t + 2; fixInc(i); return after(); } if (k === 'photo') { if (i.photo) return no('One photo is enough.'); i.photo = 1; mood(3); return after(); } if (['lease', 'limit', 'solo'].includes(k)) { fixInc(i); return after(); } if (k === 'copy') { return ACT.svc('dns', 1); }
    if (k === 'badge') { if (S.vou < 1) return no('No food voucher left to welcome them with.'); S.vou--; } if (k === 'nut') { if (S.vou < 1) return no('No food vouchers, no nuts. It is a very direct animal.'); S.vou--; }
    if (k === 'swap' && Q.left(S.sw[i.spot].model) < 1) return no('None of that model left. Pick another one at the switch itself.');
    job('inc', `${a.label}${i.spot ? ': ' + spotN(i.spot) : ''}`, (i.hrs || {})[k] || {walk:1.5, talk:1, yolo:2, fuse:1, splice:2, swap:1.5, call:i.type === 'wave' ? 1.5 : 1, scrub:1.5, more:1, look:1.5, join:1, nut:1, chili:3, back:.5, debug:1.5, boot:.5, bit:1, stack:1, count:.5, fetch:2, local:1}[k] || 1, {inc:id, k, ...(i.spot ? {spot:i.spot} : {})}); if (k !== 'swap') S.jobs.unshift(S.jobs.pop()); return after(); },
  strip(h) { if (S.phase !== 'tear') return no('Not yet. People still use it.'); if (!D.HALLS[h]) return no('No such hall.'); if (countJobs('strip', j => j.arg === h)) return no('They are packing already.'); const ss = Object.keys(S.sw).filter(x => D.SPOTS[x].hall === h), go = ss.filter(x => !((D.SPOTS[x].keep || 0) > S.t)), core = Object.keys(D.CORE_HALLS).find(c => D.CORE_HALLS[c][0] === h && S.cores[c]);
    if (!go.length && ss.length) return no(`${spotN(ss[0])} still needs it until ${clockOf(D.SPOTS[ss[0]].keep)}.`); if (!go.length && !core) return no('Nothing left to pack here.'); if (!go.length && S.links.some(l => l.b === core)) return no(`${D.CORES[core].n} still carries other switches.`);
    job('strip', `Pack up ${hallN(h)}`, .4 + go.reduce((a, x) => a + .7 + S.sw[x].ap * .07, 0), {arg:h, hall:h}); return after(); },
  cancel(id) { const j = S.jobs.find(j => j.id === id); if (!j) return no('That job is done already.'); if (['sort', 'strap'].includes(j.kind)) return no('It is all on the floor already. Somebody has to sort it now.'); if (j.kind === 'place') dropSwitch(j.spot); else unjob(j);
    if (j.kind === 'inc' && j.k === 'nut') S.vou++; if (['chore', 'desk'].includes(j.kind)) { mood(-2); say(`Called off: ${j.label}. Somebody had been promised that.`, 'info'); } return after(); },
};

/* ---------------- time ---------------- */
const asks = () => S.tickets.filter(t => t.state === 'open').length + S.inc.filter(i => i.state === 'open' && i.known && !S.jobs.some(j => j.inc === i.id)).length;
function tick(dt) {
  S.t += dt; let ch = false; const h = Q.hands();
  /* a new morning: Heaven's envelope and the drinks delivery */
  const d = Math.floor((S.t - 9) / 24); if (d > S.day && S.phase !== 'tear') { newDay(d); ch = true; }
  if (Math.floor((S.t - 13) / 24) > Math.floor((S.t - dt - 13) / 24) && S.phase !== 'tear') { const n = lunchCost(1); if (S.vou >= n) { S.vou -= n; lunch(); say(n > 3 ? (n > D.LUNCH[clampN(Math.floor((S.t - 13) / 24) - 1, 0, 11)] ? vary('lunch', n + ' vouchers') : `Lunch: ${n} vouchers. There was silence, and then there was seconds.`) : 'Lunch: three vouchers for Kaktus, Flausch and you.', 'info', true); } else S.owed = n; ch = true; }
  if (shiftEnds()) ch = true; if (S.t - S.offer.t > 4 || (!S.offer.ids.length && S.t - S.offer.t > 1.5)) { newOffer(); ch = true; }
  if (S.phase === 'event') desks(dt); you(dt); if (visitors()) ch = true; if (S.phase === 'event' && !S.shirts && S.t >= D.CLOSE - 6) { shirtsCome(); ch = true; }
  for (const id in S.sw) { const w = S.sw[id]; if (w.built && !w.on && !w.dead && w.boot <= S.t) { w.on = true; ch = true; } }
  schedule();
  const busy = S.jobs.filter(j => j.run); drinks(dt, busy); const slow = slump() * (hungover() ? .7 : 1); if (S.angels.some(a => who(a.id).trait === 'chatty')) mood(.05 * dt);
  for (const j of busy) { if (!S.jobs.includes(j) || !j.who) continue; if (j.nb > 0) { j.nb -= dt; continue; } j.left -= dt * (j.kind === 'desk' ? 1 : pace(j.who, j) * slow); if (j.left <= ON) { ch = true; if (slip(j)) continue; S.jobs = S.jobs.filter(x => x !== j); FIN[j.kind](j); if (j.kind !== 'desk') S.last = S.t; calc(); if (!S.jobs.some(x => !x.run)) halt(); } }
  /* the director: at most three open questions in the first two days, and never long silence while you are awake */
  const early = S.t < 57, dull = !S.sleep && !(early && asks() > 2) && S.t - Math.max(S.last, S.me.woke) > .95; if (dull) { const p = S.plan.slice(0, 25).find(p => (C.TICKETS.find(x => x.id === p.tpl).from || 0) <= S.t); if (p) { p.t = S.t; S.plan.sort((a, b) => a.t - b.t); } }
  if (early) { let room = 3 - asks(); for (const p of S.plan) { if (p.t > S.t) break; if (room-- < 1) p.t = S.t + .5 + rnd() * .5; } for (const i of S.iplan) { if (i[1] > S.t) break; if (room-- < 1) i[1] = S.t + .5 + rnd() * .5; } S.plan.sort((a, b) => a.t - b.t); S.iplan.sort((a, b) => a[1] - b[1]); }
  while (S.plan.length && S.plan[0].t <= S.t) { const p = S.plan.shift(), c = C.TICKETS.find(x => x.id === p.tpl); if (c.kind === 'wifi' && Q.left('ap') < c.n + 2) continue; if (c.kind === 'choice' || S.phase !== 'tear') openTicket(p.tpl); ch = true; }
  if (dull && S.t - S.last > .95 && S.phase !== 'tear' && S.t > 57 && S.iplan.length && S.iplan[0][1] < Math.min(S.t + 14, S.phase === 'build' ? D.OPEN : 999)) S.iplan[0][1] = S.t;
  while (S.iplan.length && S.iplan[0][1] <= S.t) { const [k] = S.iplan.shift(); if (S.phase !== 'tear') openInc(k); calc(); ch = true; }
  if (loose(dt)) ch = true;
  for (const i of S.inc) if (i.state === 'open') { if (!i.known && S.t > i.start + (Q.phones() > .45 ? .4 : 1.2)) { announce(i); ch = true; } if (i.until <= S.t) { say(INCT(i.type).late, 'bad'); mood(-2); finishAct(i, 'late'); S.stats.fixed--; calc(); ch = true; } }
  for (const t of S.tickets) if (t.state === 'open' && t.due <= S.t) { t.state = 'missed'; S.stats.missed++; mood(-2); say(`${t.team}: ${tplOf(t).missed}`, 'bad'); ch = true; }
  if (S.loads.some(l => l.until <= S.t)) S.loads = S.loads.filter(l => l.until > S.t);
  calc(); fritzBye(); teams(dt); friends();
  if (S.phase === 'event') { S.stats.moodSum += R.sat * dt; S.stats.moodN += dt; mood((R.sat * 100 - S.mood) * .035 * dt); }
  if (S.mood > 72) mood(-.35 * dt * (S.mood - 72) / 28);
  if (S.phase === 'build' && S.t > 96) mood(-.03 * dt * Object.values(D.SPOTS).filter(s => s.early && !Q.online(s.id) && Q.isOpen(s.hall)).length);
  if (S.phase !== 'tear') for (const t of S.tickets) if (t.kind === 'vlan' && t.state === 'done' && !Q.vlanOk(t.vid).ok) { mood(-.06 * dt); if (!t.broke) { t.broke = 1; say(`${t.team}: ${vary('vlan', t.vid)}`, 'bad'); } } else if (t.broke) t.broke = 0;
  if (S.phase !== 'tear') S.stats.appPeak = Math.max(S.stats.appPeak, Object.values(S.sw).reduce((a, w) => a + w.ap, 0));
  if (R.total > S.stats.peak) { S.stats.peak = R.total; S.stats.peakAt = S.t; } S.stats.tb += R.total * dt * .45;
  if (S.phase === 'tear') for (const s of Object.values(D.SPOTS)) if (s.keep > S.t && S.live && S.live.includes(s.id) && !Q.online(s.id)) { S.live = S.live.filter(x => x !== s.id); S.stats.early++; mood(-6); say(`${s.n} went dark before they were done.`, 'bad'); }
  if (S.t - ((S.hist[S.hist.length - 1] || [0])[0]) >= 1) S.hist.push([+S.t.toFixed(1), +R.total.toFixed(2), Math.round(clients())]);
  if (rnd() < dt * .16) { const l = C.CHAT.filter(c => c.ph === S.phase && (S.stats.squirrel || !/\bByte\b/.test(c.t)) && (S.cy.found || !/CYBER/.test(c.t))); const use = c => +S.rot['c' + C.CHAT.indexOf(c)] || 0, day = Math.floor(S.t / 24) - 7, fit = l.filter(c => { const m = c.t.match(/^Day ([−-]?\d+)/); return !m || +m[1].replace('−', '-') === day; }), min = Math.min(...fit.map(use)), c = pick1(fit.filter(c => use(c) === min)); if (c) { S.rot['c' + C.CHAT.indexOf(c)] = min + 1; say(c.t, 'chat', true); } }
  vlanCheck(); goals(dt); if (Math.floor(S.t * 2) !== Math.floor((S.t - dt) * 2)) stickers();
  if (S.phase === 'tear') for (const c in D.CORE_HALLS) if (S.cores[c] && !S.links.some(l => l.b === c) && !Object.keys(S.sw).some(x => D.CORE_HALLS[c].includes(D.SPOTS[x].hall)) && !countJobs('strip', j => j.arg === D.CORE_HALLS[c][0])) { ACT.strip(D.CORE_HALLS[c][0]); ch = true; }
  if (S.phase === 'build' && S.t >= D.OPEN) { S.phase = 'event'; wake(1, 'the doors are open.'); ch = true; emit('phase', 'event'); }
  if (S.phase === 'event' && S.t >= D.CLOSE) { if (S.shirts && S.shirts.queue.length) say(shirtLine('none') || 'Some angels are still waiting for their shirt.', 'bad'); S.phase = 'tear'; judge(); setGoals(11); S.owed = 0; if (S.shirts) { S.shirts.queue.length && mood(-3); myShirt(); } S.vou += 10; S.beer += 24; S.mate += 24; newOffer(); wake(1, 'it is over.'); S.live = Object.values(D.SPOTS).filter(s => s.keep && Q.online(s.id)).map(s => s.id); for (const i of S.inc) if (i.state === 'open') { finishAct(i, 'end'); S.stats.fixed--; } for (const j of [...S.jobs]) if (!['inc', 'chore'].includes(j.kind)) unjob(j); for (const id of Object.keys(S.sw)) if (!S.sw[id].built) dropSwitch(id); for (const t of S.tickets) if (t.state === 'open' || t.state === 'work') t.state = 'declined'; calc(); ch = true; emit('phase', 'tear'); }
  if (S.phase === 'tear' && (S.t >= D.TRUCK || depot())) { S.phase = 'over'; S.stats.lost = Q.gear().out; S.jobs = []; S.speed = 0; S.sleep = S.skip = 0; S.visit = S.pend = null; for (const p of S.pairs) if (p.used && !linkById(p.used)) p.used = null; wardrobe(Q.score()); ch = true; stickers(); save(); emit('phase', 'over'); }
  schedule(); return ch;
}
G.step = h => { let ch = false; const was = S.phase; while (h > ON && S.phase !== 'over') { const d = Math.min(.1, h), f = S.sleep || S.skip; ch = tick(d) || ch; h -= d; if (f && !S.sleep && !S.skip) break; if (S.skip && S.t >= S.skip) S.skip = 0; } unsaved = true; if (ch) { if (S.phase !== was) save(); else saveSoon(); emit('change'); } emit('tick'); };
let acc = 0;
G.frame = ms => { if (!S || !S.speed || S.phase === 'over') return; acc += ms / D.HOUR * (S.sleep || S.skip ? D.FAST : S.speed); if (acc >= .05) { const h = acc; acc = 0; G.step(h); } };
