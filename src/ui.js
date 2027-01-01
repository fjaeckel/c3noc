/* The interface: HUD, drawers, inspector, modals, toasts. Everything is rebuilt from S as HTML and patched into the page
   (morph), so buttons keep their identity and lists keep their scroll position. Only `UI` leaks into the shared scope. */
const UI = (() => {
/* ---------- small helpers ---------- */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const $ = id => document.getElementById(id);
const arr = x => Array.isArray(x) ? x : [];
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const attr = (act, args) => `data-act="${act}"` + (args && args.length ? ` data-args="${esc(JSON.stringify(args))}"` : '');
/* label is HTML: callers escape what is dynamic */
const btn = (label, act, args, cls = '', dis = false, x = '') => `<button type="button" class="b ${cls}${U.hot && U.hot(act, args || []) ? ' coachy' : ''}" ${attr(act, args)}${dis ? ' disabled' : ''} ${x}>${label}</button>`;
/* asks once more before doing something big; the second tap within four seconds counts */
const sure = (label, again, act, args, cls = 'ghost', dis = false) => {
  const k = act + JSON.stringify(args || []);
  return U.armed === k ? btn(again, act, args, 'red', dis, `data-k="s${esc(k)}"`) : btn(label, 'arm', [k], cls, dis, `data-k="s${esc(k)}"`);
};
/* engine queries never take the page down */
const q = (name, dflt, ...a) => { try { const f = Q[name]; const r = f ? f(...a) : undefined; return r ?? dflt; } catch (e) { if (!q.seen[name]) { q.seen[name] = 1; console.error('Q.' + name, e); } return dflt; } };
q.seen = {};
const content = () => typeof C === 'undefined' ? {} : C;
const map = (f, ...a) => { try { if (typeof MAP !== 'undefined' && MAP[f]) return MAP[f](...a); } catch (e) { if (!q.seen['m' + f]) { q.seen['m' + f] = 1; console.error('MAP.' + f, e); } } };
const g = x => { x = +x || 0; return (x >= 100 ? Math.round(x) : x >= 10 ? x.toFixed(1) : x.toFixed(x < 1 && x > 0 ? 2 : 1)).toString().replace(/\.0+$/, ''); };
const dur = h => { h = Math.max(0, h); if (h < 1) return Math.max(1, Math.round(h * 60)) + ' min'; if (h < 10 && h % 1 > .2 && h % 1 < .8) return Math.floor(h) + '½ h'; h = Math.round(h); return h < 24 ? h + ' h' : Math.floor(h / 24) + ' d' + (h % 24 ? ' ' + h % 24 + ' h' : ''); };
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];     // 20 December 2026 is a Sunday
const dayOf = t => 20 + Math.floor(t / 24);
const hhmm = t => { const m = Math.floor((t % 24) * 60 + 1e-6); return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };
const when = t => `${DAYS[Math.floor(t / 24) % 7]} ${hhmm(t)}`;
const barCls = p => p > .9 ? 'bad' : p > .7 ? 'warn' : '';
const bar = (p, cls = '') => `<div class="bar ${cls}"><i style="width:${clamp(Math.round((p || 0) * 100), 0, 100)}%"></i></div>`;
const pct = l => l ? (l.pct == null ? (l.cap ? l.g / l.cap : 0) : l.pct > 1.5 && l.cap && l.pct > l.g / l.cap * 10 ? l.pct / 100 : l.pct) : 0;
const plural = (n, w, ws) => `${n} ${n === 1 ? w : ws || w + 's'}`;
const isPhone = () => matchMedia('(max-width:900px),(max-height:500px)').matches;
const I = {
  play:'<path d="M7 4.5v15l12-7.5z" fill="currentColor"/>', pause:'<path d="M8 5v14M16 5v14" stroke-width="4"/>',
  todo:'<path d="M4 6l1.5 1.5L8 5M4 12l1.5 1.5L8 11M4 18l1.5 1.5L8 17M12 6h8M12 12h8M12 18h8"/>',
  tix:'<path d="M3 8a2 2 0 012-2h14a2 2 0 012 2v2a2 2 0 000 4v2a2 2 0 01-2 2H5a2 2 0 01-2-2v-2a2 2 0 000-4zM14 7v10" />',
  gear:'<path d="M3 8l9-4 9 4v8l-9 4-9-4zM3 8l9 4 9-4M12 12v8"/>',
  skip:'<path d="M4 5.500v13l8.500-6.500zM13 5.500v13l8-6.500z" fill="currentColor"/>', bolt:'<path d="M13 2.500L5 14h6l-1 7.500L19 10h-6.500z" fill="currentColor" stroke-width="1"/>',
  core:'<circle cx="12" cy="12" r="9"/><path d="M12 11V6M10 8l2-2 2 2M12 13v5M10 16l2 2 2-2M11 12H6.500M8 10l-2 2 2 2M13 12h4.500M16 10l2 2-2 2" stroke-width="1.700"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.200 5.200l1.500 1.500M17.300 17.300l1.500 1.500M5.200 18.800l1.500-1.500M17.300 6.700l1.500-1.500"/>',
  moon:'<path d="M20 14.500A8.500 8.500 0 119.500 4 7 7 0 0020 14.500z"/>', menu:'<path d="M4 6.500h16M4 12h16M4 17.500h16"/>',
};
const icon = n => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n]}</svg>`;
const TUBE = (s = 32, c = 'tube') => `<svg class="${c}" viewBox="0 0 ${s} ${s}" aria-hidden="true"><g transform="scale(${s / 32})"><path d="M4 23c0-7 5-12 12-12h6" fill="none" stroke="#1E2640" stroke-width="7.500" stroke-linecap="round"/><path d="M4 23c0-7 5-12 12-12h6" fill="none" stroke="#FFD23F" stroke-width="4" stroke-linecap="round"/><circle cx="25" cy="11" r="5" fill="#fff" stroke="#1E2640" stroke-width="2.500"/></g></svg>`;
const SWCOL = {junipurr:'#22C47A', arrrhipster:'#2F8CFF', cumuloose:'#9BE2F2', disco:'#55A7C9', hippie:'#FF8A3D', mikrowtik:'#D5DEEC', netgrrr:'#7B61FF'};
const cy = (px, r) => typeof CROWD === 'undefined' ? '' : CROWD.cyberPic(px, r);
const persona = id => { if (typeof CROWD === 'undefined') return ''; const w = CROWD.of(id), sw = S.sw[id], m = sw && D.MODELS[sw.model], n = S.cy.on[id] || 0;
  return `<section data-k="who" class="crowd">${CROWD.pic(w, CROWD.COL[m ? m.v : 'core'], 104, sw && sw.dead ? 'dead' : sw && sw.on === false ? 'nap' : 'ok', {cyber:n})}<div class="grow"><div class="nm">${esc(w.n)} <span class="tag pale">${esc(w.pr)}</span></div><div class="tx">${esc(w.bio)}</div>${n < 3 ? btn(`${cy(44)}<small>${S.cy.n ? 'stick it on, ' + S.cy.n + ' in your pocket' : 'find some on the map'}</small>`, 'stickOn', [id], 'sm ghost cyb') : ''}</div></section>`; };
const swIcon = (m, k) => typeof CROWD !== 'undefined' ? CROWD.pic(CROWD.kind(k), CROWD.COL[m.v], 58) : `<svg class="sw-ic" viewBox="0 0 44 18" aria-hidden="true"><rect x="1.500" y="2.500" width="41" height="13" rx="3" fill="${SWCOL[m.v] || '#9BE2F2'}" stroke="#1E2640" stroke-width="2.500"/>${[0, 1, 2, 3, 4].slice(0, m.ports > 24 ? 5 : m.ports > 8 ? 4 : 3).map(i => `<path d="M${7 + i * 5} 7v5" stroke="#1E2640" stroke-width="2.500"/>`).join('')}<circle cx="37" cy="9" r="2" fill="${m.poe ? '#FFD23F' : '#fff'}" stroke="#1E2640" stroke-width="1.500"/></svg>`;
const REAL = '<a href="https://seriesoftub.es" target="_blank" rel="noopener">seriesoftub.es</a>';
const fan = () => `<p class="fan">A fan game, not run by the CCC or C3NOC. Everyone in it is a volunteer, and so is everyone in real life. Want to build the rest of the internet? The real thing is at ${REAL}.</p>`;

/* pictures and sound come from art.js; the game works without them */
const art = (f, ...a) => { try { return typeof ART !== 'undefined' && ART[f] ? ART[f](...a) : ''; } catch (e) { if (!q.seen['a' + f]) { q.seen['a' + f] = 1; console.error('ART.' + f, e); } return ''; } };
const sfx = (n, ...a) => { try { return typeof SFX !== 'undefined' ? SFX.play(n, ...a) : 0; } catch (e) { return 0; } };
const blob = px => `<svg width="${px}" height="${px}" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="18" fill="#FFD9B8" stroke="#1E2640" stroke-width="2.500"/><circle cx="14" cy="18" r="2.500" fill="#1E2640"/><circle cx="26" cy="18" r="2.500" fill="#1E2640"/><path d="M13 26q7 5 14 0" fill="none" stroke="#1E2640" stroke-width="2.500"/></svg>`;
const moodNow = () => { const d = S.dry || {}; return d.fst > 0 ? 'hangry' : d.mst > 0 ? 'dry' : 'ok'; };
const face = (id, px, m) => `<span class="face" style="width:${px}px;height:${px}px">${(CORE2[id] ? art('char', id, px) : art('face', id, px, m || moodNow())) || blob(px)}</span>`;
const scene = n => { const s = art('scene', n); return s ? `<div class="scene" aria-hidden="true">${s}</div>` : ''; };
const item = (n, px) => { const s = art('item', n, px); return s ? `<span class="item" aria-hidden="true">${s}</span>` : ''; };
const paras = t => String(t || '').replace(/(\d) (?=\d{3}(?!\d))/g, '$1\u00a0').split(/\n+/).filter(Boolean).map(p => `<p class="story">${esc(p)}</p>`).join('');

/* ---------- morph: patch the page towards new HTML, keep the elements ---------- */
const morphKids = (a, b) => {
  let cur = a.firstChild;
  const key = n => n.nodeType === 1 ? n.getAttribute('data-k') : null;
  const keyed = {}; for (let n = a.firstChild; n; n = n.nextSibling) { const k = key(n); if (k) keyed[k] = n; }
  for (let n = b.firstChild; n;) {
    const next = n.nextSibling, k = key(n);
    if (k && keyed[k]) {
      const o = keyed[k]; delete keyed[k];
      if (o === cur) cur = cur.nextSibling; else a.insertBefore(o, cur);
      if (o.nodeName === n.nodeName) morphEl(o, n); else o.replaceWith(n);
    } else if (!k && cur && !key(cur) && cur.nodeName === n.nodeName) {
      const o = cur; cur = cur.nextSibling;
      if (n.nodeType === 1) morphEl(o, n); else if (o.nodeValue !== n.nodeValue) o.nodeValue = n.nodeValue;
    } else a.insertBefore(n, cur);
    n = next;
  }
  while (cur) { const nx = cur.nextSibling; cur.remove(); cur = nx; }
};
const morphEl = (o, n) => {
  if (o.isEqualNode(n)) return;
  for (const at of [...o.attributes]) if (!n.hasAttribute(at.name)) o.removeAttribute(at.name);
  for (const at of n.attributes) if (o.getAttribute(at.name) !== at.value) o.setAttribute(at.name, at.value);
  morphKids(o, n);
};
const last = new WeakMap();
const put = (el, html) => {
  if (!el || last.get(el) === html) return;
  last.set(el, html);
  const t = document.createElement('template'); t.innerHTML = html; morphKids(el, t.content);
};

/* ---------- state of the interface (never saved) ---------- */
const U = {
  sel:null, level:0, tab:'todo', open:false, modal:null, lf:null, swap:null, armed:null, hidx:0, slide:0, folds:{}, snooze:{}, co:-1, hot:null, before:1, booted:false,
};
const spotOf = id => (D.SPOTS || {})[id];
const hallOf = id => (D.HALLS || {})[id];
const endName = id => q('onFritz', false, id) ? 'the Fritten!Box' : D.CORES[id] ? D.CORES[id].n : spotOf(id) ? spotOf(id).n : id;
const hallName = id => (hallOf(id) || {}).n || id;
const jobs = f => arr(S.jobs).filter(f);
const openTix = () => arr(S.tickets).filter(t => t.state === 'open');
const openInc = () => arr(S.inc).filter(i => i.state !== 'fixed');
const linkOf = id => arr(S.links).find(l => l.id === id);
const mood = m => m >= 80 ? ['Great', 'up'] : m >= 60 ? ['Good', 'up'] : m >= 40 ? ['So-so', 'warm'] : m >= 20 ? ['Grumpy', 'down'] : ['Awful', 'down'];
const qual = s => { if (!q('online', false, s)) return [0, 'Offline', 'bad']; const v = q('quality', 0, s); return v <= 0 ? [0, 'Offline', 'bad'] : v < .5 ? [v, 'Struggling', 'bad'] : v < .8 ? [v, 'Works, not well', 'warn'] : [v, 'Happy', 'ok']; };
const countdown = () => S.t < D.OPEN ? ['doors in', D.OPEN - S.t] : S.t < D.CLOSE ? ['closing in', D.CLOSE - S.t] : ['truck in', D.TRUCK - S.t];
const jobRow = j => {
  const p = j.dur ? 1 - j.left / j.dur : 0;
  const w = j.who && q('who', null, j.who), hc = j.kind === 'desk' ? 0 : q('handy', 0, j);
  return `<div class="row job" data-k="j${esc(j.id)}">${w ? face(j.who, 34) : '<span class="face wait">?</span>'}<div class="grow"><div class="nm">${esc(j.label)}</div>${bar(p, j.run ? 'me' : 'off')}<div class="meta">${w ? `<b>${esc(w.n)}</b>: ` : ''}${j.run && j.nb > 0 ? 'waiting for Netbog to load…' : j.run ? dur(j.left) + ' of work left' : 'Nobody free. ' + dur(j.left || j.dur || 0) + ' of work'}</div>
    <div class="jb">${hc ? btn(`Do it myself <span class="en">${icon('bolt')}${hc}</span>`, 'handy', [j.id], 'sm' + ((S.me || {}).energy < hc ? ' dim' : '')) : ''}${j.kind === 'desk' ? '' : btn('Cancel', 'cancel', [j.id], 'sm lnk', false, `aria-label="Cancel: ${esc(j.label)}"`)}</div></div></div>`;
};
const loadTxt = l => l ? `${g(l.g)} of ${g(l.cap)} Gbit/s` : '';

/* ---------- HUD ---------- */
const speedBtns = () => [[0, icon('pause'), 'Pause'], [1, '1×', 'Normal speed'], [2, '2×', 'Fast'], [4, '4×', 'Very fast']]
  .map(([n, l, t]) => `<button type="button" class="${S.speed === n ? 'on' : ''}" ${attr('speed', [n])} aria-pressed="${S.speed === n}" aria-label="${t}" title="${t}">${l}</button>`).join('') + `<button type="button" class="${S.skip ? 'on' : ''}" ${attr('skip')} aria-label="Skip ahead until something happens" title="Skip ahead until something happens">${icon('skip')}</button>`;
const hud = () => {
  const now = q('now', {}), [cl, ch] = countdown(), m = Math.round(S.mood ?? 0), [mt, mc] = mood(m), h = q('hands', {}), dr = q('drink', {}), see = q('seesLoad', false);
  const dn = String(now.day || ''), dark = document.documentElement.classList.contains('dark');
  const me = S.me || {}, dry = S.dry || {}, low = S.mate < 12 || S.vou < 2; const total = h.total || 0, free = h.free ?? Math.max(0, total - (h.busy || 0));
  return `<button type="button" class="chip brand" ${attr('menu')} aria-label="c3noc: open the menu">${TUBE()}<div><div class="val">c3noc</div><div class="lbl">40C3 fan game</div></div>${cy(50, -7)}</button>
  <div class="chip" id="hDate"><div class="lbl">${esc(dn)}<span class="hide-xs"> · ${DAYS[Math.floor(S.t / 24) % 7]} ${dayOf(S.t)} Dec</span></div><div class="val">${hhmm(S.t)}</div><div class="sub ${ch < 24 ? 'warm' : ''}">${S.phase === 'over' ? 'all done' : cl + ' ' + (ch >= 48 ? Math.floor(ch / 24) + ' d' : dur(ch))}</div></div>
  <div class="chip" id="hMood" title="How the congress feels about its network"><div class="lbl">Mood</div><div class="val ${mc}">${m}<small class="hide-sm hide-md"> ${mt}</small></div><div class="minibar ${m < 40 ? 'bad' : m < 60 ? 'warn' : ''}"><i style="width:${m}%"></i></div></div>
  <button type="button" class="chip hide-sm" id="hNow" ${attr('dash')} title="Open the NOC dashboard"><span class="lbl"><span class="hide-sm">Traffic</span><span class="onlysm">Gbit/s</span></span><span class="val">${see ? g(q('total', 0)) + '<small class="hide-sm"> Gbit/s</small>' : '?'}</span><span class="sub hide-md">${see ? 'now' : '<span class="hide-sm">no monitoring</span><span class="onlysm">blind</span>'}</span></button>
  <button type="button" class="chip ${me.energy < 15 ? 'hot' : ''}" id="hYou" ${attr('you')} title="You: energy, sleep, food"><span class="lbl">You</span><span class="val">${Math.round(me.energy || 0)}<small class="hide-sm"> energy</small></span><span class="minibar ${me.energy < 20 ? 'bad' : me.energy < 45 ? 'warn' : ''}"><i style="width:${Math.round(me.energy || 0)}%"></i></span></button>
  <button type="button" class="chip" id="hHands" ${attr('angels')} title="Angels in the NOC"><span class="lbl">Hands</span><span class="val">${free}<small> / ${total}</small></span><span class="sub">free</span></button>
  <button type="button" class="chip ${dry.mst || dry.fst ? 'hot' : low ? 'low' : ''}" id="hStock" ${attr('you')} title="What keeps everybody going"><span class="lbl"><span class="hide-sm">Mate, food, beer</span><span class="onlysm">Mate</span></span><span class="val">${Math.floor(S.mate || 0)}<span class="hide-sm"><small> · </small>${S.vou ?? 0}<small> · </small>${Math.floor(S.beer || 0)}</span></span><span class="sub ${S.vou < 3 ? 'down' : ''}"><span class="hide-sm">${dry.mst ? 'no mate!' : dry.fst ? 'no food!' : 'bottles and vouchers'}</span><span class="onlysm">${S.vou ?? 0} food</span></span></button>
  <span class="spacer"></span>
  <div class="chip speed hide-sm" role="group" aria-label="Game speed">${speedBtns()}</div>
  <button type="button" class="chip sq hide-sm" ${attr('theme')} aria-label="${dark ? 'Light' : 'Dark'} colours" title="${dark ? 'Light' : 'Dark'} colours">${icon(dark ? 'sun' : 'moon')}</button>
  <button type="button" class="chip sq hide-xs" ${attr('menu')} aria-label="Menu" title="Menu">${icon('menu')}</button>`;
};
const TABS = [['todo', 'To do', 'todo'], ['tix', 'Tickets', 'tix'], ['gear', 'Gear', 'gear'], ['core', 'Core', 'core']];
const cntOf = t => t === 'todo' ? openInc().length : t === 'tix' ? openTix().length : 0;
const cnt = t => { const n = cntOf(t); return n ? `<span class="cnt ${t === 'todo' ? 'red' : ''}">${n}<span class="sr-only"> open</span></span>` : ''; };
const tabbar = () => `<button type="button" class="${S.speed ? '' : 'paused'}" ${attr('pause')}>${icon(S.speed ? 'pause' : 'play')}<span>${S.speed ? 'Pause' : 'Play'}</span></button>
  <button type="button" ${attr('cycle')} aria-label="Speed, now ${S.speed || U.before} times"><span class="big">${S.speed || U.before}×</span><span>Speed</span></button>` +
  `<button type="button" class="${S.skip ? 'on' : ''}${U.hot && U.hot('skip', []) ? ' coachy' : ''}" ${attr('skip')} aria-label="Skip ahead until something happens">${icon('skip')}<span>Skip</span></button>` +
  TABS.filter(t => t[0] !== 'gear').map(([k, n, i]) => `<button type="button" class="${U.open && !U.sel && U.tab === k ? 'on' : ''}" ${attr('tab', [k, 1])}>${icon(i)}<span>${n}</span>${cnt(k)}</button>`).join('');

/* ---------- left drawer ---------- */
const incCard = i => `<div class="box red" data-k="i${esc(i.id)}"><div class="nm">${esc(i.title)}</div><div class="meta">${i.known === false ? 'Cause unknown. ' : ''}${i.spot ? esc(endName(i.spot)) + ', ' : i.hall ? esc(hallName(i.hall)) + ', ' : ''}since ${when(i.start ?? S.t)}</div><div class="btns">${btn('Look into it', 'incident', [i.id], 'sm red')}${i.spot || i.hall ? btn('On the map', 'go', [i.spot ? 'spot' : 'hall', i.spot || i.hall], 'sm ghost') : ''}</div></div>`;
const needList = () => {
  const n = arr(q('need', [])); if (!n.length) return '';
  const left = n.filter(x => !x.done), done = n.length - left.length; if (!left.length) return '';
  const first = arr(left).slice(0, U.folds.need ? 99 : 3);
  return `<section data-k="need"><h3>${{build:'First steps', event:'Could be better', tear:'Hall by hall'}[S.phase] || 'To do'} <span class="sidenote">${S.phase === 'build' ? `${done} of ${n.length} done` : ''}</span></h3><div>${first.map((x, i) => `<button type="button" class="goal ${i ? '' : 'cur'}" data-k="n${esc(x.k)}" ${attr('need', [x.k])}><span class="ck"></span><span class="gt">${esc(x.text)}</span><span class="chev">›</span></button>`).join('')}</div>${left.length > 3 ? btn(U.folds.need ? 'Show less' : `${left.length - 3} more after that`, 'fold', ['need'], 'lnk') : ''}</section>`;
};
/* whoever has built a congress is ready for the whole internet */
const toTubes = () => `<div class="box yel tubes"><div class="nm">The congress is over. The internet is not.</div><div class="tx">In Series of Tubes you build the rest of it: your own network, with fiber, peering, data centers, customers and actual money.</div><div class="cta"><a class="b big pink" href="https://seriesoftub.es" target="_blank" rel="noopener">Play Series of Tubes</a></div></div>`;
/* the game leaves after the congress */
const byeSeen = () => { try { return !!localStorage.getItem('c3noc-bye'); } catch (e) { return !!U.bye; } };
const goodbye = x => x && (byeSeen() || S.phase === 'over') ? '' : `<div class="bye"><span>This game goes offline on <b>10 January</b>. After that, play <a href="https://seriesoftub.es" target="_blank" rel="noopener">Series of Tubes</a>.</span>${x ? btn('OK', 'bye', [], 'sm ghost') : ''}</div>`;
const todo = () => {
  const inc = openInc(), js = arr(S.jobs), run = js.filter(j => j.run).length, h = q('hands', {}), gr = S.phase === 'tear' || S.phase === 'over' ? q('gear', null) : null;
  const night = S.t % 24 >= 3 && S.t % 24 < 9;
  const log = arr(S.log).slice(-(U.folds.log ? 60 : 8)).reverse();
  return goodbye(1) + (S.phase === 'over' ? `<section data-k="tubes">${toTubes()}</section>` : '') + (gr && gr.total ? `<section data-k="tear"><h3>Pack it all up <span class="sidenote">${S.phase === 'over' ? 'the truck has left' : 'truck in ' + dur(D.TRUCK - S.t)}</span></h3><p class="lead">Every switch, access point and drum goes back to the loan pool. Tap a hall to strip it.</p>${bar(gr.packed / gr.total, 'me')}<div class="meta">${gr.packed} of ${gr.total} pieces packed${gr.out ? ', ' + gr.out + ' still out there' : ''}</div>${gr.packed && S.phase === 'tear' ? `<div style="margin-top:8px">${bar(Math.min(1, S.dep.ok / gr.packed), 'ok')}</div><div class="meta">Storage hall: ${Math.min(S.dep.ok, gr.packed)} counted and sorted${S.dep.wait ? `, ${S.dep.wait} on the floor` : ''}</div>` : ''}${teardown()}</section>` : '') +
  visitCard() + shirtCard() + (inc.length ? `<section data-k="inc"><h3>Something is wrong</h3>${inc.map(incCard).join('')}</section>` : '') + (js.length ? '' : goalList() + needList()) +
  `<section data-k="jobs"><h3>Working on it <span class="sidenote">${h.total != null ? `${h.busy ?? run} of ${h.total} hands busy` : ''}</span></h3>${js.length ? `<div class="rows">${js.slice(0, U.folds.jobs ? 99 : 4).map(jobRow).join('')}</div>${js.length > 4 ? btn(U.folds.jobs ? 'Show less' : `${js.length - 4} more`, 'fold', ['jobs'], 'lnk') : ''}` : `<div class="empty">${night && !h.total ? 'Kaktus and Flausch sleep from 3 to 9. You could too. Angels work nights if you ask for them.' : 'Nobody is busy. Tap a spot on the map and send somebody there.'}</div><div class="btns">${btn('Skip ahead', 'skip', [], 'sm ghost')}${night ? btn('Go to sleep', 'me', ['sleep'], 'sm') : ''}</div>`}
   ${h.total != null && (h.free === 0 || !h.total) && js.some(j => !j.run) ? `<div class="btns">${btn('Ask Heaven for more angels', 'angels', [], 'sm')}</div>` : ''}</section>` + (js.length ? goalList() + needList() : '') +
  `<section data-k="log"><h3>NOC log</h3>${log.length ? `<div class="log">${log.map((l, i) => `<div data-k="l${esc(l.t)}${esc(String(l.msg).slice(0, 24))}${i > 0 && log[i - 1].t === l.t && log[i - 1].msg === l.msg ? i : ''}"><time>${when(l.t)}</time><span class="${esc(l.kind || 'info')}">${esc(l.msg)}</span></div>`).join('')}</div>${arr(S.log).length > 8 ? btn(U.folds.log ? 'Show less' : 'Show more', 'fold', ['log'], 'lnk') : ''}` : '<div class="empty">Quiet so far. Enjoy it.</div>'}</section>`;
};
/* ---------- the people part ---------- */
const CAST = {kaktus:'Kaktus', flausch:'Flausch', petra:'Petra Byte', gaffa:'Gaffa', ohm:'Ohm', rohr:'Rohrpost-Robin', sauna:'Sauna-Sascha', printer:'The Printer', gertrud:'Gertrud', bot:'NOCturne', hat:'The Person in the Hat', kid:'Nulla (9)', voc:'Zoom', poc:'Ring-Ring', kitchen:'Suppenkelle', steve:'Steve', kaefer:'Sternkäfer', woc:'Krümel', prim:'Primary Key', zwerg:'Netzwerg', kassi:'Kassiopeia'};
const castName = id => { const c = typeof ST !== 'undefined' && ST.CREW && (Array.isArray(ST.CREW) ? ST.CREW.find(x => x.id === id) : ST.CREW[id]); return c && (c.n || c.name) || CAST[id] || (q('who', {}, id).n) || id; };
const charPic = (id, px) => `<span class="face char" style="width:${px}px;height:${px}px">${art('char', id, px) || blob(px)}</span>`;
const visitCard = () => { if (!isPhone()) return ''; const b = q('visit', null); return b ? `<section data-k="visit"><button type="button" class="vis" ${attr('visit')}>${charPic(b.who, 56)}<span class="say"><b>${esc(castName(b.who))}</b> stands at the NOC door.<br>“${esc(b.title)}”</span></button></section>` : ''; };
const shirtCard = () => { const h = S.shirts; return h && !h.mine && S.phase === 'event' ? `<section data-k="shc"><div class="box yel"><div class="nm">The angel shirts are here</div><div class="tx">${plural(h.queue.length, 'angel')} in line, one box, not always the right sizes.</div><div class="btns">${btn('Hand out shirts', 'shirts', [], 'sm pink')}</div></div></section>` : ''; };
const goalRows = gs => gs.map((x, i) => `<div class="dgoal ${x.done ? 'done' : ''}" data-k="dg${i}"><span class="ck">${x.done ? '✓' : ''}</span><span class="grow">${esc(x.text)}${x.now != null && !x.done ? ` <span class="meta">(${x.now}${x.k === 'net' ? ' %' : ' of ' + x.n})</span>` : ''}</span><span class="pz">${esc(x.prize)}</span></div>`).join('');
const goalList = () => { const gs = q('goals', []); return gs.length && S.phase !== 'over' ? `<section data-k="goals"><h3>${S.phase === 'tear' ? 'Tonight' : 'Today'} <span class="sidenote">${gs.filter(x => x.done).length} of ${gs.length}</span></h3>${goalRows(gs)}</section>` : ''; };
const teardown = () => {
  const hs = Object.keys(D.HALLS).map(h => [h, Object.keys(D.SPOTS).filter(s => D.SPOTS[s].hall === h && S.sw && S.sw[s]).length]).filter(x => x[1]);
  return hs.length ? `<div class="rows">${hs.map(([h, n]) => `<button type="button" class="row tap" data-k="t${h}" ${attr('go', ['hall', h])}><span class="grow"><span class="nm">${esc(hallName(h))}</span><br><span class="meta">${plural(n, 'switch', 'switches')} left${jobs(j => j.hall === h || (j.kind === 'strip' && j.spot === h)).length ? ', a crew is packing' : ''}</span></span><span class="chev">›</span></button>`).join('')}</div>` : '';
};

const tixLeft = t => { const left = (t.due ?? S.t) - S.t, span = t.hrs || (t.from != null ? t.due - t.from : t.at != null ? t.due - t.at : (U.span ||= {})[t.id] ||= Math.max(1, left)); return [left, clamp(left / span, 0, 1)]; };
const kindTag = {patch:'Cables', ten:'10G ports', wifi:'Wifi', vlan:'VLAN', choice:'Question'};
const vidOf = t => t.vid ?? (t.vlan && t.vlan.id);
const vlanBox = (vid, t) => {
  const v = (S.vlans || {})[vid]; if (!v) return '';
  const ok = q('vlanOk', {ok:false, missing:[]}, vid), miss = arr(ok.missing), job = jobs(j => j.vid === vid || String(j.kind).startsWith('tag') && j.arg === vid)[0];
  const evb = ok.why === 'evpn' && !jobFor('evpn') && !hasJob('evpn');
  return `<div class="box soft" data-k="v${esc(vid)}"${t ? ' style="margin-top:8px"' : ''}><div class="nm">VLAN ${esc(vid)} “${esc(v.name)}” ${ok.ok ? '<span class="tag ok">works</span>' : '<span class="tag warn">not through</span>'}</div>
    <div class="tx">${t ? '' : 'For ' + esc(v.team) + '. '}From the core to ${arr(v.spots).map(s => esc(endName(s))).join(', ')}.${miss.length ? ` Not tagged yet on <b>${miss.map(s => esc(endName(s))).join(', ')}</b>.` : ok.why === 'evpn' ? ' Tagged everywhere, but <b>East and West do not share VLANs</b> until EVPN runs between the cores.' : ok.why === 'fritz' ? ' The Fritten!Box has never heard of VLANs. This one needs a real core.' : ''}</div>
    ${job ? jobRow(job) : ok.ok ? '' : ok.why ? evb && S.paths && S.paths.cwce ? `<div class="btns">${btn('Set up EVPN', 'evpn', [], 'sm')}</div>` : '' : `<div class="btns">${btn('Tag the path<small>one crew, only where needed</small>', 'tagPath', [vid], 'sm')}${sure('Tag it everywhere<small>instant, big broadcast domain</small>', 'Really everywhere?<small>a loop would reach every hall</small>', 'tagAll', [vid], 'sm ghost')}</div>`}</div>`;
};
const ticket = (t, brief) => {
  const [left, p] = tixLeft(t), vid = vidOf(t), work = t.state === 'work', sp = arr(t.spots), job = work && jobs(j => j.ticket === t.id || j.tid === t.id || j.tk === t.id)[0];
  const no = sp.find(s => !(S.sw && S.sw[s]) && spotOf(s));
  return `<div class="box ${work ? 'soft' : ''}" data-k="k${esc(t.id)}"><div class="eyebrow">${esc(t.team)} · ${kindTag[t.kind] || 'Request'}${t.n ? ' × ' + t.n : ''}</div><div class="nm">${esc(t.title)}</div><div class="tx">${esc(t.text)}</div>
    ${sp.length && !brief ? `<div class="btns">${sp.map(s => btn(esc(endName(s)), 'go', [spotOf(s) ? 'spot' : 'core', s], 'sm ghost')).join('')}</div>` : ''}
    ${work ? `<div class="meta" style="margin-top:7px"><b>${t.kind === 'vlan' ? 'Accepted. It counts once the VLAN reaches every spot.' : 'A crew is on it.'}</b></div>${job ? bar(job.dur ? 1 - job.left / job.dur : 0, 'me') : ''}` : ''}
    <div style="margin-top:7px">${bar(p, 'thin ' + (left < 3 ? 'bad' : p < .5 ? 'warn' : ''))}<div class="meta ${left < 3 ? 'bad' : ''}">${left > 0 ? dur(left) + ' left to answer' : 'Out of time'}</div></div>
    ${no && !work && t.kind !== 'choice' ? `<div class="meta bad">No switch yet at ${esc(endName(no))}.</div>` : ''}
    ${vid != null && (S.vlans || {})[vid] ? vlanBox(vid, t) : ''}${!work && !no && tixWhy(t) ? `<div class="meta bad">${esc(tixWhy(t))}</div>` : ''}
    ${work ? '' : t.kind === 'choice' && arr(t.opts).length ? `<div class="choice" style="margin-top:9px">${t.opts.map((o, i) => btn(esc(o.label) + (o.sub ? `<small>${esc(o.sub)}</small>` : ''), 'ticket', [t.id, i], 'ghost')).join('')}</div>`
      : `<div class="btns">${btn(t.kind === 'vlan' ? 'Accept' : 'Send a crew', 'ticket', [t.id, 'do'], 'sm')}${btn('Decline kindly', 'ticket', [t.id, 'no'], 'sm ghost')}</div>`}</div>`;
};
const tix = () => {
  const o = openTix().sort((a, b) => a.due - b.due), w = arr(S.tickets).filter(t => t.state === 'work'), done = arr(S.tickets).filter(t => t.state === 'done').length, missed = arr(S.tickets).filter(t => t.state === 'missed').length;
  const vs = Object.keys(S.vlans || {}), inTix = new Set([...o, ...w].map(t => String(vidOf(t))));
  return `<section data-k="o"><h3>Requests <span class="sidenote">${done} solved${missed ? ', ' + missed + ' missed' : ''}</span></h3>${o.length ? o.map(t => ticket(t)).join('') : '<div class="empty">No open tickets. That never lasts.</div>'}</section>` +
    (w.length ? `<section data-k="w"><h3>In progress</h3>${w.map(t => ticket(t)).join('')}</section>` : '') +
    `<section data-k="v"><h3>Team VLANs</h3>${vs.length ? vs.map(v => inTix.has(v) ? '' : vlanBox(isNaN(v) ? v : +v)).join('') || '<div class="empty">They all belong to the tickets above.</div>' : '<div class="empty">Some teams want their own network from the core to a few switches. Every switch on the way needs the tag. Their VLANs show up here.</div>'}</section>`;
};

const stockRow = (k, n, note, tot, ic) => { const l = q('left', 0, k); return `<div class="row" data-k="g${k}">${ic || ''}<div class="grow"><div class="nm">${esc(n)}</div><div class="meta">${esc(note)}</div>${bar(tot ? l / tot : 0, 'thin ' + (l ? '' : 'off'))}</div><div class="val" style="font:800 19px var(--display);text-align:right;min-width:48px" >${l}<small class="meta"> / ${tot}</small></div></div>`; };
const PARTS = {
  o100:['100G optics', 'Pairs. For the uplinks that carry whole halls.'], o40:['40G optics', 'Pairs. The workhorse between switches and core.'], o10:['10G optics', 'Pairs. Plenty of them, for good reason.'],
  drum:['Fiber drums', 'Your own cable when the house fiber lies to you. Comes back after teardown.'], ap:['A-Rumba access points', 'Same pool, freshly renewed: Wi-Fi 6 and 6E. A Purr nearby powers them.'],
  inj:['PoE injectors', 'Power for one access point where no Purr is near.'], srv:['Servers', `Room for ${D.SLOTS_PER_SRV || 2} services each.`],
};
const gear = () => `<section><h3>Switches <span class="sidenote">left / in the truck</span></h3><p class="lead">Nearly all of it is lent by the event infrastructure pool, as at the real congress (<a href="https://eventinfra.org/equipment" target="_blank" rel="noopener noreferrer">eventinfra.org</a>). No money, no deals: what is in the truck is all there is.</p>${Object.entries(D.MODELS).map(([k, m]) => stockRow(k, m.n, m.note || '', m.qty, swIcon(m, k))).join('')}</section>
  <section><h3>Optics and fiber</h3>${['o100', 'o40', 'o10', 'drum'].filter(k => k in D.STOCK).map(k => stockRow(k, ...PARTS[k], D.STOCK[k])).join('')}</section>
  <section><h3>Wifi and servers</h3>${['ap', 'inj', 'srv'].filter(k => k in D.STOCK).map(k => stockRow(k, ...PARTS[k], D.STOCK[k])).join('')}</section>
  <section><h3>What keeps angels going</h3><div class="kv"><span>Food vouchers</span><b>${S.vou ?? 0}</b></div><div class="kv"><span>Bottles of mate</span><b>${Math.round(S.mate || 0)}</b></div><div class="kv"><span>Bottles of beer</span><b>${Math.round(S.beer || 0)}</b></div><div class="btns">${btn('Ask Heaven for angels', 'angels', [], 'sm')}</div></section>`;

const see = () => q('seesLoad', false);
const loadBar = l => see() && l ? `${bar(pct(l), 'thin ' + barCls(pct(l)))}<div class="meta">${loadTxt(l)}</div>` : '';
const pathState = p => { const v = (S.paths || {})[p]; return v === 'down' ? ['down', 'bad'] : v ? ['lit', 'ok'] : ['dark', '']; };
const jobFor = (kind, id) => jobs(j => j.kind === kind && [j.id2, j.arg, j.target, j.core, j.path, j.up, j.svc, j.what, j.ref, j.x].includes(id) || j.key === kind + ':' + id)[0];
const coreRow = id => { const c = D.CORES[id], on = (S.cores || {})[id], job = jobFor('core', id); return `<div class="row" data-k="c${id}"><span class="dot ${on ? 'ok' : ''}"></span><button type="button" class="grow rowgo" ${attr('go', ['core', id])}><div class="nm">${esc(c.n)}</div><div class="meta">${esc(c.where)}. ${esc(c.hw || '')}</div></button>${on ? '<span class="tag ok">running</span>' : job ? `<span class="tag warn">in progress</span>` : btn(`Install<small>${dur(c.asks * D.WORK)}</small>`, 'core', [id], 'sm')}</div>`; };
const evpnRow = () => { const rdy = S.cores && S.cores.cw && S.cores.ce && S.paths.cwce; return `<div class="row" data-k="evpn"><span class="dot ${S.evpn ? 'ok' : ''}"></span><div class="grow"><div class="nm">${D.EVPN.n}</div><div class="meta">Carries team VLANs from core to core. The Purrs then tag themselves.</div></div>${S.evpn ? '<span class="tag ok">running</span>' : hasJob('evpn') ? '<span class="tag warn">in progress</span>' : btn(`Set it up<small>${rdy ? dur(D.EVPN.asks * D.WORK) : 'needs the ring'}</small>`, 'evpn', [], 'sm')}</div>`; };
const fritzRow = () => { const f = q('fritz', {st:2}); if (f.st === 2) return ''; const load = f.load || 0; return `<div class="row" data-k="fritz">${CROWD.friesPic(46)}<div class="grow"><div class="nm">${D.FRITZ.n}</div><div class="meta">${f.st ? `Build-up internet, 250 Mbit/s for everybody. ${f.on && load > .01 ? `${Math.min(100, Math.round(load / D.FRITZ.cap * 100))} % in use. ` : ''}Leaves when Core West has a way out.` : 'From Kaktus’s hallway. One phone line, four ports, 250 Mbit/s.'}</div></div>${f.st ? '<span class="tag ok">online</span>' : f.job ? '<span class="tag warn">in progress</span>' : btn(`Plug it in<small>${dur(D.FRITZ.asks * D.WORK)}</small>`, 'fritz', [], 'sm')}</div>`; };
const pathRow = id => { const p = D.PATHS[id], [st, cl] = pathState(id), ready = S.cores && S.cores[p.a] && S.cores[p.b], job = jobFor('path', id); return `<div class="row" data-k="p${id}"><span class="dot ${cl}"></span><button type="button" class="grow rowgo" ${attr('go', ['path', id])}><div class="nm">${esc(p.n)}</div><div class="meta">${esc(p.note)}</div>${cl === 'ok' ? loadBar(q('pathLoad', null, id)) : ''}</button>${st === 'lit' ? '<span class="tag ok">lit</span>' : st === 'down' ? '<span class="tag bad">down</span>' : job ? '<span class="tag warn">in progress</span>' : btn(`Light it<small>${ready ? dur(p.asks * D.WORK) : 'both ends first'}</small>`, 'path', [id], 'sm')}</div>`; };
const WGT = ['Backup', 'Some', 'More', 'Most'];
const upRow = id => { const u = D.UPS[id], s = (S.ups || {})[id] || {}, l = q('upLoad', null, id), job = jobFor('bgp', id); const pop = D.CORES[u.pop] || {}; return `<div class="box" data-k="u${id}"><div class="row" style="padding:0;border:0"><span class="dot ${s.down ? 'bad' : s.up ? 'ok' : ''}"></span><button type="button" class="grow rowgo" ${attr('go', ['up', id])}><div class="nm">${esc(u.n)} <span class="meta">AS${u.asn}</span></div><div class="meta">${esc(u.kind)}, ${u.cap}G at ${esc(pop.n || u.pop)}</div></button>${s.down ? '<span class="tag bad">down</span>' : s.up ? '<span class="tag ok">BGP up</span>' : job ? '<span class="tag warn">in progress</span>' : btn('Start BGP', 'bgp', [id], 'sm')}</div>
  ${s.up ? `${s.down ? '' : loadBar(l)}<div class="segc" role="group" aria-label="How much traffic ${esc(u.n)} should get">${WGT.map((w, i) => `<button type="button" class="${(s.w ?? 1) === i ? 'on' : ''}" aria-pressed="${(s.w ?? 1) === i}" ${attr('weight', [id, i])}>${w}</button>`).join('')}</div>` : ''}</div>`; };
const slotsUsed = () => Object.entries(D.SVCS).reduce((a, [k, s]) => a + (s.slots || 1) * ((S.svc || {})[k] || 0), 0);
const svcRow = id => { const s = D.SVCS[id], n = (S.svc || {})[id] || 0, tot = (D.STOCK.srv || 0) * (D.SLOTS_PER_SRV || 2), job = jobFor('svc', id); return `<div class="row" data-k="s${id}"><div class="grow"><div class="nm">${esc(s.n)} ${n ? '' : `<span class="tag ${job ? 'warn' : 'pale'}">${job ? 'in progress' : 'not running'}</span>`}${n === 1 && job ? '<span class="tag warn">in progress</span>' : ''}</div><div class="meta">${esc(s.why)}</div></div><div class="step">${btn('−', 'svc', [id, -1], 'ghost', !n, `aria-label="One copy of ${esc(s.n)} less"`)}<b class="n">${n}</b>${btn('+', 'svc', [id, 1], '', slotsUsed() >= tot, `aria-label="One copy of ${esc(s.n)} more, ${dur(s.hrs * D.WORK)} of work"`)}</div></div>`; };
const core = () => { const tot = (D.STOCK.srv || 0) * (D.SLOTS_PER_SRV || 2), used = slotsUsed(); return (isPhone() ? `<div class="btns" style="margin:0 0 10px">${btn('What is left in the truck', 'tab', ['gear'], 'sm ghost')}</div>` : '') + (S.fb !== 2 ? `<section><h3>Build-up internet</h3>${fritzRow()}</section>` : '') + `<section><h3>Core routers <span class="sidenote">AS13020</span></h3>${Object.keys(D.CORES).map(coreRow).join('')}</section>
  <section><h3>Backbone</h3>${Object.keys(D.PATHS).map(pathRow).join('')}${evpnRow()}</section>
  <section><h3>Upstreams</h3><p class="lead">${see() ? 'Choose who carries most of the traffic. Backup only gets some when the others are gone.' : 'You cannot see loads yet. Start monitoring below.'}</p>${Object.keys(D.UPS).map(upRow).join('')}</section>
  <section><h3>Services <span class="sidenote">${used} of ${tot} slots</span></h3><p class="lead">Two copies mean one may die. ${tot - used ? `Room for ${tot - used} more.` : 'The servers are full.'}</p>${Object.keys(D.SVCS).map(svcRow).join('')}</section>` + ocs() + pals(); };
/* the other operation centers, at the end of the Core list */
const QL = v => v == null ? ['no rack', 'pale'] : v >= 1080 ? [String(v), 'ok'] : v ? [String(v), 'warn'] : ['0', 'bad'];
const stageRow = id => { const v = q('stream', null, id), on = q('online', false, id), job = jobFor('rack', id), [t, c] = QL(v); return `<div class="row" data-k="st${id}"><span class="dot ${v == null ? '' : c}"></span><button type="button" class="grow rowgo" ${attr('go', ['spot', id])}><div class="nm">Stage “${D.STAGES[id]}”</div><div class="meta">${v == null ? on ? 'Waiting for its video rack' : 'Has to be online first' : v ? S.phase === 'event' ? q('talks', false) ? 'On air' : 'Ready for the next talk' : 'Test picture' : 'No picture'}</div></button>${v != null || S.phase === 'tear' || S.phase === 'over' ? `<span class="tag ${c}">${t}</span>` : job ? '<span class="tag warn">in progress</span>' : btn(`Bring the rack<small>${dur(D.WORK)}</small>`, 'rack', [id], 'sm', !on)}</div>`; };
const dectBox = () => { const at = (S.poc || {}).at || {}, n = Object.keys(at).length, nx = arr(q('dectNext', [])), job = hasJob('dect'); return `<div class="facts">${D.DECT.map(id => fact(esc(endName(id)), !at[id] ? '' : q('dect', false, id) ? 'ok' : 'bad')).join('')}</div>${n < D.DECT.length && S.phase !== 'tear' && S.phase !== 'over' ? `<div class="btns">${job ? '<span class="tag warn">in progress</span>' : btn(nx.length ? `Hang up ${nx.length > 1 ? 'the next two' : 'the next one'}<small>${esc(nx.map(endName).join(', '))}</small>` : 'Hang up antennas<small>these halls have to be online first</small>', 'dect', [], 'sm', !nx.length)}</div>` : ''}`; };
const ocs = () => `<section data-k="voc"><h3>C3VOC, the video team <span class="sidenote">${q('streams', 0)} of 5 streams${q('video', 0) ? ` · ${q('video', 0)} Gbit/s` : ''}</span></h3><p class="lead">They film every talk, and nobody here uses more bandwidth: 5 Gbit/s for each stage on air. Two good streams or more, and their cameras also show who pulled which cable.</p>${Object.keys(D.STAGES).map(stageRow).join('')}</section>
  <section data-k="poc"><h3>C3POC, the phone team <span class="sidenote">${Math.round(q('phones', 0) * 6)} of 6 antennas</span></h3><p class="lead">Angels with a phone work faster, and people call when something breaks.</p>${dectBox()}</section>`;
const friendRow = id => { const f = D.FRIENDS[id], why = q('friendWhy', '', id), up = q('online', false, f.at), on = q('favour', false, id); return `<div class="row" data-k="fr${id}"><span class="dot ${up ? 'ok' : ''}"></span><button type="button" class="grow rowgo" ${attr('go', ['spot', f.at])}><div class="nm">${esc(f.n)}</div><div class="role">${esc(f.role)}</div><div class="meta">${on ? `Helping, ${dur(S.fav.on[id] - S.t)} left` : esc(f.gives)}</div></button>${on ? '<span class="tag ok">helping</span>' : !up ? '<span class="tag pale">offline</span>' : btn('Ask', 'favour', [id], 'sm', !!why, why ? `title="${esc(why)}"` : '')}</div>`; };
const pals = () => { const asked = S.fav.day === S.day; return `<section data-k="pals"><h3>Old friends <span class="sidenote">${q('friendsUp', []).length} of ${Object.keys(D.FRIENDS).length} online</span></h3><p class="lead">${asked ? 'You have had your favour for today. They are looking forward to tomorrow.' : 'Teams that have been here for ages. Ask one of them a day for a favour, for two bottles of mate.'}</p>${Object.keys(D.FRIENDS).map(friendRow).join('')}</section>`; };
const palHere = id => { const f = S.phase === 'over' ? [] : Object.keys(D.FRIENDS).filter(k => D.FRIENDS[k].at === id); return f.length ? `<section data-k="pal"><h3>Who lives here</h3>${f.map(friendRow).join('')}</section>` : ''; };
const ocHere = id => { const st = D.STAGES[id], an = D.DECT.includes(id); return !st && !an || S.phase === 'over' ? '' : `<section data-k="oc"><h3>${st ? 'Stage of the C3VOC' : 'Phone antenna of the C3POC'}</h3>${st ? stageRow(id) : `<div class="row"><div class="grow meta">${!((S.poc || {}).at || {})[id] ? 'One of their six antennas belongs here.' : q('dect', false, id) ? 'It hangs, and it rings.' : 'It hangs, and it is silent.'}</div>${!((S.poc || {}).at || {})[id] && !hasJob('dect') && arr(q('dectNext', [])).includes(id) ? btn('Hang it up', 'dect', [], 'sm') : ''}</div>`}</section>`; };
const left = () => `<div class="tabs" role="tablist">${TABS.map(([k, n]) => `<button type="button" role="tab" aria-selected="${U.tab === k}" class="${U.tab === k ? 'on' : ''}" ${attr('tab', [k])}>${n}${cnt(k)}</button>`).join('')}</div>
  <div class="ph phoneonly"><div class="grow"><h2>${(TABS.find(t => t[0] === U.tab) || [])[1]}</h2></div><button type="button" class="x" ${attr('close')} aria-label="Close">×</button></div>
  <div class="scroll" data-k="sc${U.tab}">${coachStrip()}${({todo, tix, gear, core}[U.tab] || todo)()}</div>`;

/* ---------- right inspector ---------- */
const head = (eye, name, facts, eyeGo) => `<div class="ph"><div class="grow">${eyeGo ? `<button type="button" class="eyebrow" ${attr('go', eyeGo)}>${eye}</button>` : `<div class="eyebrow">${eye}</div>`}<h2>${name}</h2>${facts ? `<div class="facts">${facts}</div>` : ''}</div><button type="button" class="x" ${attr('close')} aria-label="Close">×</button></div>`;
const fact = (t, c = '') => `<span class="fact ${c}">${t}</span>`;
const fitsOf = (m, s) => {
  const f = [], want = s.seats + (s.ap || 0), seats = m.ports;
  if (s.ten) f.push([!!m.ten, m.ten ? '10G ports' : 'only 1G ports']); else if (m.ten) f.push([true, '10G ports']);
  f.push([seats >= want, seats >= want ? `${m.ports} ports` : `${m.ports} ports, wants ${want}`]);
  const by = !m.dist && q('feeder', null, s.hall, 1), own = by === s.id; if (m.dist) f.push([true, `powers wifi in ${esc(hallName(s.hall))} and next door`]); else if (s.ap) f.push([!!(m.poe || by && !own), m.poe ? 'powers its own access points' : by && !own ? 'wifi power comes from the Purr nearby' : `no PoE, needs ${s.ap} injectors`]);
  f.push([m.up >= s.w * 1.2, `${m.up}G uplink`]);
  if (!m.vl) f.push([false, 'no VLANs']); else if (m.vl < 10) f.push([false, `only ${m.vl} VLANs`]);
  if (!m.hard) f.push([false, 'cannot be hardened']);
  return f;
};
/* how badly a model fits: what is missing, then what it is a waste of. One Purr per neighbourhood, Panthers for the data center, 10G for stages. */
const misfit = (m, s, f = fitsOf(m, s)) => { const by = q('feeder', null, s.hall, 1), stage = /^Stage/.test(s.n);
  return f.filter(x => !x[0]).length + (s.ten && !m.ten ? 5 : 0) + (m.ten && !s.ten && !stage ? .5 : 0) - (m.ten && stage ? .8 : 0) + (m.dc ? s.ten ? -.5 : .9 : 0) + (m.dist ? by && by !== s.id ? .9 : -.2 : 0) + (m.slow ? .2 : 0); };
const modelCards = (s, act, cur) => {
  const all = Object.entries(D.MODELS).filter(([k]) => k !== cur).map(([k, m]) => { const f = fitsOf(m, s); return {k, m, f, left:q('left', 0, k), miss:f.filter(x => !x[0]).length, bad:misfit(m, s, f)}; }).sort((a, b) => (b.left > 0) - (a.left > 0) || a.bad - b.bad);
  const show = all.filter((x, i) => U.folds.models || i < 3 && x.left > 0), why = x => x.miss < 1 ? 'does everything they want' : 'the closest we have';
  return `<div class="opts">${show.map(({k, m, f, left, miss}, i) => `<button type="button" class="opt ${i ? '' : 'rec'}${U.hot && U.hot(act, [s.id, k]) ? ' coachy' : ''}" data-k="m${k}" ${attr(act, [s.id, k])}${left > 0 ? '' : ' disabled'}>${swIcon(m, k)}<span class="grow">${i || left <= 0 ? '' : `<span class="best">Best fit: ${why({miss})}</span>`}<span class="nm">${esc(m.n)}</span><span class="fits">${f.filter((x, n) => i === 0 || U.folds.models || !x[0]).map(([ok, t]) => `<span class="fit ${ok ? 'ok' : 'no'}">${esc(t)}</span>`).join('')}</span></span><span class="qty">${left}<small>left</small></span></button>`).join('')}</div>${all.length > show.length || U.folds.models ? btn(U.folds.models ? 'Show less' : 'All switches', 'fold', ['models'], 'lnk') : ''}`;
};
const wantRow = (n, has, want, txt, cls) => `<div class="kv"><span>${n}</span><b>${txt}</b></div>${bar(want ? has / want : 1, 'thin ' + (cls ?? (has >= want ? '' : has ? 'warn' : 'bad')))}`;
const spd = n => (n >= 1 ? n + 'G' : n * 1000 + 'M');
const viaTxt = l => l.via === 'pair' ? 'house fiber ' + (l.pair || '') : l.via === 'drum' ? 'our own drum' : 'short local cable';
const wire = l => { const ld = q('load', null, l.id); return `<li class="wire ${l.down ? 'bad' : ''}"><div class="meta"><b>${spd(l.speed)}</b> over ${esc(viaTxt(l))}${l.down ? ', <b class="down">down</b>' : ''}</div>${see() && ld && !l.down ? `${bar(pct(ld), 'thin ' + barCls(pct(ld)))}<div class="meta">${loadTxt(ld)}</div>` : ''}</li>`; };
const chain = id => {
  const path = arr(q('path', [], id)), ids = arr(q('chain', [id], id)); if (!path.length) return '';
  let h = `<li class="hop ${q('online', false, id) ? '' : 'bad'}"><div class="nm">${esc(endName(id))}</div></li>`;
  path.forEach((lid, i) => { const l = linkOf(lid) || {id:lid, speed:0}, nx = l.b || ids[i + 1]; h += wire(l) + `<li class="hop ${D.CORES[nx] ? 'core' : ''}"><div class="nm">${esc(endName(nx))}</div></li>`; });
  return `<ul class="chain">${h}</ul>${path.length > 2 ? `<div class="meta" style="margin-top:6px">${path.length - 1} switches in a row share every uplink above them.</div>` : ''}`;
};
const knownTxt = (r, p) => {
  const st = p ? p.st : r.known;
  return st === 'ok' ? ['traced, good', 'ok'] : st === 'dirty' ? ['traced, dirty: 10G at most until cleaned', 'no'] : st === 'dead' ? ['dead', 'no'] : st === 'other' ? ['really ends in ' + hallName(p && p.other), 'no'] : r.via === 'pair' ? ['nobody has traced it yet', 'no'] : null;
};
const linkFlow = s => {
  const f = U.lf, ts = arr(q('targets', [], s.id)), t = f.b != null && ts.find(x => x.b === f.b);
  const back = btn('Cancel', 'lfoff', [], 'sm ghost');
  if (!t) {
    const rank = x => D.CORES[x.b] ? 0 : (spotOf(x.b) || {}).hall === s.hall ? 1 : 2, grp = ['Core', 'Same hall', 'Other halls'];
    const shown = [0, 1, 2].map(r => [grp[r], ts.filter(x => rank(x) === r)]).filter(x => x[1].length);
    return `<section data-k="lf1"><h3>Uplink to where? <span class="sidenote">step 1 of 2</span></h3>${ts.length ? `<div class="btns" style="margin:0 0 8px">${btn('Pick on the map', 'lfmap', [], 'sm')}${back}</div>${shown.map(([n, xs]) => `<div class="eyebrow" style="margin:9px 0 1px">${n}</div><div class="rows">${xs.map(x => { const ql = D.CORES[x.b] ? null : q('online', false, x.b), hops = D.CORES[x.b] ? 0 : arr(q('path', [], x.b)).length; return `<button type="button" class="row tap" data-k="x${esc(x.b)}" ${attr('lfto', [x.b])}><span class="dot ${ql === false ? 'bad' : 'ok'}"></span><span class="grow"><span class="nm">${esc(x.name || endName(x.b))}</span><br><span class="meta">${ql === false ? 'has no uplink itself' : hops ? plural(hops, 'hop') + ' away' : q('onFritz', false, x.b) ? 'four ports, 1G each' : D.CORES[x.b] ? 'straight to the core' : 'nearby'}, ${plural(arr(x.routes).length, 'way')} to get there</span></span><span class="chev">›</span></button>`; }).join('')}</div>`).join('')}` : `<div class="empty">Nothing to connect to. A core router, or a switch with a free port nearby, has to be there first.</div><div class="btns">${btn('Core routers', 'tab', ['core', 1], 'sm')}${back}</div>`}</section>`;
  }
  const rs = arr(t.routes), ri = clamp(f.ri || 0, 0, Math.max(0, rs.length - 1)), r = rs[ri] || {}, sw = (S.sw || {})[s.id] || {}, own = (D.MODELS[sw.model] || {}).up || 100;
  const sps = arr(r.speeds || t.speeds).filter(v => v <= own && (!r.maxSpeed || v <= r.maxSpeed)), av = v => v === 1 ? 99 : q('left', 0, 'o' + v), sp = sps.includes(f.speed) ? f.speed : sps.find(v => av(v) > 0) ?? sps[0];
  f.now = {via:r.via, pair:r.pair, speed:sp, backup:!!f.backup};
  return `<section data-k="lf2"><h3>To ${esc(t.name || endName(t.b))} <span class="sidenote">step 2 of 2</span></h3><p class="lead">Which way?</p><div class="opts">${rs.map((x, i) => { const p = x.pair && arr(S.pairs).find(y => y.id === x.pair), k = knownTxt(x, p); return `<button type="button" class="opt ${i === ri ? 'on' : ''}" data-k="r${esc(x.via)}${esc(x.pair || i)}" aria-pressed="${i === ri}" ${attr('lfroute', [i])}><span class="grow"><span class="nm">${x.via === 'pair' ? 'House fiber ' + esc(x.pair) : x.via === 'drum' ? 'Unroll a fiber drum' : 'Short cable in the hall'}</span><br><span class="meta">${x.via === 'pair' ? (p ? 'Sticker says ' + esc(endName(p.label)) : esc(x.label)) : esc(x.label && !/^(drum|local)$/i.test(x.label) ? x.label : x.via === 'drum' ? 'Our own cable, no surprises.' : 'No optics drama, same room.')}${x.note ? ' ' + esc(x.note) : ''}</span>${k || x.via === 'drum' ? `<span class="fits">${k ? `<span class="fit ${k[1]}">${esc(k[0])}</span>` : ''}${x.via === 'drum' ? `<span class="fit ${q('left', 0, 'drum') ? 'ok' : 'no'}">${plural(q('left', 0, 'drum'), 'drum')} left</span>` : ''}</span>` : ''}</span></button>`; }).join('') || '<div class="empty">No way there right now.</div>'}</div>
    ${r.via === 'pair' && r.pair && (arr(S.pairs).find(y => y.id === r.pair) || {}).st === '?' ? `<div class="btns">${btn('Trace it first', 'trace', [r.pair], 'sm ghost')}</div>` : ''}
    ${sps.length ? `<p class="lead" style="margin:11px 0 0">How fast? This switch can do up to ${spd(own)}.</p><div class="segc" role="group" aria-label="Speed">${sps.map(v => `<button type="button" class="${v === sp ? 'on' : ''}" aria-pressed="${v === sp}" ${attr('lfspeed', [v])}${av(v) > 0 ? '' : ' disabled'}>${spd(v)}${v > 1 ? `<br><small style="font:700 10.5px var(--body)">${plural(av(v), 'pair')} left</small>` : ''}</button>`).join('')}</div>` : ''}
    <div class="btns">${btn(f.backup ? 'Connect as backup' : 'Send a crew', 'lfgo', [], '', !rs.length || !sps.length)}${btn('Back', 'lfto', [null], 'ghost')}${back.replace('sm ghost', 'lnk')}</div></section>`;
};
const uplinks = (s, sw) => {
  const ls = arr(S.links).filter(l => l.a === s.id), below = arr(S.links).filter(l => l.b === s.id), pend = jobs(j => j.spot === s.id && j.kind === 'link'), on = q('path', [], s.id).length;
  return `<section data-k="up"><h3>Uplink</h3>${on ? chain(s.id) : `<div class="empty">${ls.length ? 'No working way to the core.' : pend.length ? 'A crew is pulling the first cable.' : 'Not connected yet. Without an uplink this is a warm box with lights.'}</div>`}
    ${ls.length ? `<div class="rows" style="margin-top:6px">${ls.map(l => `<div class="row" data-k="e${esc(l.id)}"><div class="grow"><div class="nm">${l.backup ? 'Backup' : 'Uplink'} to ${esc(endName(l.b))} ${l.down ? '<span class="tag bad">down</span>' : ''}</div><div class="meta">${spd(l.speed)}, ${esc(viaTxt(l))}</div></div>${sure('Unplug', 'Sure?', 'unlink', [l.id], 'sm ghost')}</div>`).join('')}</div>` : ''}
    ${ls.length || pend.length ? `<div class="btns">${pend.length ? '' : btn('Second uplink as backup', 'lfon', [s.id, true], 'sm ghost')}</div>` : recBox(s)}
    ${below.length ? `<div class="meta" style="margin-top:8px">Also feeds ${below.map(l => `<b>${esc(endName(l.a))}</b>`).join(', ')}.</div>` : ''}</section>`;
};
const spotPanel = id => {
  const s = spotOf(id); if (!s) return head('', 'Unknown spot');
  const sw = (S.sw || {})[id], open = q('isOpen', true, s.hall), [v, qn, qc] = sw ? qual(id) : [0, 'No switch yet', ''], why = q('why', '', id), H = hallOf(s.hall) || {}, m = sw && D.MODELS[sw.model] || {}, prt = q('ports', {}, id);
  const js = jobs(j => j.spot === id), tk = arr(S.tickets).filter(t => (t.state === 'open' || t.state === 'work') && arr(t.spots).includes(id)), inc = openInc().filter(i => i.spot === id || i.hall === s.hall && !i.spot);
  const first = arr(q('path', [], id))[0], fl = first && linkOf(first), top = head(esc(H.n || s.hall) + (s.lvl ? ', upstairs' : ''), esc(s.n), sw ? fact(`${qn}${v ? ' ' + Math.round(v * 100) + '%' : ''}`, qc) + fact(esc(m.n || sw.model)) + (sw.built === false ? fact('on its way', 'warn') : sw.on === false ? fact('switched off', 'warn') : '') + (sw.dead ? fact('fainted', 'bad') : '') + (sw.hard ? fact('hardened', 'ok') : '') : fact(open ? 'No switch yet' : `We get in on ${20 + (H.opens || 0)} Dec`, open ? 'warn' : 'low'), ['hall', s.hall]);
  const jb = js.length ? `<section data-k="jb"><h3>Happening here</h3><div class="rows">${js.map(jobRow).join('')}</div></section>` : '';
  const placing = js.some(j => j.kind === 'place' || j.kind === 'swap');
  if (U.lf && U.lf.spot === id && sw) return top + `<div class="scroll" data-k="lf${U.lf.b != null ? 2 : 1}">${linkFlow(s)}</div>`;
  if (U.swap === id && sw) return top + `<div class="scroll" data-k="swap"><section><h3>Swap for which one?</h3><p class="lead">The old switch goes back into the crate. Cables stay, the hall is offline while the crew works.</p>${modelCards(s, 'swap', sw.model)}<div class="btns">${btn('Keep the old one', 'swapoff', [], 'ghost')}</div></section></div>`;
  const wants = `<section data-k="wa"><h3>What they want here</h3>${sw ? wantRow('Wired seats', Math.max(0, (m.ports || 0) - (sw.ap || 0)), s.seats, `${s.seats} wanted, ${m.ports || '?'} ports`) + (prt.total ? `<div class="meta">${prt.used} of ${prt.total} ports in use</div>` : '') + wantRow('Access points', sw.ap || 0, s.ap, `${sw.ap || 0} of ${s.ap}`) + wantRow('Traffic when busy', fl ? fl.speed : 0, s.w, `${g(s.w)} Gbit/s, ${fl ? spd(fl.speed) + ' uplink' : 'no uplink'}`)
      : `<div class="facts">${fact(s.ten ? s.seats + ' × 10G ports' : s.seats + ' wired seats')}${s.ap ? fact(plural(s.ap, 'access point')) : ''}${fact(g(s.w) + ' Gbit/s when busy')}</div>`}
      ${s.ten ? '<div class="meta" style="margin-top:5px">People bring servers here. Only a switch with 10G ports will do.</div>' : ''}${s.keep ? `<div class="meta" style="margin-top:5px">Still needed during teardown, until ${when(s.keep)}.</div>` : ''}
      ${sw && why ? `<div class="why" style="margin-top:7px">${esc(why)}</div>` : ''}</section>`;
  const tks = (inc.length ? `<section data-k="in"><h3>Trouble here</h3>${inc.map(incCard).join('')}</section>` : '');
  const tk2 = tk.length ? `<section data-k="tk"><h3>Tickets here</h3>${tk.map(t => ticket(t, 1)).join('')}</section>` : '';
  if (!sw) return top + `<div class="scroll" data-k="s${id}">${tks}${jb}${placing ? '' : wants}${placing ? '' : `<section data-k="mo"><h3>Which switch?</h3>${open ? '' : `<p class="why">The hall is still closed for us. We get the key on ${20 + (H.opens || 0)} December.</p>`}${S.phase === 'tear' || S.phase === 'over' ? '<div class="empty">Teardown. Nothing new goes up now.</div>' : open ? usualBox(s) + modelCards(s, 'place') : ''}</section>`}${tk2}</div>`;
  const max = Math.max(s.ap || 0, sw.ap || 0), need = (s.ap || 0) - (sw.ap || 0), by = !m.poe && q('feeder', null, s.hall, 1), noPoe = !m.poe && !by, dark = sw.on !== false && (sw.ap || 0) - q('lit', sw.ap || 0, id), apJob = js.some(j => j.kind === 'ap'), tgt = clamp(U.apn && U.apn.id === id ? U.apn.n : sw.ap || 0, 0, 40);
  const aps = `<section data-k="ap"><h3>Access points <span class="sidenote">${q('left', 0, 'ap')} left in the crates</span></h3><div class="row" style="padding-top:2px;border:0"><div class="step">${btn('−', 'apn', [id, tgt - 1], 'ghost', tgt <= 0, 'aria-label="One access point less"')}<b class="n">${tgt}</b>${btn('+', 'apn', [id, tgt + 1], 'ghost', tgt >= 40, 'aria-label="One access point more"')}</div><div class="grow meta">They want ${s.ap || 'none'}.${by ? ` Power comes from the Purr at ${esc(endName(by))}.` : noPoe && max ? ` No PoE here: put a Purr in this hall or next door, or use an injector each (${q('left', 0, 'inj')} left).` : m.dist ? ' This Purr also powers the wifi around it.' : ''}</div></div>${dark > 0 ? `<div class="why">${plural(dark, 'access point is', 'access points are')} without power.</div>` : ''}
    <div class="btns">${tgt !== (sw.ap || 0) ? btn(tgt > (sw.ap || 0) ? `Hang up ${tgt - (sw.ap || 0)}` : `Take down ${(sw.ap || 0) - tgt}`, 'apgo', [id, tgt]) : need > 0 && !apJob ? btn(`Deploy the wanted ${s.ap}`, 'apgo', [id, s.ap]) : ''}</div></section>`;
  const vl = Object.keys(S.vlans || {}), here = arr(sw.vl);
  const vls = `<section data-k="vl"><h3>VLANs on this switch ${m.vl != null ? `<span class="sidenote">${here.length} of ${m.vl > 999 ? 'many' : m.vl}</span>` : ''}</h3>${!m.vl ? '<div class="empty">This one has never heard of VLANs.</div>' : vl.length ? `<p class="lead">Dashed ones should pass through here. Tap to tag or untag.</p><div class="btns" style="margin-top:0">${vl.map(x => { const vv = S.vlans[x], y = isNaN(x) ? x : +x, on = here.map(String).includes(x), nd = arr(q('vlanOk', {}, y).missing).includes(id); return `<button type="button" class="vch ${on ? 'on' : ''} ${nd ? 'need' : ''}" data-k="${esc(x)}" aria-pressed="${on}" ${attr('tag', [y, id, !on])}>${esc(x)} ${esc(vv.name)}</button>`; }).join('')}</div>` : '<div class="empty">No team VLANs yet. Only the usual ones for users, wifi and management.</div>'}</section>`;
  const care = `<section data-k="ca"><h3>Look after it</h3><div class="rows"><div class="row"><div class="grow"><div class="nm">Harden the config</div><div class="meta">${sw.hard ? 'Loop protection, DHCP snooping and RA guard are on.' : m.hard === 0 ? 'No config on this one, so no protection either.' : 'Loop protection, DHCP snooping, RA guard. Boring, and it saves the evening.'}</div></div>${sw.hard ? '<span class="tag ok">done</span>' : m.hard === 0 ? '' : js.some(j => j.kind === 'harden') ? '<span class="tag warn">in progress</span>' : btn('Harden', 'harden', [id], 'sm')}</div></div><div class="btns">${btn('Swap for another model', 'swapon', [id], 'sm ghost')}${sure('Pull the switch', 'Really pull it?', 'pull', [id], 'sm ghost')}</div></section>`;
  return top + `<div class="scroll" data-k="s${id}">${tks}${restBox(s, sw)}${jb}${q('online', false, id) ? persona(id) : ''}${uplinks(s, sw)}${ocHere(id)}${palHere(id)}${aps}${wants}${tk2}${care}${vls}${q('online', false, id) ? '' : persona(id)}</div>`;
};
const PST = {'?':['not traced', 'pale'], ok:['good', 'ok'], dirty:['dirty', 'warn'], dead:['dead', 'bad'], other:['mislabelled', 'warn']};
const hallPanel = id => {
  const h = hallOf(id); if (!h) return head('', 'Unknown hall');
  const open = q('isOpen', true, id), sps = Object.values(D.SPOTS).filter(s => s.hall === id), prs = arr(S.pairs).filter(p => p.hall === id), nsw = sps.filter(s => S.sw && S.sw[s.id]).length, inc = openInc().filter(i => i.hall === id || (spotOf(i.spot) || {}).hall === id), late = sps.filter(s => s.keep && S.t < s.keep && S.sw && S.sw[s.id]);
  const packing = jobs(j => j.kind === 'strip' && [j.hall, j.arg, j.spot].includes(id))[0];
  return head(h.lvl ? 'Upstairs' : 'Hall', esc(h.n), fact(esc(h.sub)) + (open ? fact(`${nsw} of ${plural(sps.length, 'switch', 'switches')} up`, nsw === sps.length ? 'ok' : '') : fact(`opens for us on ${20 + (h.opens || 0)} Dec`, 'low'))) + `<div class="scroll" data-k="h${id}">
    ${S.phase === 'tear' ? `<section data-k="st"><h3>Teardown</h3>${packing ? jobRow(packing) : nsw ? `${late.length ? `<p class="why">Still needed: ${late.map(s => `${esc(s.n)} until ${when(s.keep)}`).join(', ')}.</p>` : '<p class="lead">Nobody needs this hall any more.</p>'}<div class="btns">${late.length ? sure('Strip this hall', 'They will notice. Strip it?', 'strip', [id], '') : btn('Strip this hall', 'strip', [id])}</div>` : '<div class="empty">Empty and swept. Lovely.</div>'}</section>` : ''}
    ${inc.length ? `<section data-k="in">${inc.map(incCard).join('')}</section>` : ''}
    <section data-k="sp"><h3>Spots</h3><div class="rows">${sps.map(s => { const sw = (S.sw || {})[s.id], [, n, c] = sw ? qual(s.id) : [0, jobs(j => j.spot === s.id && j.kind === 'place').length ? 'A crew is on the way' : 'No switch yet', '']; return `<button type="button" class="row tap" data-k="${s.id}" ${attr('go', ['spot', s.id])}><span class="dot ${c}"></span><span class="grow"><span class="nm">${esc(s.n)}</span><br><span class="meta">${n}${sw ? ', ' + esc((D.MODELS[sw.model] || {}).n || '') : `, wants ${s.seats} seats and ${plural(s.ap, 'AP')}`}</span></span><span class="chev">›</span></button>`; }).join('')}</div></section>
    <section data-k="fi"><h3>House fiber</h3>${prs.length ? `<p class="lead">The labels are from an earlier decade. Tracing tells you where a pair really ends.</p>${sureTrace(prs)}<table class="tbl"><thead><tr><th>Pair</th><th>Sticker says</th><th>We know</th><th></th></tr></thead><tbody>${prs.map(pairRow).join('')}</tbody></table>` : '<div class="empty">No house fiber in here. Bring a drum, or hop over a neighbour.</div>'}</section></div>`;
};
const sureTrace = prs => { const n = prs.filter(p => p.st === '?' && !pairJob(p.id)); return n.length > 1 ? `<div class="btns" style="margin:0 0 6px">${btn(`Trace all ${n.length}`, 'traceall', [n.map(p => p.id)], 'sm ghost')}</div>` : ''; };
const pairJob = id => jobs(j => (j.kind === 'trace' || j.kind === 'clean') && ([j.pair, j.arg, j.ref, j.target].includes(id) || String(j.label).includes(id)))[0];
const pairRow = p => { const [t, c] = PST[p.st] || [p.st, ''], j = pairJob(p.id); return `<tr data-k="${esc(p.id)}"><td><b>${esc(p.id)}</b></td><td>${esc(endName(p.label))}</td><td><span class="tag ${c}">${t}</span>${p.st === 'other' ? `<div class="meta">ends in ${esc(hallName(p.other))}</div>` : p.st === 'dirty' ? '<div class="meta">10G at most</div>' : ''}${p.used ? '<div class="meta">in use</div>' : ''}</td><td>${j ? '<span class="tag warn">busy</span>' : p.st === '?' ? btn('Trace', 'trace', [p.id], 'sm ghost') : p.st === 'dirty' ? btn('Clean', 'clean', [p.id], 'sm') : ''}</td></tr>`; };
const corePanel = id => {
  const c = D.CORES[id]; if (!c) return head('', 'Unknown'); const on = (S.cores || {})[id];
  const ps = Object.keys(D.PATHS).filter(p => D.PATHS[p].a === id || D.PATHS[p].b === id), us = Object.keys(D.UPS).filter(u => D.UPS[u].pop === id), ls = arr(S.links).filter(l => l.b === id);
  const fr = id === 'cw' && S.fb !== 2;
  return head('Core site', esc(fr && !on ? 'Fritten!Box' : c.n), fact(esc(c.where)) + fact(on ? 'running' : fr && S.fb ? 'build-up internet' : 'not installed', on || fr && S.fb ? 'ok' : 'warn')) + `<div class="scroll" data-k="c${id}">
    ${fr ? `<section data-k="fz">${S.fb || on ? '' : '<p class="lead">Every congress starts with this box. Before the big routers come, somebody has to be able to look up how they work.</p>'}${fritzRow()}</section>` : ''}    ${on ? persona(id) : fr && !S.fb ? '' : `<section>${fr ? '<h3>And then the real one</h3>' : ''}<p class="lead">${c.edge ? 'A router for our corner of a data center. Upstreams plug in here.' : `${/MX960/.test(c.hw) ? 'The big one' : 'The other big one'}: a ${esc(c.hw)}, with 10, 40 and 100G ports. Every switch ends up here in the end.`}</p>${coreRow(id)}</section>`}
    ${!on ? '' : `<section><h3>Backbone</h3>${ps.map(pathRow).join('')}</section>${us.length ? `<section><h3>Upstreams here</h3>${us.map(upRow).join('')}</section>` : ''}`}
    ${c.edge || !on && !(fr && S.fb) ? '' : `<section><h3>Plugged in here</h3>${ls.length ? `<div class="rows">${ls.map(linkRow).join('')}</div>` : '<div class="empty">No switches connected yet.</div>'}</section>`}</div>`;
};
const linkRow = l => { const ld = q('load', null, l.id); return `<button type="button" class="row tap" data-k="${esc(l.id)}" ${attr('go', ['link', l.id])}><span class="dot ${l.down ? 'bad' : 'ok'}"></span><span class="grow"><span class="nm">${esc(endName(l.a))}</span> <span class="meta">${spd(l.speed)}${l.backup ? ', backup' : ''}</span>${see() && ld ? bar(pct(ld), 'thin ' + barCls(pct(ld))) : ''}</span><span class="chev">›</span></button>`; };
const pathPanel = id => { const p = D.PATHS[id]; if (!p) return head('', 'Unknown'); const [st, c] = pathState(id); return head('Backbone', esc(p.n), fact(st, c) + fact(p.cap + 'G')) + `<div class="scroll" data-k="p${id}"><section>${pathRow(id)}</section><section><h3>Both ends</h3>${coreRow(p.a)}${coreRow(p.b)}</section></div>`; };
const upPanel = id => { const u = D.UPS[id]; if (!u) return head('', 'Unknown'); return head(esc(u.kind), esc(u.n), fact('AS' + u.asn) + fact(u.cap + 'G')) + `<div class="scroll" data-k="u${id}"><section>${upRow(id)}<p class="lead" style="margin-top:8px">AS13020 announces the congress network here. The four steps are a BGP preference: the higher, the more traffic goes this way.</p></section><section><h3>Where it plugs in</h3>${coreRow(u.pop)}</section></div>`; };
const linkPanel = id => {
  const l = linkOf(id); if (!l) return head('Uplink', 'Gone', '') + '<div class="scroll"><div class="empty">This cable is not there any more.</div></div>';
  const ld = q('load', null, id), p = pct(ld), pr = l.pair && arr(S.pairs).find(x => x.id === l.pair);
  return head(l.backup ? 'Backup uplink' : 'Uplink', `${esc(endName(l.a))} to ${esc(endName(l.b))}`, fact(spd(l.speed)) + fact(esc(viaTxt(l))) + (l.down ? fact('down', 'bad') : fact('up', 'ok'))) + `<div class="scroll" data-k="l${esc(id)}"><section><h3>Load</h3>${see() ? `${bar(p, barCls(p))}<div class="kv"><span>${loadTxt(ld)}</span><b>${Math.round(p * 100)}%</b></div>${p > .9 ? '<div class="why">Full. Faster optics, a shorter chain or a talk with whoever fills it.</div>' : ''}` : '<div class="empty">Start monitoring in the Core tab to see how busy it is.</div>'}
    ${pr && pr.st === 'dirty' ? `<div class="btns">${btn('Clean the fiber', 'clean', [pr.id], 'sm')}</div>` : ''}</section><section><h3>Ends</h3><div class="rows"><button type="button" class="row tap" ${attr('go', ['spot', l.a])}><span class="grow nm">${esc(endName(l.a))}</span><span class="chev">›</span></button><button type="button" class="row tap" ${attr('go', [D.CORES[l.b] ? 'core' : 'spot', l.b])}><span class="grow nm">${esc(endName(l.b))}</span><span class="chev">›</span></button></div><div class="btns">${sure('Unplug it', 'Really unplug?', 'unlink', [l.id], 'ghost')}</div></section></div>`;
};
const panel = () => { const {type, id} = U.sel; return ({spot:spotPanel, hall:hallPanel, core:corePanel, path:pathPanel, up:upPanel, link:linkPanel}[type] || (() => head('', 'Nothing here')))(id); };

/* ---------- modals ---------- */
const mh = t => `<div class="mh"><h2 id="mt">${t}</h2><button type="button" class="x" ${attr('closeModal')} aria-label="Close">×</button></div>`;
const hasSave = () => { try { return !!localStorage.getItem('c3noc'); } catch (e) { return false; } };
const fmtN = x => String(Math.round(x || 0)).replace(/\B(?=(\d{3})+$)/g, ' ');
const SHIRTCOL = ['#1E2640', '#DE2F7C', '#7B61FF', '#138A52', '#1769C7', '#B23A48'];
const bigShirt = (px, size, o) => art('shirt', {color:SHIRTCOL[Math.abs((o || S).seed || 0) % 6], title:(o ? o.title : (S.shirts || {}).title) || 'NOC ANGEL', lines:o ? [`${o.score} points`, `${o.peak} Gbit/s`, o.grade || ''] : [`${Math.round(S.stats.peak)} Gbit/s at the peak`, `${S.stats.handy} jobs by hand`, `${S.stats.loops} loops, not mine`, `${Math.round(S.stats.mateDry)} h without mate`], size:size || 'M', back:!o}, px) || `<div class="box soft">Shirt, size ${esc(size || 'M')}</div>`;
const wardrobe = () => { const w = arr(q('wardrobe', [])); return w.length ? `<section class="ward"><h3>Your wardrobe</h3><div class="hang">${w.map(x => `<figure>${bigShirt(74, x.size, x)}<figcaption>${esc(x.size)}, ${esc(x.score)}</figcaption></figure>`).join('')}</div></section>` : ''; };
const M = {
  start() {
    const T = content().START || {}, pts = arr(T.points).filter(p => !/seriesoftub/.test(p));   // the fan line below says that part, with a link
    return `<div class="cys">${cy(92, -9)}${cy(70, 8)}${cy(110, -4)}</div><div class="title-art">${TUBE(74, '')}<div><h1 id="mt">c3<span>noc</span></h1><p>${esc(T.title && !/^c3noc$/i.test(T.title) ? T.title : 'Build the congress network')}</p></div></div>
      <p class="tagline">${esc(T.lead || 'One week to wire up the congress, four days to keep it running, one night to pack it all away. No money, only borrowed gear and volunteers.')}</p>
      ${pts.length && !isPhone() ? `<ul class="pitch">${pts.map(p => `<li>${esc(p)}</li>`).join('')}</ul>` : scene('noc')}
      <div class="cta">${U.hadSave ? btn(`Continue<small>${esc(q('now', {}).day || '')}, ${when(S.t)}</small>`, 'begin', [], 'big pink') + sure('New game', 'Forget the old one?', 'fresh', [], 'ghost big') : btn(esc(T.button || 'Get the keys'), 'begin', [], 'big pink') + btn('How it works', 'help', [], 'ghost')}</div>${goodbye()}${wardrobe()}${fan()}`;
  },
  help() {
    const H = arr(content().HELP);
    return mh('How it works') + `<div class="help">${(H.length ? H : [{h:'The short version', p:'Install the core, start the services, put a switch at every spot, connect it upwards, hang up access points. Then answer tickets.'}]).map((x, i) => `<div class="hidx ${U.hidx === i ? 'on' : ''}" data-k="h${i}"><button type="button" ${attr('hidx', [i])} aria-expanded="${U.hidx === i}"><span class="grow">${esc(x.h)}</span><span>${U.hidx === i ? '−' : '+'}</span></button>${U.hidx === i ? arr(Array.isArray(x.p) ? x.p : String(x.p || '').split(/\n+/)).map(p => `<p>${esc(p)}</p>`).join('') : ''}</div>`).join('')}</div>
      <div class="keys"><span><span class="kbd">Space</span></span><span>pause and go on</span><span><span class="kbd">1</span> <span class="kbd">2</span> <span class="kbd">3</span></span><span>game speed</span><span><span class="kbd">N</span></span><span>do what the card says</span><span><span class="kbd">S</span></span><span>skip ahead until something happens</span><span><span class="kbd">Esc</span></span><span>close what is open</span></div>${fan()}`;
  },
  menu() {
    const dark = document.documentElement.classList.contains('dark');
    return mh('Menu') + `<div class="choice">${btn('Back to the network', 'closeModal', [], '')}${btn('NOC dashboard', 'dash', [], 'ghost')}${btn('Your laptop lid', 'lid', [], 'ghost')}${btn(typeof SFX !== 'undefined' && SFX.muted ? 'Sound on' : 'Sound off', 'mute', [], 'ghost')}${btn('How it works', 'help', [], 'ghost')}${btn(dark ? 'Light colours' : 'Dark colours', 'theme', [], 'ghost')}${q('party', null) ? btn('Back to the c3lounge', 'lounge', [], 'ghost') : ''}${S.phase === 'over' ? btn('Infrastructure Review', 'review', [], 'ghost') : ''}${q('hasRedo', false) && S.phase !== 'over' ? sure('Play today again', 'Back to 09:00 this morning?', 'redo', [], 'ghost') : ''}${sure('Start over', 'Really start over? This network will be gone.', 'fresh', [], 'ghost')}</div><p class="meta" style="margin-top:11px">The game saves itself in this browser. Nothing leaves your device.</p>${fan()}`;
  },
  angels() {
    const h = q('hands', {}), of = arr(q('offer', [])), vou = S.vou ?? 0, on = arr(S.angels), wait = arr(S.jobs).filter(j => !j.run).length, T = (typeof ST !== 'undefined' && ST.TRAITS) || {};
    const wl = arr(S.jobs).filter(j => !j.run && j.kind !== 'desk'), fit = w => typeof skillOf === 'undefined' ? 0 : wl.filter(j => skillOf(j) === w.skill).length; of.sort((a, b) => fit(b) - fit(a));
    const pr = c => `<span class="fit ${c.shifts > 1 ? 'ok' : ''}">${c.shifts > 1 ? 'earned a shirt' : c.shifts ? 'one more shift to a shirt' : 'first shift'}</span>`;
    const card = (w, act2, extra) => `<div class="angel" data-k="g${esc(w.id)}">${face(w.id, 58)}<div class="grow"><div class="nm">${esc(w.n)} <span class="meta">${esc(q('skillName', w.skill, w.skill))}</span></div><div class="meta">${esc(w.bio || '')}</div><div class="meta trait"><b>${esc((T[w.trait] || {}).n || w.trait)}:</b> ${esc((T[w.trait] || {}).t || '')}</div><div class="fits">${!act2 || !fit(w) ? '' : `<span class="fit ok">fits ${plural(fit(w), 'waiting job')}</span>`}${pr(w)}</div>${extra || ''}</div>${act2 || ''}</div>`;
    return mh('Heaven') + `<div class="speech">${charPic('petra', 60)}<p class="say">${esc(vou < 1 ? 'No vouchers, no angels. I am not cruel, I am accounting.' : of.length ? 'These people could come right now. One voucher, eight hours. Bring them back in one piece.' : 'Everybody is out or asleep. Try again in an hour.')}</p></div>
      <div class="stockline">${item('voucher', 26)}<b>${vou}</b> vouchers ${item('mate', 26)}<b>${Math.floor(S.mate || 0)}</b> mate ${item('beer', 26)}<b>${Math.floor(S.beer || 0)}</b> beer</div>
      <section style="border:0"><h3>On the list <span class="sidenote">${wait ? plural(wait, 'job') + ' waiting for hands' : 'no job is waiting'}</span></h3>${of.length ? `<div class="angels">${of.map(w => card(w, btn(`Book<small>${plural(w.fee, 'voucher')}</small>`, 'shift', [w.id], 'sm', vou < w.fee))).join('')}</div><div class="btns">${[2, 3].filter(n => of.length >= n).map(n => btn(`Just send me ${n}`, 'shift', [n], 'sm ghost', vou < n)).join('')}</div>` : '<div class="empty">Nobody right now.</div>'}</section>
      <section style="border:0"><h3>Working for you <span class="sidenote">${h.free ?? 0} of ${h.total ?? 0} free</span></h3><div class="angels">${on.map(x => { const w = {...q('who', {}, x.id), ...q('crewOf', {}, x.id)}, j = arr(S.jobs).find(j => j.who === x.id); return card(w, '', `<div class="meta"><b>${j ? esc(j.label) : 'Free'}</b>, until ${when(x.until)}</div>`); }).join('')}${['kaktus', 'flausch'].map(id => { const j = arr(S.jobs).find(j => j.who === id), up = h.core > (id === 'kaktus' ? 1 : 0); return `<div class="angel" data-k="g${id}">${face(id, 58)}<div class="grow"><div class="nm">${castName(id)} <span class="meta">core NOC, ${id === 'kaktus' ? 'cables' : 'config'}</span></div><div class="meta">${up ? j ? `<b>${esc(j.label)}</b>` : 'Free' : 'Asleep until 09:00. Do not.'}</div></div></div>`; }).join('')}</div></section>`;
  },
  you() {
    const m = S.me || {}, aw = q('awake', 0), jit = Math.round((m.jit || 0) * 100), night = S.t % 24 >= 20 || S.t % 24 < 6, d = Math.max(0, Math.min(10, Math.floor((S.t - 9) / 24))), dry = S.dry || {};
    const go = (ic, n, sub, ...b) => `<button type="button" class="care" ${attr(...b)}>${item(ic, 38) || '<span class="item"></span>'}<span class="grow"><b>${n}</b><small>${sub}</small></span></button>`, tick = (on, t) => `<span class="fit ${on ? 'ok' : ''}">${on ? '✓ ' : ''}${t}</span>`;
    return mh('You') + `<div class="dgrid three"><div class="tile"><div class="lbl">Energy</div><div class="val">${Math.round(m.energy || 0)}</div>${bar((m.energy || 0) / 100, 'thin ' + (m.energy < 20 ? 'bad' : m.energy < 45 ? 'warn' : ''))}<div class="sub">doing jobs yourself costs some</div></div><div class="tile"><div class="lbl">Jitter</div><div class="val">${jit} %</div>${bar(jit / 100, 'thin ' + (jit > 60 ? 'bad' : jit > 30 ? 'warn' : ''))}<div class="sub">${jit > 60 ? 'your hands have opinions' : jit > 30 ? 'a light hum' : 'steady hands'}</div></div><div class="tile"><div class="lbl">Awake for</div><div class="val">${dur(aw)}</div><div class="sub">${aw > 24 ? 'the switches talk to you' : aw > 16 ? 'time for a crate to sleep on' : 'fine so far'}</div></div></div>
      ${dry.mst ? '<div class="box red"><div class="tx">There is no mate. Everybody works slower by the hour. Do something.</div></div>' : ''}${S.phase !== 'tear' && !S.owed && S.vou < lunchCost() ? `<div class="box yel"><div class="tx">The next lunch costs ${plural(lunchCost(), 'voucher')}. We have ${S.vou}.</div></div>` : ''}${S.owed ? `<div class="box red"><div class="tx">Lunch is still owed: ${plural(S.owed, 'voucher')}. The crew eats as soon as there are some.</div></div>` : ''}
      ${U.meOut ? `<div class="bubble" style="margin:0 0 10px">${esc(U.meOut)}</div>` : ''}<div class="cares">${go('mate', 'Drink a mate', `+12 energy, more jitter. ${Math.floor(S.mate || 0)} left`, 'me', ['mate'])}${night ? go('beer', 'Have a beer', `Calms the hands. ${Math.floor(S.beer || 0)} left`, 'me', ['beer']) : ''}${go('soup', 'Eat something warm', `1 voucher, +24 energy. ${S.vou} left`, 'me', ['eat'])}${go('shower', 'Take a shower', m.shw === d + 1 ? 'Done today. Thank you.' : 'Once a day. Everybody wins', 'me', ['shower'])}${go('bed', 'Sleep six hours', 'Time flies. The phone may ring', 'me', ['sleep'])}
      ${go('crate', 'Mate run', q('canRun', false) ? 'Once a day, 10 energy: fetch crates by cargo bike' : 'You did one today', 'run', [])}${go('voucher', 'Wash dishes', q('canDish', false) ? 'Once a day, 8 energy: the kitchen pays in vouchers' : 'Your fingers are still wrinkled', 'dish', [])}</div>
      <p class="meta" style="margin-top:12px">The 6-2-1 rule, since 09:00: ${tick(m.slept >= 5.5, '6 hours of sleep')} ${tick(m.meals >= 2, '2 meals')} ${tick(m.shw === d + 1, '1 shower')} Keep it for a day and Heaven notices.</p>`;
  },
  visit() {
    const r = U.reply, b = r ? r.b : q('visit', null); if (!b) return mh('Nobody there') + `<p class="story">The door is open, the corridor is empty. They will be back.</p><div class="cta">${btn('Fine', 'closeModal', [], 'big')}</div>`;
    return `${b.pic ? scene(b.pic) : ''}<div class="talk">${charPic(b.who, isPhone() ? 84 : 112)}<div class="grow"><div class="eyebrow">${esc(castName(b.who))}</div><h2 id="mt">${esc(b.title)}</h2></div></div>` + (r ? `<div class="bubble you">${esc(r.label)}</div><div class="bubble">${paras(r.out)}</div>${r.fx ? `<div class="facts fxs">${r.fx}</div>` : ''}<div class="cta stick">${btn('Back to work', 'closeModal', [], 'big')}</div>`
      : `<div class="bubble">${paras(b.text)}</div><div class="choice">${b.opts.map((o, i) => btn(esc(o.label) + (o.sub ? `<small>${esc(o.sub)}</small>` : ''), 'answer', [b.id, i], i ? 'ghost' : '')).join('')}</div><div class="btns">${btn('Ask them to wait', 'closeModal', [], 'lnk')}</div>`);
  },
  /* everybody who is anybody, dancing. The game is over, so the clock here is the party's own */
  party() {
    const b = q('party', null); if (!b) return mh('The party is over') + `<p class="story">Really.</p><div class="cta">${btn('To the Infrastructure Review', 'review', [], 'big')}</div>`;
    const all = Object.keys(CAST).filter(x => x !== b.who), n = isPhone() ? 5 : 8, who = Array.from({length:n}, (_, i) => all[(b.i * 5 + i * 3) % all.length]).filter((x, i, l) => l.indexOf(x) === i);
    return `<div class="disco ${b.last ? 'lights' : ''}">${scene(b.last ? 'doors' : 'party')}<div class="floor" aria-hidden="true">${who.map((x, i) => `<span class="dan" style="--i:${i}">${charPic(x, isPhone() ? 52 : 64)}</span>`).join('')}</div></div>
      <div class="talk">${charPic(b.who, isPhone() ? 76 : 100)}<div class="grow"><div class="eyebrow">c3lounge, ${DAYS[Math.floor(b.t / 24) % 7]} ${b.t < 288 ? 20 + Math.floor(b.t / 24) + ' Dec' : Math.floor(b.t / 24) - 11 + ' Jan'}, ${hhmm(b.t)}</div><h2 id="mt">${esc(b.h)}</h2></div></div>
      ${b.line ? `<div class="bubble you">${esc(b.line)}</div>` : ''}<div class="bubble">${paras(b.p)}</div>
      <div class="choice">${btn(esc(b.go), 'party', ['more'], 'big pink')}${b.last ? '' : btn(b.bye ? 'Go home. This time really' : 'Go home', 'party', ['home'], 'ghost')}</div>`;
  },
  morning() {
    const m = S.morning; if (!m) return mh('Good morning'); const y = m.y || {}, x = m.text || {}, d = m.day, name = DAYN(d), got = m.got || {};
    return `${scene(d === 7 ? 'doors' : d === 10 ? 'party' : 'morning')}<div class="mh" style="margin-top:10px"><div><div class="eyebrow">${DAYS[d % 7]} ${20 + d} December</div><h2 id="mt">${esc(name)}${x.h && x.h !== name ? ': ' + esc(x.h) : ''}</h2></div></div>${x.who ? `<div class="speech">${charPic(x.who, 60)}<div class="say">${paras(x.t)}</div></div>` : paras(x.t || (m.first ? 'You have the keys, a truck full of borrowed gear, and two people who know what they are doing. You are the third one.' : 'Coffee smells from somewhere. Nobody knows from where.'))}
      ${m.halls && m.halls.length ? `<div class="box grn"><div class="tx">New keys today: <b>${m.halls.map(esc).join(', ')}</b></div></div>` : ''}
      ${m.heads.length && !(m.first && U.co >= 0) ? `<div class="paper"><div class="ptop"><b>The Daily Packet</b><span>${m.day < 7 ? 'build-up' : 'congress'} edition, delivered best effort</span></div>${m.heads.map((h, i) => `<div class="ph${i ? '' : ' lead1'}"><b>${esc(h.h)}</b>${h.p ? `<span>${esc(h.p)}</span>` : ''}</div>`).join('')}</div>` : ''}
      ${m.first ? '' : `<p class="meta">Yesterday: ${[plural(y.solved, 'ticket') + ' solved', plural(y.fixed, 'incident') + ' fixed', plural(y.handy, 'job') + ' by your own hands', y.net != null ? y.net + ' % network' : '', `${y.goals} of 3 day goals`].filter(Boolean).join(', ')}.${y.six ? ' And you kept 6-2-1!' : ''}</p><div class="stockline">Delivered: ${item('voucher', 24)}<b>+${got.vou}</b> ${item('mate', 24)}<b>+${got.mate}</b> ${item('beer', 24)}<b>+${got.beer}</b></div>`}
      <h3 class="gh">Today</h3>${goalRows(q('goals', []))}<div class="cta stick">${btn(m.first ? 'Open the first door' : 'Start the day', 'closeModal', [], 'big pink')}</div>`;
  },
  crisis() {
    const c = U.modal.id || {}, mate = c.k === 'mate', food = c.k === 'food';
    return `${scene(mate ? 'nomate' : food ? 'nofood' : 'night')}<div class="mh" style="margin-top:10px"><h2 id="mt">${esc(c.title || 'Good night')}</h2></div>${paras(c.text)}
      ${mate || food ? `<p class="meta">Everybody works at ${Math.round((mate ? PACE.mst : PACE.fst)[c.stage] * 100)} % speed, and the mistakes get more creative. ${c.stage > 3 ? 'Angels begin to go home.' : ''}</p>` : ''}
      <div class="choice">${mate ? btn(`Go on a mate run<small>${q('canRun', false) ? '10 energy, you against the crowd' : 'You did one today already'}</small>`, 'run', [], 'pink', !q('canRun', false)) : ''}${food ? btn(`Wash dishes for vouchers<small>${q('canDish', false) ? '8 energy, dignity not included' : 'You did that today already'}</small>`, 'dish', [], 'pink', !q('canDish', false)) : ''}${mate || food ? btn(mate ? 'Borrow a crate from the bar<small>16 bottles, costs a little mood</small>' : 'Borrow from Petra<small>5 vouchers now, 6 back tomorrow</small>', 'beg', [mate ? 'mate' : 'food'], '', !q('canBeg', false)) : ''}${btn(mate || food ? 'Carry on and hope for the morning' : 'Mhm', 'closeModal', [], 'ghost')}</div>`;
  },
  lid() {
    const L = arr(typeof ST !== 'undefined' && ST.STICKERS), has = q('allStickers', {}), n = L.filter(s => has[s.id]).length, s = L.find(x => x.id === U.stk);
    return mh('Your laptop lid') + `<p class="lead">${n} of ${L.length} stickers. They stay on your laptop, whatever happens to this network.</p><div class="lid"><div class="lidin">${[...L].sort((a, b) => !!has[b.id] - !!has[a.id]).map(x => `<button type="button" class="stk ${has[x.id] ? '' : 'no'} ${U.stk === x.id ? 'on' : ''}" data-k="${esc(x.id)}" ${attr('stk', [x.id])} aria-label="${has[x.id] ? esc(x.n) : 'A sticker you do not have yet'}">${has[x.id] ? art('sticker', x.id, 62) || `<b>${esc(x.n)}</b>` : '?'}</button>`).join('')}${Array.from({length:Math.min(24, S.cy.found)}, (_, i) => `<span class="lcy" style="left:${(i * 37 + 9) % 84}%;top:${(i * 53 + 17) % 94}%">${cy(64, (i * 47) % 50 - 25)}</span>`).join('')}</div></div>
      <div class="box soft" style="margin-top:10px"><div class="nm">${s ? has[s.id] ? esc(s.n) : 'Not yet' : 'Tap a sticker'}</div><div class="tx">${s ? esc(s.t) : 'Each one has a story.'}</div></div>`;
  },
  shirts() {
    const h = S.shirts; if (!h) return mh('Angel shirts') + '<p class="story">They are not here yet.</p>'; const id = h.queue[0], w = id && q('who', {}, id), c = id ? q('crewOf', {}, id) : {}, L = SIZES.filter(s => h.box[s] > 0), g2 = Object.keys(h.given).length;
    const last = U.wore ? `<div class="wore" data-k="w${esc(U.wore.id)}">${face(U.wore.id, 46, U.wore.fit > 1 ? 'ok' : 'happy')}<div class="bubble">${esc(U.wore.out)}</div></div>` : '';
    if (!id) return mh('That was the last one') + `${last}<div class="myshirt">${bigShirt(220, h.mine)}</div><p class="story">${esc(h.note || 'The box is almost empty. One shirt is left, and it is yours.')}</p><p class="story">${esc((((typeof ST !== 'undefined' && ST.SHIRT) || {}).sizes || {})[h.mine] || '')}</p><div class="cta stick">${btn('Put it on', 'closeModal', [], 'big pink')}</div>`;
    return `${g2 ? '' : scene('shirts')}` + mh('Angel shirts') + `${g2 ? last : paras(((typeof ST !== 'undefined' && ST.SHIRT) || {}).intro) + paras(((typeof ST !== 'undefined' && ST.SHIRT) || {}).box)}
      <div class="fit1"><div class="who">${face(id, 92)}<div class="nm">${esc(w.n)}</div><div class="meta">${w.core ? 'every hour since Day −7' : plural(c.shifts, 'shift') + ', ' + Math.round(c.hours) + ' hours'}</div><div class="nm">wears ${esc(w.size)}</div></div><div class="grow"><div class="eyebrow">In the box</div><div class="sizes">${SIZES.map(s => `<button type="button" class="size ${s === w.size ? 'want' : ''}" ${attr('shirt', [id, s])}${h.box[s] > 0 ? '' : ' disabled'}><b>${s}</b><small>${h.box[s]}</small></button>`).join('')}</div>${L.includes(w.size) ? '' : `<div class="meta bad" style="margin-top:6px">No ${esc(w.size)} left. Be creative.</div>`}</div></div>
      <div class="line">${h.queue.slice(1, 9).map(x => face(x, 34)).join('')}${h.queue.length > 9 ? `<span class="meta">and ${h.queue.length - 9} more</span>` : ''}</div>
      <div class="btns">${sure('Hand out the rest quickly', 'Really? They have waited all week.', 'shirtRest', [], 'sm ghost')}${btn('Later', 'closeModal', [], 'lnk')}</div>`;
  },
  inc() {
    const i = arr(S.inc).find(x => x.id === U.modal.id);
    if (!i || i.state === 'fixed') return mh(i ? 'Fixed' : 'Over') + `<p class="story">${esc(i && i.done || i && (INCT(i.type) || {}).fixed || 'This one is taken care of. Somebody should write that down.')}</p><div class="cta stick">${btn('Good', 'closeModal', [], 'big')}</div>`;
    const p = i.puzzle, ev = i.evidence || i.ev, js = jobs(j => j.inc === i.id || j.iid === i.id);
    return mh(esc(i.title)) + `<div class="facts" style="margin:-2px 0 10px">${fact('since ' + when(i.start ?? S.t), 'bad')}${i.spot ? fact(esc(endName(i.spot))) : ''}${i.hall ? fact(esc(hallName(i.hall))) : ''}${i.up && D.UPS[i.up] ? fact(esc(D.UPS[i.up].n)) : ''}${i.real ? fact('really happened at ' + esc(i.real)) : ''}</div>
      ${String(i.text || '').split(/\n+/).map(t => `<p class="story">${esc(t)}</p>`).join('')}
      ${ev ? `<div class="term"><pre>${esc(Array.isArray(ev) ? ev.join('\n') : ev)}</pre></div>` : ''}
      ${p ? `<p class="nm" style="margin-top:12px;font-size:15px">${esc(p.q)}</p><div class="term"><table><thead><tr>${arr(p.cols).map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${arr(p.rows).map((r, n) => `<tr data-k="r${n}" tabindex="0" role="button" ${attr('inc', [i.id, 'pick', n])}>${arr(r).map(c => `<td>${esc(String(c).replace(/(\d) (?=\d)/g, '$1\u00a0'))}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="meta">Tap the row you suspect.</p>` : ''}
      ${js.length ? `<div class="rows">${js.map(jobRow).join('')}</div>` : ''}
      <div class="choice">${arr(i.acts).filter(a => a.k !== 'pick').map((a, n) => btn(esc(a.label) + (a.sub ? `<small>${esc(a.sub)}</small>` : ''), 'inc', [i.id, a.k], n || p ? 'ghost' : '', !!a.dis)).join('')}</div>
      <div class="btns">${i.spot || i.hall ? btn('Show on the map', 'incmap', [i.spot ? 'spot' : 'hall', i.spot || i.hall], 'lnk') : ''}${btn('Deal with it later', 'closeModal', [], 'lnk')}</div>`;
  },
  dash() {
    const d = q('dash', null); if (!d) return mh('NOC dashboard'); const n = x => fmtN(x), g = x => x >= 10 ? x.toFixed(1) : x.toFixed(2), nd = '<i>No data</i>';
    const pn = (t, v, c = '') => `<div class="dp ${c}"><span>${t}</span><b>${v}</b></div>`, H = arr(d.hist);
    const chart = (t, i, unit) => { const xs = H.slice(-120); if (xs.length < 2) return `<div class="dp wide"><span>${t}</span><b>${nd}</b></div>`; const mx = Math.max(1, ...xs.map(x => x[i])), x0 = xs[0][0], x1 = xs[xs.length - 1][0], pt = x => `${((x[0] - x0) / (x1 - x0) * 300).toFixed(1)},${(78 - x[i] / mx * 70).toFixed(1)}`; return `<div class="dp wide"><span>${t}, max ${n(mx)} ${unit}</span><svg viewBox="0 0 300 80" preserveAspectRatio="none" aria-hidden="true"><path d="M0,80 L${xs.map(pt).join(' L')} L300,80Z" fill="#73BF6933"/><polyline points="${xs.map(pt).join(' ')}" fill="none" stroke="#73BF69" stroke-width="1.6" vector-effect="non-scaling-stroke"/></svg><em>${when(x0)} to ${when(x1)}</em></div>`; };
    return mh('NOC dashboard') + (d.mon ? '' : '<div class="box yel"><div class="tx">Monitoring is not running, so most panels are guesses by an angel with a stopwatch.</div></div>') + `<div class="dash">${pn('AS number', 13020)}${pn('Day', S.t < D.OPEN ? (Math.floor(S.t / 24) - 7) : Math.min(4, Math.floor(S.t / 24) - 6))}${pn('Uplink utilisation', d.mon ? (d.util * 100).toFixed(1) + ' %' : nd)}${pn('Traffic', d.mon ? g(d.total) + ' Gb/s' : nd)}${pn('Total traffic', d.mon ? g(d.tb) + ' TB' : nd)}
      ${chart('Internet traffic', 1, 'Gb/s')}${chart('Wifi clients', 2, '')}
      ${pn('Wifi clients', n(d.clients))}${pn('Online APs', d.aps)}${pn('Routers', d.routers)}${pn('Switches', d.switches)}${pn('Ports', n(d.ports))}${pn('40C3', n(d.clients * .56))}${pn('40C3-open', n(d.clients * .32))}${pn('40C3-legacy', n(d.clients * .12))}${pn('NAT64 sessions', d.nat == null ? nd : n(d.nat))}${pn('NOC sauna', nd)}${pn('CYBER', cy(60, -3) + ' ' + S.cy.found, 'cyp')}${pn('Angel kitchen load', d.kitchen == null ? nd : d.kitchen + ' %')}${pn('Stages on air', q('streams', 0) + ' of 5')}${pn('Phone calls', n(S.stats.calls || 0))}${pn('Cables pulled', S.stats.pulled || 0)}${pn('Working angels', d.angels)}</div>
      <section class="pxp"><h3>Pixelpings <span class="sidenote">live from the real congress</span></h3><p class="lead">2560 × 1440 pixels by Freifunk München. One IPv6 ping paints one pixel. It also hangs on the big screen next to hall C3. Real people paint it right now, so expect anything.</p>
      ${U.px ? '<div class="pxf"><iframe id="pxi" src="https://pixelpings.ffmuc.net/full?bg=transparent" title="The Pixelpings canvas, live" referrerpolicy="no-referrer" sandbox="allow-scripts allow-same-origin"></iframe></div>' : ''}
      <div class="btns">${btn(U.px ? 'Stop' : 'Watch it live<small>about 20 MB a minute</small>', 'px', [], 'sm')}<a class="b sm ghost" href="https://pixelpings.ffmuc.net/" target="_blank" rel="noopener noreferrer">Paint a pixel yourself</a></div></section>
      <p class="meta">Modelled on the public dashboard at <a href="https://dashboard.congress.ccc.de" target="_blank" rel="noopener noreferrer">dashboard.congress.ccc.de</a>. These numbers are from your network, not the real one.</p>`;
  },
  phase() {
    const open = U.modal.id === 'event', n = Object.keys(S.sw || {}).length, all = Object.keys(D.SPOTS), up = all.filter(s => q('online', false, s)).length;
    return scene(open ? 'doors' : 'truck') + mh(open ? 'Doors open' : 'It is over. Now take it all down.') + `<p class="story">${esc((open ? 'Thousands of people walk in, look for a table and ask for the wifi password. Any password works. From now on it is loops, full uplinks and requests until the 30th.' : 'The closing event is done. Every switch, access point and drum goes to the storage hall, gets counted, sorted into the right box and strapped to a pallet. The truck leaves on 31 December at 08:00. Some teams still need the network for a few hours, so mind the order.'))}</p>
      <div class="dgrid"><div class="tile"><div class="lbl">Spots online</div><div class="val">${up} / ${all.length}</div></div><div class="tile"><div class="lbl">Access points</div><div class="val">${Object.values(S.sw || {}).reduce((a, x) => a + (x.ap || 0), 0)}</div></div><div class="tile"><div class="lbl">${open ? 'Mood' : 'Switches to fetch'}</div><div class="val">${open ? Math.round(S.mood) : n}</div></div></div>
      ${open && up < all.length ? `<div class="box yel"><div class="tx">${plural(all.length - up, 'spot is', 'spots are')} still dark. You can go on building, just with people in the way.</div></div>` : ''}
      <div class="cta stick">${btn(open ? 'Let them in' : 'Start packing', 'closeModal', [], 'big pink')}</div>`;
  },
  review() {
    const R = content().REVIEW || {}, sc = q('score', {total:0, grade:'', rows:[]}), st = S.stats || {}, gr = arr(R.grades).slice().sort((a, b) => b.min - a.min).find(x => sc.total >= x.min) || {};
    let lines = [];
    const add = f => { try { const v = typeof f === 'function' ? f(st, S) : f; if (typeof v === 'string' && v) lines.push(v); else if (Array.isArray(v)) v.forEach(add); } catch (e) { /* a stat that is not there */ } };
    for (const [k, v] of Object.entries(R)) if (!['title', 'intro', 'grades', 'thanks'].includes(k)) add(v);
    const tiles = [['Peak traffic', g(st.peak) + ' Gbit/s', st.peakAt ? when(st.peakAt) : ''], ['Moved in total', st.tb >= 1000 ? g(st.tb / 1000) + ' PB' : g(st.tb) + ' TB', ''], ['Access points at once', st.appPeak || 0, ''], ['Network that people got', st.moodN ? Math.round(st.moodSum / st.moodN * 100) + ' %' : '0 %', 'on average, during the event']];
    const slides = [
      `<div class="cover">${TUBE(74, '')}</div><div class="eyebrow">AS13020, 40C3</div><h2 id="mt">${esc(R.title || 'Infrastructure Review')}</h2>${arr(Array.isArray(R.intro) ? R.intro : String(R.intro || 'The truck has left, the halls are empty, and there is one talk left to give: how it went.').split(/\n+/)).map(p => `<p class="story">${esc(p)}</p>`).join('')}`,
      `<h2>How it went</h2><div class="dgrid">${tiles.map(([l, v, s]) => `<div class="tile"><div class="lbl">${l}</div><div class="val">${esc(v)}</div><div class="sub">${esc(s)}</div></div>`).join('')}</div>${arr(sc.rows).map(r => `<div class="kv" style="margin-top:7px"><span>${esc(r.n)}</span><b>${esc(r.v)} / ${esc(r.max)}</b></div>${bar(r.max ? r.v / r.max : 0, 'thin ' + (r.v / r.max < .4 ? 'bad' : r.v / r.max < .7 ? 'warn' : ''))}${r.note ? `<div class="meta">${esc(r.note)}</div>` : ''}`).join('')}`,
      ...(lines.length ? Array.from({length:Math.ceil(lines.length / 7)}, (_, i) => `<h2>${i ? 'And also' : 'What we learned'}</h2>${lines.slice(i * 7, i * 7 + 7).map(l => `<div class="sline">${esc(l)}</div>`).join('')}`) : []),
      `<h2>And the real ones?</h2><p class="story">What the real NOC told on stage in past years. You: ${Math.round(st.peak || 0)} Gbit/s at the peak and ${st.appPeak || 0} access points, with ${Object.keys(D.SPOTS).length} spots that each stand for a handful of real switches.</p>${arr(D.PAST).map(p => `<div class="sline"><b>${esc(p.n)}</b>: ${esc(p.sw)}, ${esc(p.wifi)}, ${esc(p.out)}</div>`).join('')}<p class="meta" style="margin-top:9px">From the Infrastructure Reviews on <a href="https://media.ccc.de/search/?q=infrastructure+review" target="_blank" rel="noopener noreferrer">media.ccc.de</a>. Incidents marked “really happened” come from there too.</p>`,
      ...(S.shirts ? [`<div class="myshirt">${bigShirt(270, S.shirts.mine)}</div><h2>This is what you get</h2><p class="story">${plural(Object.keys(S.shirts.given).length, 'angel')} wear theirs already. Yours is size ${esc(S.shirts.mine || 'M')}, because that was left. No money, no medal, no certificate.</p><p class="story">${esc(((typeof ST !== 'undefined' && ST.SHIRT) || {}).end || '')}</p>`] : []),
      `<h2>${esc(gr.name || 'The verdict')}</h2><div><span class="grade">${Math.round(sc.total)}</span></div><p class="story" style="margin-top:14px">${esc(gr.text || 'The network was there, and most people never thought about it. That is the highest praise there is.')}</p><p class="story">${esc(R.thanks || 'Thank you to every angel. It was all you.')}</p>${toTubes()}<div class="cta">${btn('Your stickers', 'lid', [], 'ghost')}${btn('Build it again', 'fresh', [], 'ghost')}</div>${fan()}`,
    ];
    U.slides = slides.length; const n = U.slide = clamp(U.slide, 0, slides.length - 1);
    return `<div class="slide" data-k="sl${n}">${slides[n]}<div class="sfoot">${btn('Back', 'slide', [-1], 'ghost', !n)}<span class="pg">${n + 1} / ${slides.length}</span>${n < slides.length - 1 ? btn('Next slide', 'slide', [1]) : btn('Close', 'closeModal', [], 'ghost')}</div></div>`;
  },
};

/* ---------- the choice Kaktus would make, with a reason ---------- */
const recModel = s => { const l = Object.entries(D.MODELS).filter(([k]) => q('left', 0, k) > 0).map(([k, m]) => [misfit(m, s), k]).sort((a, b) => a[0] - b[0]); return l.length ? l[0][1] : null; };
const recLink = id => {
  const key = id + '|' + S.t.toFixed(1) + '|' + S.links.length + '|' + S.jobs.length + '|' + S.pairs.filter(p => p.st !== '?').length; if (recLink.key === key) return recLink.val;
  const s = spotOf(id); let best = null;
  for (const t of arr(q('targets', [], id))) for (const r of t.routes) for (const sp of t.speeds) {
    if (sp > r.maxSpeed || sp > 1 && q('left', 0, 'o' + sp) < 1 || r.via === 'pair' && sp === 1) continue; const core = !!D.CORES[t.b], hops = core ? 0 : arr(q('path', [], t.b)).length;
    const v = (core ? 6 : 3) + (r.known === '?' ? -1 : 3) - (!core && !hops ? 5 : 0) + (sp >= s.w * 1.5 ? 2 : 0) - (r.via === 'drum' ? 4.5 : 0) - (sp === 100 && s.w < 8 ? 3 : 0) - (sp === 40 && s.w < 4 ? 1 : 0) - hops * 1.2 - (sp === 1 ? 4 : 0);
    if (!best || v > best.v) best = {v, b:t.b, name:t.name || endName(t.b), known:r.known, o:{via:r.via, pair:r.pair, speed:sp}};
  }
  recLink.key = key; return recLink.val = best;
};
const recWhy = r => `${spd(r.o.speed)}, ${r.o.via === 'pair' ? `house fiber ${r.o.pair}. ${r.known === '?' ? 'Nobody has traced it, so it is a bet' : r.known === 'dirty' ? 'Dirty, but good enough' : r.known === 'other' ? 'Mislabelled, and we know how' : 'Traced and clean'}` : r.o.via === 'drum' ? `our own drum. ${S.flags.byte ? 'Byte pulls it in an hour' : 'Takes three hours, never lies'}` : 'short cable. Half an hour of work'}.`;
const recBox = s => { const r = recLink(s.id); return `<div class="choice" style="margin-top:8px">${r ? btn(`Connect to ${esc(r.name)}<small>${esc(recWhy(r))}</small>`, 'linkRec', [s.id]) : ''}</div><div class="btns">${r && r.known === '?' ? btn('Trace that pair first', 'traceRec', [s.id], 'sm ghost') : ''}${btn(r ? 'Choose another way' : 'Connect uplink', 'lfon', [s.id, false], r ? 'sm ghost' : '')}</div>`; };
/* what a spot still lacks: [words, kind, how to order it] */
const rest = id => {
  const s = spotOf(id), w = S.sw[id], o = [], m = w && D.MODELS[w.model]; if (!w || w.dead) return o; const has = k => jobs(j => j.spot === id && j.kind === k).length;
  if (!S.links.some(l => l.a === id) && !has('link')) { const r = recLink(id); if (r) o.push(['uplink to ' + r.name, 'link', () => act('link', id, r.b, r.o)]); }
  const n = Math.min(s.ap, w.ap + q('left', 0, 'ap'), m.poe || q('feeder', null, s.hall, 1) ? 99 : w.ap + q('left', 0, 'inj')); if (n > w.ap && !has('ap')) o.push([plural(n - w.ap, 'access point'), 'ap', () => act('ap', id, n)]);
  if (m.hard && !w.hard && !has('harden')) o.push(['hardening', 'harden', () => act('harden', id)]); return o;
};
const routine = () => U.co < 0 && Object.values(S.sw || {}).filter(w => w.built).length >= 3;      // after three by hand, Kaktus trusts you with the short way
const usualBox = s => { const k = routine() && recModel(s); return k ? `<div class="choice" style="margin:4px 0 12px">${btn(`The usual, please<small>${esc(D.MODELS[k].n)}, uplink, ${s.ap ? plural(s.ap, 'access point') + ', ' : ''}hardening. All ordered in one go.</small>`, 'usual', [s.id])}</div><p class="lead">Or pick the switch yourself:</p>` : ''; };
const restBox = (s, w) => { if (S.phase === 'tear' || !routine()) return ''; const r = rest(s.id); return r.length > 1 ? `<section data-k="re"><div class="choice" style="margin:0">${btn(`Finish this spot<small>${esc(r.map(x => x[0]).join(', '))}</small>`, 'usual', [s.id])}</div></section>` : ''; };

/* ---------- Kaktus shows you around: one thing at a time, and only until you have done it once ---------- */
const coachGet = () => { try { return localStorage.getItem('c3noc-coach'); } catch (e) { return U.coMem ?? null; } };
const coachSet = n => { if (n >= STEPS.length) n = -1; U.co = n; U.coMem = n < 0 ? 'x' : String(n); try { localStorage.setItem('c3noc-coach', U.coMem); } catch (e) { /* private mode */ } U.coT = 0; };
const FIRSTSPOT = 'axd', hasJob = (k, f = () => 1) => jobs(j => j.kind === k && f(j)).length > 0;
const STEPS = [
  {t:'No network in the whole building. So we start like every year: with a Fritten!Box from my hallway. Tap the marked place.', in:'One phone line, 250 megabits, and it is ours. Plug it in.', at:['core', 'cw'], hot:a => a === 'fritz', go:['Show me', 'go', ['core', 'cw']], ok:() => S.fb || hasJob('fritz')},
  {t:'Somebody can set it up while you watch. Or you do it with your own hands, right away. That costs you energy.', b:() => { const j = jobs(j => j.kind === 'fritz')[0]; return j ? btn('Do it myself', 'handy', [j.id], 'pink') + btn('Let them do it', 'coachOn', [], 'ghost') : ''; }, ok:() => S.fb},
  {t:'We are online! And the box has four ports, so now a switch. Each dashed circle on the map wants one. Start with the cash desk: no cash desk, no congress.', in:'Different boxes for different places. The first one fits. I have checked, twice.', at:['spot', FIRSTSPOT], hot:(a, x) => a === 'place' && x[0] === FIRSTSPOT && x[1] === recModel(spotOf(FIRSTSPOT)), go:['Show me', 'go', ['spot', FIRSTSPOT]], ok:() => Object.keys(S.sw).length},
  {t:'A switch without a cable is a warm box with lights. Connect it to the Fritten!Box.', in:'A switch without a cable is a warm box with lights. Connect it to the Fritten!Box.', at:() => ['spot', Object.keys(S.sw)[0]], hot:a => a === 'linkRec', go:['Show me', 'go', () => ['spot', Object.keys(S.sw)[0]]], ok:() => S.links.length || hasJob('link')},
  {t:'And wifi, because nobody looks for a socket any more. Hang up the access points they want.', in:'Now the wifi. They want a few boxes under the ceiling. Order them here.', at:() => ['spot', Object.keys(S.sw)[0]], hot:a => a === 'apgo', go:['Show me', 'go', () => ['spot', Object.keys(S.sw)[0]]], ok:() => hasJob('ap') || Object.values(S.sw).some(w => w.ap)},
  {t:'That is more work than we have hands. Volunteers come from Heaven: one food voucher, eight hours, no questions.', b:() => btn('Meet the angels', 'angels', [], 'pink'), hot:a => a === 'shift', ok:() => S.angels.length || S.stats.shifts},
  {t:'Now the real thing. Fifteen thousand people will not fit into that box. Here goes the core router.', in:'Junipurr Maine Coon. It weighs a hundred and fifty kilos, so say it like it is nothing.', at:['core', 'cw'], hot:(a, x) => a === 'core' && x[0] === 'cw', go:['Show me', 'go', ['core', 'cw']], ok:() => S.cores.cw || jobFor('core', 'cw')},
  {t:'When the core reaches its first provider, the Fritten!Box goes home, and DHCP with it. Better have our own ready.', b:() => btn('Set up DHCP', 'svc', ['dhcp', 1], 'pink'), ok:() => S.svc.dhcp || hasJob('svc')},
  {t:'Everybody is busy now. You can do one of the jobs yourself, or skip ahead: time flies until something happens.', b:() => btn('Skip ahead', 'coachSkip', [], 'pink') + btn('I will look around', 'coachOn', [], 'ghost')},
  {t:'Next: Hamburg, a fiber, and one provider. Then the box may rest. I sit down here and tell you what is next. Mind the mate.', b:() => btn('Got it', 'coachOn', [], 'pink')},
];
const val = x => typeof x === 'function' ? x() : x;
const coachStep = () => {
  if (U.co < 0 || U.mini) { U.hot = null; return; } const was = U.co;
  while (U.co >= 0 && STEPS[U.co].ok && STEPS[U.co].ok()) coachSet(U.co + 1);
  const st = STEPS[U.co]; U.hot = st ? st.hot || ((a, x) => 0) : null;
  if (was !== U.co) { sfx('ok'); const a2 = st && val(st.at); if (U.modal && U.modal.k === 'angels') setTimeout(closeModal, 500); if (isPhone() && !U.modal && (U.sel || U.open) && !(a2 && U.sel && a2[1] === U.sel.id)) setTimeout(() => { if (!U.modal && !U.lf) { U.sel = null; U.open = false; render(true); map('home'); } }, 250); }
  const at = st && !U.modal && val(st.at); map('point', at && at[0], at && at[1]);
};
const coachStrip = () => { const st = U.co >= 0 && isPhone() && STEPS[U.co]; if (!st) return ''; const at = val(st.at), here = at && U.sel && U.sel.type === at[0] && U.sel.id === at[1];
  return `<div class="cstrip" data-k="cs">${charPic('kaktus', 42)}<div class="bubble">${esc(here && st.in || st.t)}${here ? '' : `<div class="btns">${st.b ? st.b() : st.go ? btn(st.go[0], st.go[1], val(st.go[2]), 'sm') : ''}</div>`}</div></div>`; };

/* ---------- the card at the bottom: the one thing that wants you now ---------- */
const nowOn = () => { const n = $('now'); return !!n && !U.modal && !U.mini && !S.sleep && !(isPhone() && document.body.classList.contains('sheet')); };
const spotDo = (id, words) => ({k:'s' + id, at:['spot', id], text:words, b:routine() ? btn(S.sw[id] ? 'Finish it' : 'The usual, please', 'usual', [id]) + btn('Show me', 'go', ['spot', id], 'ghost') : btn('Show me', 'go', ['spot', id])});
/* the next useful order, in the order a NOC would do it; nothing that somebody is on already */
const nextUp = () => {
  const js = arr(S.jobs), wait = js.filter(j => !j.run && j.kind !== 'desk'), h = q('hands', {}), night = S.t % 24 >= 22 || S.t % 24 < 8, me = S.me || {}, tired = q('awake', 0);
  const sn = k => (U.snooze[k] || 0) > S.t; if (!sn('bed') && S.phase !== 'tear' && (tired > 17 || night && tired > 13 || me.energy < 12 && tired > 7)) return {k:'bed', text:`You have been up for ${dur(tired)}. ${me.energy < 20 ? 'The switches begin to look like friends.' : 'Two cable crates and a hoodie make a bed.'}`, b:btn('Sleep six hours', 'me', ['sleep']) + btn('Not yet', 'snooze', ['bed'], 'ghost')};
  const fresh = me.shw === dayIdx() + 1; if (!sn('shw') && me.energy < 45 && !fresh && tired > 3) return {k:'shw', who:'flausch', text:'Flausch looks at you, very calmly, and opens a window. There is a shower behind hall C0. It wakes you up as well.', b:btn('Take a shower', 'care', ['shower']) + btn('Later', 'snooze', ['shw'], 'ghost')};
  if (!sn('eat') && me.energy < 35 && S.vou > lunchCost() + 1 && S.t - (me.ate || 0) > 5) return {k:'eat', who:'kitchen', text:'Suppenkelle has something warm in a pot. Nobody asks what. One voucher.', b:btn('Eat it', 'care', ['eat']) + btn('Later', 'snooze', ['eat'], 'ghost')};
  if (!sn('mate') && me.energy < 25 && S.mate > 15 && (me.jit || 0) < .5) return {k:'mate', text:['You are running low. There is a cold bottle with your name on it, and it is the only thing here that is labelled correctly.', 'Your eyes are open, but nobody is logged in. Mate?', 'You have read the same port number four times. It is still 42. Mate?', 'The keyboard has left an imprint on your face. It says “qwer”. There is mate.'][S.stats.sips % 4], b:btn('Drink a mate', 'care', ['mate']) + btn('Later', 'snooze', ['mate'], 'ghost')};
  if (S.phase === 'tear') { const hs = Object.keys(D.HALLS).filter(x => !hasJob('strip', j => j.arg === x)).map(x => [x, Object.keys(S.sw).filter(s => spotOf(s).hall === x), 0]).filter(x => x[1].length && x[1].every(s => !(spotOf(s).keep > S.t))); if (hs.length && js.length < 9) { const [x, l] = hs[0]; return {k:'h' + x, at:['hall', x], text:`${hallName(x)}: ${plural(l.length, 'switch', 'switches')}, and nobody needs them any more.`, b:btn('Pack it up', 'strip', [x]) + btn('Show me', 'go', ['hall', x], 'ghost')}; } }
  if (wait.length > 2 && h.free === 0 && arr(q('offer', [])).length && S.vou > lunchCost()) return {k:'help', who:'petra', text:`${plural(wait.length, 'job is', 'jobs are')} waiting for hands. ${plural(arr(q('offer', [])).length, 'angel')} could come right now.`, b:btn('Ask Heaven', 'angels', [])};
  if (S.phase === 'build' || S.phase === 'event') { const n = wait.length < 4 && buildNext(); if (n) return n; }
  const can = js.filter(j => q('handy', 0, j) && (me.energy || 0) >= Math.max(30, q('handy', 0, j))), sc = j => j.left + (miniOf(j) === U.lastMini ? 0 : 3) + (j.run ? 0 : 1), hd = can.sort((a, b) => sc(b) - sc(a))[0];   // the long ones, and not the same game twice
  if (js.length) return {k:'busy', who:(js.find(j => j.who) || {}).who, text:`${js.length === 1 ? 'One job' : js.length + ' jobs'} under way.${hd ? ` You could take one: ${hd.label}.` : ''}`, b:(hd ? btn(`Do it myself <span class="en">${icon('bolt')}${q('handy', 0, hd)}</span>`, 'handy', [hd.id]) : '') + btn('Skip ahead', 'skip', [], hd ? 'ghost' : '')};
  return {k:'calm', text:S.phase === 'event' ? 'Everything is up and nobody is shouting. Do not say it out loud.' : 'Nothing to do. Suspicious.', b:btn('Skip ahead', 'skip', [])};
};
const WISH = [(n, w) => `${n} is still without a switch. They want ${w}.`, (n, w) => `Next on my list: ${n}. ${w[0].toUpperCase() + w.slice(1)}, and a smile if we have one left.`, (n, w) => `${n} asked for ${w}. They asked nicely, which worries me.`, (n, w) => `At ${n} somebody is holding a cable and looking for the other side. They need ${w}.`, (n, w) => `${n}: ${w}. The form says “as soon as possible”, underlined, in 2019.`, (n, w) => `${n} has power, tables and no network. So, a restaurant. They want ${w}.`];
const wish = s => WISH[Object.keys(D.SPOTS).indexOf(s.id) % WISH.length](s.n, `${s.seats} ports${s.ap ? ' and ' + plural(s.ap, 'access point') : ''}`);
const buildNext = () => {
  const c = S.cores, slots = q('slots', {used:0, total:8}), t1 = (k, text, label, ...a) => ({k, text, b:btn(label, ...a)});
  if (!S.fb && !hasJob('fritz')) return {...t1('fritz', 'We have a hall, a truck and no internet. The Fritten!Box from my hallway is in the blue bag.', 'Plug it in', 'fritz'), at:['core', 'cw']};
  if (!Object.keys(S.sw).length && !c.cw) return spotDo(FIRSTSPOT, 'The box has four ports, and there are thirty of us. The cash desk could use a switch.');
  for (const id of ['cw', 'hh', 'ce', 'ber']) if (!c[id] && !jobFor('core', id)) return {...t1('c' + id, `${D.CORES[id].n} is still a box on the truck. It wants to go to ${D.CORES[id].where}.`, 'Send it', 'core', [id]), at:['core', id]};
  for (const id of ['cwhh', 'cwce', 'ceber']) { const p = D.PATHS[id]; if (!S.paths[id] && c[p.a] && c[p.b] && !jobFor('path', id)) return t1('p' + id, `${p.n}: both ends are up, and it is still dark in between.`, 'Light it', 'path', [id]); }
  if (S.fb === 1) for (const k of ['dhcp', 'dns']) if (!S.svc[k] && !jobFor('svc', k) && slots.used < slots.total) return t1('v' + k, `Until now the Fritten!Box is our ${D.SVCS[k].n}. When it goes home, that goes with it.`, `Set up ${D.SVCS[k].n}`, 'svc', [k, 1]);
  if (!S.evpn && S.paths.cwce && !hasJob('evpn') && Object.keys(S.ups).length) return t1('evpn', 'East and West are connected, but they do not share VLANs yet. EVPN does that. Flausch has a nice blanket and a config for it.', 'Set up EVPN', 'evpn');
  const ups = Object.keys(D.UPS).filter(u => !S.ups[u] && c[D.UPS[u].pop] && !jobFor('bgp', u)), upN = Object.keys(S.ups).length + jobs(j => j.kind === 'bgp').length; if (ups.length && upN < 2) return t1('u' + ups[0], `${D.UPS[ups[0]].n} would like to be our way out. ${upN ? 'Two ways out are a plan.' : S.fb === 1 ? 'Then the Fritten!Box can go home.' : 'Without one, this is a very large intranet.'}`, 'Start BGP', 'bgp', [ups[0]]);
  for (const k of ['dhcp', 'dns', 'radius', 'mon', 'nat64', 'netbog']) if (!S.svc[k] && !jobFor('svc', k) && slots.used < slots.total && S.t > 11) return t1('v' + k, `${D.SVCS[k].n} is not running. ${D.SVCS[k].why}`, `Set up ${D.SVCS[k].n}`, 'svc', [k, 1]);
  const sp = Object.values(D.SPOTS).filter(s => q('isOpen', false, s.hall)), half = sp.find(s => S.sw[s.id] && !S.sw[s.id].dead && rest(s.id).some(x => x[1] === 'link')), nu = sp.find(s => !S.sw[s.id]), dead = sp.find(s => S.sw[s.id] && S.sw[s.id].dead && !hasJob('swap', j => j.spot === s.id));
  if (dead) return {k:'d' + dead.id, at:['spot', dead.id], text:`The switch at ${dead.n} has fainted. Send a stand-in.`, b:btn('Show me', 'go', ['spot', dead.id])};
  if (S.t > 45 && !hasJob('rack')) { const st = Object.keys(D.STAGES).find(id => !S.voc.st[id] && q('online', false, id)); if (st) return {...t1('r' + st, `Stage “${D.STAGES[st]}” is online, and Zoom from the C3VOC stands next to it with a video rack and a hopeful number.`, 'Bring the rack', 'rack', [st]), at:['spot', st]}; }
  if (S.t > 48 && !hasJob('dect') && arr(q('dectNext', [])).length > (sp.some(s => !S.sw[s.id]) ? 1 : 0)) return t1('dect', 'Ring-Ring from the C3POC has antennas that would like to hang somewhere. Angels with a phone work faster.', 'Hang up two', 'dect');
  if (S.fav.day !== S.day && S.t % 24 > 11 && S.mate > 12 && arr(q('friendsUp', [])).length > 2) return t1('pals' + S.day, 'Some old friends of the house ask if you need a hand. One favour a day, and they like mate.', 'See who is around', 'pals');
  if (half) return spotDo(half.id, `${half.n} has a switch, but no way to the core.`); if (nu) return spotDo(nu.id, wish(nu));
  const more = sp.find(s => S.sw[s.id] && rest(s.id).length); if (more) return spotDo(more.id, `${more.n} still lacks ${rest(more.id).map(x => x[0]).join(' and ')}.`);
  if (ups.length) return t1('u' + ups[0], `${D.UPS[ups[0]].n} could carry some of the traffic too.`, 'Start BGP', 'bgp', [ups[0]]);
  for (const k of ['dns', 'dhcp']) if (S.svc[k] === 1 && !jobFor('svc', k) && slots.used < slots.total) return t1('w' + k, `One copy of ${D.SVCS[k].n} is running. The other one is hope.`, 'Start a second one', 'svc', [k, 1]);
  return null;
};
/* a ticket nobody can work on yet says what is missing, and gets out of the way while there is time */
const tixWhy = t => { const s = arr(t.spots)[0], w = S.sw[s], m = w && D.MODELS[w.model]; if (t.kind === 'choice' || t.kind === 'vlan' || !m) return ''; const p = q('ports', {used:0, total:0}, s), free = m.ports - (w.ap || 0) - ((S.px || {})[s] || 0) - ((S.tp || {})[s] || 0);
  return t.kind === 'wifi' && q('left', 0, 'ap') < t.n ? `They want ${plural(t.n, 'access point')}, and ${q('left', 0, 'ap') ? 'only ' + q('left', 0, 'ap') + ' are' : 'none is'} left in the crates. Take some down where nobody looks up, or say no nicely.` : t.kind === 'wifi' && !m.poe && !q('feeder', null, (spotOf(s) || {}).hall, 1) && q('left', 0, 'inj') < t.n ? 'No PoE around here, and we are out of injectors. Put a Purr nearby, or say no nicely.' : t.kind === 'ten' && !m.ten ? `They need 10G ports, and the ${m.n} there has none. Swap it, or say no nicely.` : free < t.n ? 'No free ports left on that switch. Swap it for a bigger one, or say no nicely.' : ''; };
const tixCard = t => { const y = tixWhy(t); if (y) return {text:`${t.title}. ${y}`, b:btn('Show me', 'go', ['spot', t.spots[0]]) + btn('Decline kindly', 'ticket', [t.id, 'no'], 'ghost')}; const s = t.kind !== 'choice' && arr(t.spots).find(x => spotOf(x) && !q('online', false, x)); return s ? {wait:t.due - S.t > 5, text:`${t.title}. For that, ${endName(s)} has to be online.`, b:(S.sw[s] ? routine() && rest(s).length ? btn('Finish it', 'usual', [s]) : '' : routine() && q('isOpen', true, spotOf(s).hall) ? btn('The usual there', 'usual', [s]) : '') + btn('Show me', 'go', ['spot', s], routine() ? 'ghost' : '') + btn('Read', 'readTix', [t.id], 'ghost')} : {b:btn('Read', 'readTix', [t.id])}; };
const nowList = () => {
  const L = [], d = S.dry || {}, st = U.co >= 0 && STEPS[U.co], busy = i => jobs(j => j.inc === i.id).length;
  if (d.mst && q('canRun', false)) L.push({k:'dry', cls:'red', pic:item('mate', 44), eye:'No mate', text:`Everybody works at ${Math.round(PACE.mst[d.mst] * 100)} % speed. Somebody has to fetch crates, and that is you.`, b:btn('Go on a mate run', 'run', [], 'pink')});
  if (d.fst && q('canDish', false)) L.push({k:'hungry', cls:'red', pic:item('soup', 44), eye:'No food', text:`Lunch is owed. The kitchen pays in vouchers, and there is a lot of dirty china.`, b:btn('Wash dishes', 'dish', [], 'pink')});
  if (st) L.push({k:'co' + U.co, who:'kaktus', eye:'Kaktus', step:`${U.co + 1} of ${STEPS.length}`, text:!isPhone() && st.in && U.sel && val(st.at)[1] === U.sel.id ? st.in : st.t, b:st.b ? st.b() : st.go ? btn(st.go[0], st.go[1], val(st.go[2])) : '', off:1});
  for (const i of openInc()) if (!busy(i)) L.push({k:'i' + i.id, cls:'red', pic:i.type === 'squirrel' && typeof CROWD !== 'undefined' ? `<svg width="52" height="52" viewBox="-24 -26 48 48" aria-hidden="true">${CROWD.squirrel(0, 0, 1.1)}</svg>` : '<span class="bang">!</span>', eye:i.spot ? endName(i.spot) : i.hall ? hallName(i.hall) : 'Trouble', text:i.title, b:btn('Look into it', 'incident', [i.id], 'red') + (i.spot || i.hall ? btn('Map', 'go', [i.spot ? 'spot' : 'hall', i.spot || i.hall], 'ghost') : '')});
  const v = q('visit', null); if (v) L.push({k:'v' + v.id, cls:'knocks', who:v.who, eye:castName(v.who) + ' is at the door', text:v.title, b:btn('Talk', 'visit', [])});
  if (S.shirts && !S.shirts.mine && S.phase === 'event') L.push({k:'shirts', cls:'yel', pic:art('item', 'shirt', 46), eye:'The angel shirts are here', text:`${plural(S.shirts.queue.length, 'angel')} in line, one box, not always the right sizes.`, b:btn('Hand out shirts', 'shirts', [], 'pink')});
  for (const t of openTix().sort((a, b) => a.due - b.due)) if (!(t.kind === 'vlan' && hasJob('tag', j => j.vid === vidOf(t)))) L.push({k:'t' + t.id, cls:'', pic:`<span class="tk">${icon('tix')}</span>`, eye:`${t.team}, ${dur(t.due - S.t)} left`, text:t.title, ...tixCard(t)});
  if (!st) L.push(nextUp());
  const z = x => (U.snooze[x.k] || 0) > S.t || x.wait ? 1 : 0; return L.sort((a, b) => z(a) - z(b));
};
const now = () => {
  const el = $('now'); el.hidden = !!S.sleep || S.phase === 'over' || !!U.lf || !!S.skip || (U.modal && U.modal.k === 'start') || isPhone() && document.body.classList.contains('sheet'); if (el.hidden) return;
  const L = nowList(), x = L[0]; if (!x) { el.hidden = true; return; } const n = L.length - 1 - (L[L.length - 1] !== x && !(U.co >= 0) ? 1 : 0);
  if (U.nowK !== x.k) { U.nowK = x.k; el.classList.remove('in'); void el.offsetWidth; el.classList.add('in'); }
  el.className = `card in ${x.cls || ''}`; put(el, `<div class="npic" data-k="${esc(x.k)}">${x.pic || charPic2(x.who || 'kaktus', 56)}</div><div class="grow"><div class="eyebrow">${esc(x.eye || 'What next')}${x.step ? `<span class="nstep">${x.step}</span>` : ''}${n > 0 ? `<button type="button" class="nmore" ${attr('tab', ['todo'])}>+${n} more</button>` : ''}${x.off ? `<button type="button" class="nmore" ${attr('coachOff')}>I know this</button>` : ''}</div><div class="ntx">${esc(x.text)}</div><div class="nb">${x.b || ''}</div></div>`);
};
const charPic2 = (id, px) => CORE2[id] || CAST[id] ? charPic(id, px) : face(id, px);

/* ---------- something happened: say it where it happened ---------- */
const DONE = {rack:'on air', dect:'phones ring', fritz:'is online', evpn:'is running', place:'is in', swap:'is swapped', link:'is connected', ap:'wifi is up', harden:'is hardened', patch:'ports patched', clean:'fiber cleaned', pull:'packed', strip:'hall is empty', sort:'counted', strap:'strapped down', tag:'VLAN tagged', trace:'pair traced', core:'is up', path:'is lit', bgp:'speaks BGP', svc:'is running', desk:'desk shift done', chore:'favour done', inc:'taken care of'};
const fxEl = (cls, html, x, y, ms) => { const e = document.createElement('div'); e.className = cls; e.innerHTML = html; e.style.left = x + 'px'; e.style.top = y + 'px'; $('fx').append(e); setTimeout(() => e.remove(), ms); return e; };
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const confetti = (x = innerWidth / 2, y = innerHeight * .4, n = 26) => { if (calm()) return; for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, r = 60 + Math.random() * 150, e = fxEl('cf', '', x, y, 1300); e.style.background = ['#FF4F9A', '#FFD23F', '#22C47A', '#2F8CFF', '#7B61FF'][i % 5]; e.style.setProperty('--dx', Math.cos(a) * r + 'px'); e.style.setProperty('--dy', Math.sin(a) * r - 40 + 'px'); } };
const jobPop = (j, own) => { if (!own && ['core', 'path', 'bgp', 'svc', 'trace', 'inc', 'desk', 'chore'].includes(j.kind)) return;   // those say it in words already
  const at = j.spot ? ['spot', j.spot] : j.kind === 'core' ? ['core', j.arg] : j.kind === 'strip' ? ['hall', j.arg] : null, p = at && map('screen', ...at), ph = isPhone(), W = innerWidth, H2 = innerHeight;
  let [x, y] = p || [W / 2, H2 * .45]; x = clamp(x, 90, W - 90); y = clamp(y, 130, H2 - 150); if (!own && (U.modal || ph && document.body.classList.contains('sheet') && y > H2 * .36)) return;
  fxEl('jp' + (own ? ' own' : ''), `${own ? item('energy', 34) : j.who ? face(j.who, 38, 'happy') : ''}<span>${own ? '<b>You did it!</b>' : ''}${own && U.ownSaid ? esc(U.ownSaid) : esc(j.spot ? endName(j.spot).split(':')[0] : j.kind === 'core' ? endName(j.arg) : j.kind === 'svc' ? (D.SVCS[j.arg] || {}).n : j.kind === 'bgp' ? (D.UPS[j.arg] || {}).n : j.kind === 'path' ? (D.PATHS[j.arg] || {}).n : '') + ' ' + (DONE[j.kind] || 'done')}</span>`, x, y - 30, own ? 2600 : 1900);
  if (own) { confetti(x, y, 18); sfx('win'); } else if (S.speed < 4 && !S.skip) sfx('tap');
};
/* numbers that jump say so at their counter; good things fly there from where you tapped */
const gain = (chip, n, it, src) => {
  const c = $(chip); if (!c || !n) return; const b = c.getBoundingClientRect(); if (!b.width) return; const x = b.left + b.width / 2, y = b.bottom;
  const land = () => { fxEl('gn ' + (n > 0 ? 'pos' : 'neg'), `${n > 0 ? '+' : '−'}${Math.abs(Math.round(n))}${it && it !== 'mood' ? item(it, 18) : ''}`, x, y, 1500); if (!calm() && c.animate) c.animate([{transform:'scale(1)'}, {transform:'scale(1.16)'}, {transform:'scale(1)'}], 260); };
  if (n < 0 || !src || calm() || !it || it === 'mood') return land(); const k = Math.min(5, Math.max(1, Math.round(n / (it === 'mate' || it === 'beer' ? 4 : 1))));
  for (let i = 0; i < k; i++) { const e = fxEl('fly', item(it, 30), src.x, src.y, 760 + i * 70); if (e.animate) e.animate([{transform:'translate(-50%,-50%) scale(.6)'}, {transform:`translate(calc(-50% + ${(Math.random() - .5) * 90}px),calc(-50% - ${30 + Math.random() * 50}px)) scale(1.2)`, offset:.35}, {transform:`translate(calc(-50% + ${x - src.x}px),calc(-50% + ${y - 20 - src.y}px)) scale(.6)`}], {duration:640 + i * 70, easing:'ease-in', fill:'forwards'}); }
  setTimeout(land, 640);
};
const watch = () => { if (U.modal && U.modal.k === 'morning') return;   // the delivery flies to its counters when the morning paper is closed
  const w = {vou:S.vou, mate:S.mate, beer:S.beer, mood:S.mood, en:(S.me || {}).energy || 0, js:Object.fromEntries(arr(S.jobs).map(j => [j.id, {id:j.id, kind:j.kind, spot:j.spot, arg:j.arg, who:j.who, left:j.left}]))}, o = U.was; U.was = w; if (!o) return;
  const src = U.src && performance.now() - U.src.at < 1500 ? U.src : {x:innerWidth / 2, y:innerHeight / 2};
  if (w.vou !== o.vou) gain('hStock', w.vou - o.vou, 'voucher', src); if (Math.abs(w.mate - o.mate) >= 3) gain('hStock', w.mate - o.mate, 'mate', src); if (w.beer - o.beer >= 3) gain('hStock', w.beer - o.beer, 'beer', src);
  if (Math.abs(w.mood - o.mood) >= .95) gain('hMood', w.mood - o.mood, 'mood'); if (Math.abs(w.en - o.en) >= 4 && !S.sleep) gain('hYou', w.en - o.en, w.en > o.en ? 'energy' : 'mood', src);
  let n = 0; for (const id in o.js) if (!w.js[id]) { const j = o.js[id], own = U.own === id; if (U.cut === id || !own && j.left > .5) continue; if (S.sleep) U.dreamt = (U.dreamt || 0) + 1; else if (n++ < 3) jobPop(j, own); } U.own = U.cut = null;
};

/* ---------- render ---------- */
let holding = 0, dirty = false, lastTick = 0;
const scrollMem = {};
const render = full => {
  if (!U.booted) return;
  coachStep();
  if (holding && Date.now() - holding < 2500) { dirty = true; return; }   // a finger is on a button: later
  dirty = false;
  const phone = isPhone(), L = $('left'), P = $('panel');
  put($('hud'), hud()); put($('tabbar'), tabbar());
  L.classList.toggle('closed', phone && (!U.open || !!U.sel));
  if (!phone || U.open && !U.sel) put(L.querySelector('.body'), left());
  P.hidden = !U.sel || phone && !!(U.lf && U.lf.onMap);
  if (U.sel) put(P.querySelector('.body'), panel().replace(/<div class="scroll"[^>]*>/, m => m + coachStrip()));
  document.body.classList.toggle('side', !phone && !P.hidden);
  document.body.classList.toggle('sheet', phone && (!P.hidden || !L.classList.contains('closed')));
  put($('mapctl'), `<div class="grp" role="group" aria-label="Floor">${[['Ground', 0], ['Upstairs', 1]].map(([n, l]) => `<button type="button" class="${U.level === l ? 'on' : ''}" aria-pressed="${U.level === l}" ${attr('level', [l])}>${n}</button>`).join('')}</div><div class="grp z"><button type="button" ${attr('zoom', [.8])} aria-label="Zoom out">−</button><button type="button" ${attr('zoom', [1.25])} aria-label="Zoom in">+</button></div>`);
  now();
  const nap = $('nap'); nap.hidden = !(S.sleep || S.skip) || !!U.modal; if (!nap.hidden) put(nap, S.sleep ? `<span class="zz">Z z z</span><span class="grow"><b>${hhmm(S.t)}</b> You are asleep on two cable crates.</span>${btn('Get up', 'up', [], 'sm')}` : `<span class="grow"><b>${hhmm(S.t)}</b> Skipping ahead until something happens.</span>${btn('Stop', 'up', [], 'sm')}`);
  const hint = $('hint'); hint.hidden = !(U.lf && U.lf.onMap);
  if (!hint.hidden) put(hint, `<span>Tap a core or a switch to connect ${esc(endName(U.lf.spot))} to it.</span>${btn('List', 'lfmap', [], 'sm')}`);
  const mo = $('modal'); mo.hidden = !U.modal;
  if (U.modal) { const c = $('modalCard'); put(c, M[U.modal.k]()); c.classList.toggle('wide', ['review', 'lid'].includes(U.modal.k)); c.setAttribute('aria-labelledby', 'mt'); }
  if (full) map('draw'); map('settle', !P.hidden ? U.sel : phone && innerWidth > innerHeight && !L.classList.contains('closed') ? {type:'core', id:'cw'} : null); watch();
};
const later = () => { if (!later.on) { later.on = 1; requestAnimationFrame(() => { later.on = 0; render(true); }); } };
const top = el => { const s = el && el.querySelector('.scroll'); if (s) s.scrollTop = 0; };

/* ---------- toasts ---------- */
const toast = (d, b) => {
  if (typeof d === 'string') d = {msg:d}; if (!d || !d.msg) return;
  const box = $('toasts'), key = d.msg + (d.title || '');
  const same = [...box.children].find(x => x.dataset.key === key || d.group && x.dataset.group === d.group); if (same) same.remove();
  const el = document.createElement('div'); el.className = 'toast ' + (['good', 'bad', 'goal'].includes(d.kind) ? d.kind : ''); el.dataset.key = key; if (d.group) el.dataset.group = d.group;
  el.innerHTML = `<div class="tx">${d.title ? `<b>${esc(d.title)}</b>` : ''}${esc(d.msg)}</div>${b || ''}`;
  el.addEventListener('click', e => { if (!e.target.closest('.b')) el.remove(); });
  box.append(el); while (box.children.length > (isPhone() ? 2 : 3)) box.firstChild.remove();
  setTimeout(() => el.remove(), d.ms || (b ? 9000 : 3200 + d.msg.length * 45));
};

/* ---------- actions of the interface; anything else goes to ACT ---------- */
const act = (name, ...a) => {
  const f = typeof ACT !== 'undefined' && ACT[name]; if (!f) return toast({msg:'That does not work yet.', kind:'bad'});
  let r; try { r = f(...a); } catch (e) { console.error('ACT.' + name, e); r = {err:'Something went wrong there. Try again.'}; }
  if (r && r.err) toast({msg:r.err, kind:'bad'}); later(); return r || {ok:true};
};
const openModal = (k, id) => {
  if (!U.modal) { U.resume = S.speed; U.focus = document.activeElement && document.activeElement.matches(':focus-visible') ? document.activeElement : null;   // only keyboard users get their place back
     if (S.speed) act('speed', 0); }
  U.modal = {k, id}; U.armed = null; $('toasts').textContent = ''; render(); const c = $('modalCard'); c.scrollTop = 0; c.focus({preventScroll:true});
};
/* what an answer did, in a few chips */
const fxText = f => { if (!f) return ''; const o = [], a = (v, t) => { if (v) o.push(fact(`${v > 0 ? '+' : ''}${v} ${t}`, v > 0 ? 'ok' : 'warn')); }; a(f.mood, 'mood'); a(f.vou, 'vouchers'); a(f.mate, 'mate'); a(f.beer, 'beer'); a(f.energy, 'energy'); a(f.angels, 'free angels'); for (const k in f.stock || {}) a(f.stock[k], (PARTS[k] || [])[0] ? PARTS[k][0].toLowerCase() : (D.MODELS[k] || {n:k}).n); if (f.hours) o.push(fact(`${dur(f.hours)} of work for somebody`, 'warn')); if (f.sticker) o.push(fact('a sticker', 'ok')); return o.join(''); };
/* a hands-on job: everything else stops, the mini-game has its own full-screen layer */
const playMini = p => {
  if (!p || U.mini) return; U.mini = true; U.lastMini = p.mini; const back = S.speed, held = !!U.modal; if (back) act('speed', 0); $('toasts').textContent = '';
  const done = r => { if (!U.mini) return; U.mini = false; U.said = []; if (r && r.ok && p.job) U.own = p.job; act('miniDone', r || {ok:false}); const said = U.said; U.said = null; if (U.own) U.ownSaid = said.filter(d => d.kind !== 'bad').map(d => d.msg)[0]; for (const d of said) if (!U.own || d.kind === 'bad') toast(d); if (!held && back) act('speed', back); if (p.kind !== 'fx' && U.modal && ['crisis', 'you'].includes(U.modal.k)) closeModal(); render(true); if (r && r.ok) sfx('ok'); };
  if (typeof PLAY === 'undefined') return done({ok:true, stars:2}); try { PLAY(p.mini, {lvl:p.lvl, shaky:p.shaky, seed:p.seed, ctx:p.ctx, title:p.title, auto:p.auto}, done); } catch (e) { console.error('PLAY', e); done({ok:true, stars:1}); }
};
const popup = (k, id) => { if (U.modal) (U.queue ||= []).push([k, id]); else openModal(k, id); };
const closeModal = () => { if (!U.modal) return; const was = U.modal.k; if (was === 'visit' && !U.reply && q('visit', null)) U.snooze['v' + q('visit', null).id] = S.t + 1; if (was === 'inc') U.snooze['i' + U.modal.id] = S.t + 1; U.modal = null; U.armed = null; if (was !== 'start' && S.phase !== 'over' && U.resume) act('speed', U.resume); U.resume = 0; if (U.focus && U.focus.isConnected) U.focus.focus({preventScroll:true}); else if (document.activeElement) document.activeElement.blur(); U.focus = null; if (U.queue && U.queue.length) return openModal(...U.queue.shift()); render(); };
const endLink = () => { if (U.lf) { U.lf = null; map('linking', null); } };
const setSpeed = n => { if (n) U.before = n; act('speed', n); };
const H = {
  speed:setSpeed, pause:() => setSpeed(S.speed ? 0 : U.before || 1),
  cycle:() => { const c = S.speed || U.before, n = c === 1 ? 2 : c === 2 ? 4 : 1; setSpeed(n); },
  theme() { const r = document.documentElement, d = r.classList.toggle('dark'); try { localStorage.setItem('c3noc-theme', d ? 'dark' : 'light'); } catch (e) { /* private mode */ } themeColor(); render(true); },
  skip:() => { const was = S.speed; act('skip'); if (S.skip && !was) U.before = S.speed; }, you() { U.meOut = ''; openModal('you'); }, lid:() => openModal('lid'), stk(id) { U.stk = id; render(); }, visit() { U.reply = null; openModal('visit'); }, shirts() { U.wore = null; openModal('shirts'); },
  handy(id) { act('handy', id); }, cancel(id) { U.cut = id; act('cancel', id); }, coachOff() { coachSet(-1); render(); }, coachSkip() { coachSet(U.co + 1); H.skip(); }, care(k) { U.meOut = ''; H.me(k); if (U.meOut) toast({msg:U.meOut, kind:'good'}); }, readTix(id) { H.tab('tix'); const e = document.querySelector(`#left [data-k="k${id}"]`); if (e) e.scrollIntoView({block:'nearest'}); }, coachOn() { coachSet(U.co + 1); render(); }, snooze(k) { U.snooze[k] = S.t + 3; render(); },
  linkRec(id) { const r = recLink(id); if (r && !act('link', id, r.b, r.o).err) sfx('tap'); }, traceRec(id) { const r = recLink(id); if (r && r.o.pair) act('trace', r.o.pair); },
  usual(id) { const s = spotOf(id), m = S.sw[id] ? null : recModel(s); if (!S.sw[id] && (!m || act('place', id, m).err)) return; for (const f of rest(id)) f[2](); sfx('tape'); later(); }, run() { act('run'); }, dish() { act('dish'); },
  me(k) { const r = act('me', k); if (r.err) return; sfx(k === 'mate' || k === 'beer' ? 'mate' : 'ok'); U.meOut = r.out || ''; if (k === 'sleep' && U.modal) { U.resume = S.speed || 1; closeModal(); if (!S.speed) act('speed', 1); } else render(); },
  answer(id, n) { const b = q('visit', null); if (!b) return closeModal(); const o = b.opts[n], r = act('beat', id, n); if (r.err) return; U.reply = {b, label:o.label, out:r.out, fx:fxText(o.fx)}; render(); $('modalCard').scrollTop = 0; },
  shirt(id, s) { const r = act('shirt', id, s); if (!r.err) { U.wore = {id, out:r.out, fit:r.fit}; sfx(r.fit ? 'ok' : 'win'); } render(); $('modalCard').scrollTop = 0; }, shirtRest() { act('shirtRest'); render(); },
  mute() { if (typeof SFX === 'undefined') return; SFX.mute(!SFX.muted); try { localStorage.setItem('c3noc-mute', SFX.muted ? '1' : ''); } catch (e) { /* private mode */ } if (!SFX.muted) sfx('ok'); render(); },
  redo() { const r = act('redo'); if (!r.err) { U.modal = null; U.sel = null; U.queue = []; U.was = null; openModal('morning'); } },
  cyber(id) { const r = act('cyber', id); if (!r.err) { sfx('ok'); toast({msg:r.out, kind:'good', group:'cyber', ms:2200}); } },
  stickOn(id) { const r = act('stickOn', id); if (!r.err) { sfx('tape'); if (r.out) toast({msg:r.out, kind:'good'}); } },
  beg(k) { if (!act('beg', k).err) { sfx('mate'); closeModal(); } },
  pals:() => { H.tab('core'); setTimeout(() => { const e = document.querySelector('[data-k="pals"]'); if (e) e.scrollIntoView({block:'start'}); }, 60); },
  bye() { U.bye = 1; try { localStorage.setItem('c3noc-bye', '1'); } catch (e) { /* private mode */ } render(true); },
  menu:() => openModal('menu'), dash:() => { U.px = false; openModal('dash'); }, px:() => { U.px = !U.px; render(); }, help:() => openModal('help'), angels:() => openModal('angels'), review:() => { U.slide = 0; openModal('review'); }, lounge:() => openModal('party'), reload:v => { try { sessionStorage.setItem('c3noc-upd', v); } catch (e) { /* private mode */ } save(); location.reload(); }, updLater:() => { upd.quiet = Date.now() + 36e5; const e = $('upd'); if (e) e.remove(); }, party:how => { sfx('tap'); const r = act('party', how); if (r && r.done) { U.slide = 0; confetti(); openModal('review'); } else render(true); }, incident:id => openModal('inc', id),
  incmap(t, id) { closeModal(); pick(t, id, true); },
  tab(k, toggle) { const same = U.open && !U.sel && U.tab === k; if (toggle && isPhone() && same) U.open = false; else { if (isPhone()) { U.sel = null; endLink(); map('draw'); } U.open = true; U.tab = k; } render(); if (!same) top($('left')); },
  close() { if (U.sel) { endLink(); U.sel = null; U.swap = null; map('draw'); } else U.open = false; $('left').classList.remove('full'); $('panel').classList.remove('full'); render(); },
  closeModal, go:(t, id) => pick(t, id, true), fold(k) { U.folds[k] = !U.folds[k]; render(); },
  arm(k) { U.armed = k; clearTimeout(U.armT); U.armT = setTimeout(() => { U.armed = null; render(); }, 4000); render(); },
  level(l) { U.level = l; map('level', l); render(); }, zoom:f => map('zoom', f),
  need(k) { const n = arr(q('need', [])).find(x => x.k === k) || {}, go = n.go; if (n.spot) return pick('spot', n.spot, true); if (!go) return; const t = {tickets:'tix', vlans:'tix', services:'core', ups:'core'}[go] || go;
    if (TABS.some(x => x[0] === t)) return H.tab(t); if (['angels', 'help', 'menu'].includes(t)) return openModal(t); for (const [ty, o] of [['spot', D.SPOTS], ['hall', D.HALLS], ['core', D.CORES], ['path', D.PATHS], ['up', D.UPS]]) if (o[t]) return pick(ty, t, true); H.tab('core'); },
  begin() { sfx('tap'); const fresh = S.phase === 'build' && S.t < D.T0 + .02 && !S.jobs.length && !Object.keys(S.cores).length; coachSet(fresh ? coachGet() === 'x' ? -1 : 0 : Number.isFinite(+coachGet()) && coachGet() !== null && coachGet() !== '' && coachGet() !== 'x' ? +coachGet() : -1); U.was = null; U.modal = null; U.armed = null; U.focus = null; if (!S.speed && S.phase !== 'over') setSpeed(U.resume || 1); U.resume = 0; if (S.phase === 'over') return openModal(q('party', null) ? 'party' : 'review'); U.open = !isPhone(); U.tab = 'todo'; if (S.morning && (S.morning.first && S.t < D.T0 + .3 || S.t - (S.morning.day * 24 + 9) < .3)) openModal('morning'); render(true); if (isPhone()) map('home'); },
  fresh() { act('reset'); Object.assign(U, {sel:null, lf:null, swap:null, armed:null, modal:null, snooze:{}, tab:'todo', slide:0, queue:[], hadSave:false, apn:null, span:{}}); map('linking', null); H.level(0); H.begin(); },
  hidx(i) { U.hidx = U.hidx === i ? -1 : i; render(); }, slide(d) { U.slide += d; render(); $('modalCard').scrollTop = 0; },
  lfon(spot, backup) { U.lf = {spot, backup, b:null, ri:0}; map('linking', spot); render(); top($('panel')); },
  lfoff() { endLink(); render(true); top($('panel')); },
  lfmap() { if (!U.lf) return; U.lf.onMap = !U.lf.onMap; if (!isPhone() && U.lf.onMap) { U.lf.onMap = false; toast({msg:'Tap one of the marked switches or cores on the map.', ms:4000}); } render(); },
  lfto(b) { if (U.lf) Object.assign(U.lf, {b, ri:0, speed:null, onMap:false}); render(); top($('panel')); },
  lfroute(i) { U.lf.ri = i; render(); }, lfspeed(v) { U.lf.speed = v; render(); },
  lfgo() { const f = U.lf; if (!f) return; const r = act('link', f.spot, f.b, f.now); if (r && !r.err) { endLink(); render(true); top($('panel')); } },
  swapon(id) { U.swap = id; render(); top($('panel')); }, swapoff() { U.swap = null; render(); },
  swap(id, m) { if (!act('swap', id, m).err) { U.swap = null; render(); top($('panel')); } }, place(id, m) { if (!act('place', id, m).err) { render(); top($('panel')); } },
  apn(id, n) { U.apn = {id, n:Math.max(0, n)}; render(); }, apgo(id, n) { if (!act('ap', id, n).err) U.apn = null; render(); },
  traceall(ids) { let ok = 0; for (const id of ids) if (!act('trace', id).err) ok++; else break; if (ok) toast({msg:`${plural(ok, 'pair')} to trace. Bring the light source.`, kind:'good'}); },
  inc(id, k, arg) { const r = act('inc', id, k, arg); if (r.msg) toast({msg:r.msg, kind:r.kind}); const i = arr(S.inc).find(x => x.id === id); if (!r.err && k !== 'pick' && U.modal && U.modal.k === 'inc' && (!i || i.state === 'fixed') && !(i && i.done)) closeModal(); else render(); if (r.ok && k === 'pick' && i && i.state === 'fixed') sfx('win'); },
};
const pick = (type, id, focus) => {
  if (U.lf && type !== 'link') endLink();
  if (type == null || id == null) { H.close(); return; }
  const o = {spot:D.SPOTS, hall:D.HALLS, core:D.CORES}[type], lvl = o && o[id] && o[id].lvl;
  U.sel = {type, id}; U.swap = null; U.apn = null; U.armed = null; $('panel').classList.remove('full');
  if (lvl != null && lvl !== U.level && type !== 'core') { U.level = lvl; map('level', lvl); }
  render(true); if (focus) map('focus', type, id); top($('panel'));
};
const linkTo = b => { if (!U.lf) return; if (!arr(q('targets', [], U.lf.spot)).some(t => t.b === b)) return toast({msg:'No cable gets there from here.', kind:'bad'}); H.lfto(b); };

const themeColor = () => { const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = document.documentElement.classList.contains('dark') ? '#13294A' : '#57C4E5'; };
/* ---------- what the engine tells us ---------- */
const on = (ev, d) => {
  if (!U.booted) return;
  if (ev === 'tick') { const n = performance.now(); if (n - lastTick < 250) return; lastTick = n; render(); map('tick'); }
  else if (ev === 'change') later();
  else if (ev === 'toast') { if (U.said) return void U.said.push(d); if (isPhone() && d && d.kind !== 'bad' && (S.sleep || U.modal)) return; toast(d); }
  else if (ev === 'incident') { if (!nowOn()) toast({title:d && d.title || 'Something is wrong', msg:d && d.spot ? endName(d.spot) : d && d.hall ? hallName(d.hall) : 'Have a look.', kind:'bad'}, btn('Look', 'incident', [d && d.id], 'sm red')); sfx('alarm'); later(); }
  else if (ev === 'ticket') { if (!nowOn()) toast({title:(d && d.team ? d.team + ' asks' : 'New ticket'), msg:d && d.title || '', kind:'goal', group:'ticket', ms:5000}, btn('Read', 'tab', ['tix'], 'sm')); sfx('beep'); later(); }
  else if (ev === 'phase') { const k = d && d.phase || d, x = k === 'event' ? ['phase', 'event'] : k === 'tear' ? ['phase', 'tear'] : k === 'over' ? [q('party', null) ? 'party' : 'review'] : null; if (!x) return later(); if (k === 'over') U.slide = 0; if (U.modal) (U.queue ||= []).push(x); else openModal(...x); sfx(k === 'event' ? 'door' : 'tape'); }
  else if (ev === 'mini') playMini(d);
  else if (ev === 'morning') { popup('morning'); sfx('door'); }
  else if (ev === 'crisis') { popup('crisis', d); sfx('fail'); }
  else if (ev === 'shirts') { U.wore = null; popup('shirts'); }
  else if (ev === 'visit') { if (!nowOn()) toast({title:castName(d.who) + ' is at the door', msg:d.title, kind:'goal', group:'visit', ms:6000}, btn('Talk', 'visit', [], 'sm')); sfx('door'); later(); }
  else if (ev === 'goal') { toast({title:'Day goal done', msg:`${d.text}. ${d.prize}`, kind:'good'}); sfx('win'); confetti(); }
  else if (ev === 'sticker') { toast({title:'A new sticker', msg:d.n + ': ' + d.t, kind:'good', ms:5000}, btn('Look', 'lid', [], 'sm ghost')); sfx('win'); }
  else if (ev === 'awake') { if (d && d.call) { toast({title:'Your phone rings', msg:d.call, kind:'bad'}); sfx('ring'); } else if (U.dreamt) toast({title:'While you slept', msg:`${plural(U.dreamt, 'job')} finished by themselves. Well, by angels.`, kind:'good'}); U.dreamt = 0; later(); }
};

/* ---------- input ---------- */
const dispatch = el => {
  if (el.disabled) return; holding = 0; const name = el.dataset.act; let a = []; try { a = JSON.parse(el.dataset.args || '[]'); } catch (e) { /* never ours */ }
  const t = el.closest('.toast'); if (t) t.remove();
  if (name !== 'arm') U.armed = null; if (U.mini) return;
  if (H[name]) H[name](...a); else act(name, ...a);
};
const listen = () => {
  document.addEventListener('click', e => { const el = e.target.closest && e.target.closest('[data-act]'); if (el) dispatch(el); else if (e.target.id === 'modal' && U.modal && !['start', 'review', 'visit', 'morning', 'shirts', 'party'].includes(U.modal.k)) closeModal(); });
  document.addEventListener('gesturestart', e => e.preventDefault()); document.addEventListener('dblclick', e => e.preventDefault());   // iOS Safari zooms the page otherwise
  document.addEventListener('pointerup', e => { U.src = {x:e.clientX, y:e.clientY, at:performance.now()}; }, true);
  document.addEventListener('pointerdown', e => { if (e.target.closest && e.target.closest('[data-act]')) holding = Date.now(); }, true);
  const up = () => { if (holding) setTimeout(() => { holding = 0; if (dirty) render(true); }, 60); };
  document.addEventListener('pointerup', up, true); document.addEventListener('pointercancel', up, true);
  document.addEventListener('keydown', e => {
    const el = e.target, typing = el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.nodeName); if (typing || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.key === 'Escape') { if (U.modal) { if (U.modal.k !== 'start') closeModal(); } else if (U.lf) { if (U.lf.b != null) H.lfto(null); else H.lfoff(); } else if (U.swap) H.swapoff(); else if (U.sel || isPhone()) H.close(); return; }
    if ((e.key === 'Enter' || e.key === ' ') && el && el.nodeName === 'TR' && el.dataset.act) { e.preventDefault(); return dispatch(el); }
    if (U.modal) { if (e.key === 'Tab') trap(e); else if (U.modal.k === 'review' && /^Arrow(Left|Right)$/.test(e.key)) H.slide(e.key === 'ArrowRight' ? 1 : -1); return; }
    if (e.key === ' ') { if (el && el.closest('button,a') && el.matches(':focus-visible') && !el.closest('.speed')) return; e.preventDefault(); U.ate = true; H.pause(); }
    else if (e.key in {1:1, 2:1, 3:1}) setSpeed({1:1, 2:2, 3:4}[e.key]);
    else if (e.key === 's' || e.key === 'S') H.skip();
    else if (e.key === 'n' || e.key === 'N') { const b = document.querySelector('#now:not([hidden]) .nb .b'); if (b) dispatch(b); }
  });
  document.addEventListener('keyup', e => { if (e.key === ' ' && U.ate) { U.ate = false; e.preventDefault(); } });
  for (const id of ['left', 'panel']) drag($(id));
  addEventListener('resize', () => { render(true); });
};
const trap = e => { const f = [...$('modalCard').querySelectorAll('button:not(:disabled),a[href],[tabindex="0"]')]; if (!f.length) return; const a = document.activeElement, i = f.indexOf(a); if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } };
/* the sheet's handle: up (or left) makes it tall, down (or right) puts it away, a tap toggles */
const drag = sheet => {
  const h = sheet.querySelector('.grab'); let s = null;
  h.addEventListener('pointerdown', e => { s = [e.clientX, e.clientY]; h.setPointerCapture(e.pointerId); });
  const wide = () => matchMedia('(orientation:landscape) and (max-height:500px)').matches;
  h.addEventListener('pointermove', e => { if (!s) return; const d = wide() ? e.clientX - s[0] : e.clientY - s[1]; sheet.style.transform = d > 0 ? wide() ? `translateX(${d}px)` : `translateY(${d}px)` : ''; });
  h.addEventListener('pointerup', e => { if (!s) return; const d = wide() ? e.clientX - s[0] : e.clientY - s[1]; s = null; sheet.style.transform = '';
    if (Math.abs(d) < 8) { if (wide()) H.close(); else sheet.classList.toggle('full'); } else if (d < -30) sheet.classList.add('full'); else if (d > 30) { if (sheet.classList.contains('full') && d < 220) sheet.classList.remove('full'); else H.close(); } });
  h.addEventListener('pointercancel', () => { s = null; sheet.style.transform = ''; });
};

/* ---------- a newer version is live ---------- */
const newer = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; };
const upd = {at:0, quiet:0};
/* looks every half hour and when somebody comes back to the tab; never in the middle of a hands-on game */
const lookForNew = async () => {
  const now = Date.now(); if (!/^http/.test(location.protocol) || document.hidden || now < upd.quiet || now - upd.at < 6e4 || $('upd')) return; upd.at = now;
  let v = ''; try { const r = await fetch('version.json', {cache:'no-store'}); v = r.ok ? (await r.json()).version : ''; } catch (e) { return; }   // offline: the game does not mind
  if (!/^\d+\.\d+\.\d+$/.test(v) || !newer(v, APP) || $('upd')) return;
  let tried = null; try { tried = sessionStorage.getItem('c3noc-upd'); } catch (e) { /* private mode */ } if (tried === v) { upd.quiet = now + 6e5; try { sessionStorage.removeItem('c3noc-upd'); } catch (e) { /* private mode */ } return; }   // reloaded for it already, and the old page came back: give it ten minutes
  if (document.documentElement.classList.contains('mini-on')) { upd.at = 0; return; }
  const e = document.createElement('div'); e.id = 'upd'; e.className = 'card'; e.setAttribute('role', 'status'); e.innerHTML = `<div class="grow"><div class="nm">There is a new version</div><div class="tx">Kaktus has deployed ${v}. Reload to get it. Your game stays exactly where it is.</div></div><div class="btns">${btn('Reload', 'reload', [v], 'pink')}${btn('Later', 'updLater', [], 'ghost')}</div>`; document.body.append(e);
};

/* ---------- boot ---------- */
const init = () => {
  U.hadSave = hasSave();
  try { if (typeof SFX !== 'undefined' && localStorage.getItem('c3noc-mute')) SFX.mute(true); } catch (e) { /* private mode */ }
  G.on = on; G.start();
  setTimeout(lookForNew, 4000); setInterval(lookForNew, 6e4 * 30); document.addEventListener('visibilitychange', lookForNew);
  U.booted = true; U.open = !isPhone(); U.resume = 0; U.before = S.speed || 1;
  themeColor(); listen(); map('init', $('map'));
  const sp = S.speed; if (sp) act('speed', 0); U.resume = sp; U.modal = {k:'start'};
  render(true); $('modalCard').focus({preventScroll:true});
  let t0 = performance.now();
  const loop = t => { const ms = Math.min(250, Math.max(0, t - t0)); t0 = t; if (!document.hidden) try { G.frame(ms); } catch (e) { if (!q.seen.frame) { q.seen.frame = 1; console.error('G.frame', e); } } requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
};
/* How much of the screen the sheets cover, for whoever centres the map: px from each side. */
const insets = () => { const r = {l:0, t:64, r:0, b:0}, W = innerWidth, Hh = innerHeight; for (const id of ['left', 'panel', 'tabbar']) { const el = $(id); if (!el || el.hidden) continue; const b = el.getBoundingClientRect(); if (!b.width || !b.height) continue; if (b.width > W * .8) r.b = Math.max(r.b, Hh - b.top); else if (b.left < W / 3) r.l = Math.max(r.l, b.right); else r.r = Math.max(r.r, W - b.left); } return r; };
return Object.assign(U, {init, on, upd, lookForNew, pick, linkTo, render, toast, openModal, closeModal, insets, H, esc});
})();
if (typeof document !== 'undefined' && typeof G !== 'undefined' && document.getElementById('map')) UI.init();
