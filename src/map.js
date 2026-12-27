/* The map: one SVG, our own drawing of the halls. World units are 4 per metre with y flipped; markers keep their size on
   screen through --ns. draw() is keyed (only markup that changed touches the DOM), tick() only swaps classes. */
const MAP = (() => {
  const K = 4, TOP = 466, NS = 'http://www.w3.org/2000/svg';
  const X = x => +(x * K).toFixed(1), Y = y => +((TOP - y) * K).toFixed(1), P = p => X(p[0]) + ' ' + Y(p[1]);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), hyp = Math.hypot;
  const BOX = {x0:86, x1:806, y0:134, y1:460};                  // what "the whole map" means, in metres
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ui = () => typeof UI === 'undefined' ? null : UI;

  /* ---------- geometry ---------- */
  const inside = (p, poly) => { let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const a = poly[i], b = poly[j];
      if ((a[1] > p[1]) !== (b[1] > p[1]) && p[0] < (b[0] - a[0]) * (p[1] - a[1]) / (b[1] - a[1]) + a[0]) c = !c; }
    return c; };
  const segDist = (p, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy;
    const t = l ? clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l, 0, 1) : 0; return hyp(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); };
  const lineDist = (p, pts) => { let d = 1e9; for (let i = 1; i < pts.length; i++) d = Math.min(d, segDist(p, pts[i - 1], pts[i])); return d; };
  const edgeDist = (p, poly) => lineDist(p, [...poly, poly[0]]);
  const polyD = poly => 'M' + poly.map(P).join('L') + 'Z';
  const mid = pts => { let L = 0; for (let i = 1; i < pts.length; i++) L += hyp(pts[i][0] - pts[i-1][0], pts[i][1] - pts[i-1][1]);
    let h = L / 2; for (let i = 1; i < pts.length; i++) { const a = pts[i-1], b = pts[i], l = hyp(b[0] - a[0], b[1] - a[1]);
      if (h <= l && l) return [a[0] + (b[0] - a[0]) * h / l, a[1] + (b[1] - a[1]) * h / l]; h -= l; } return pts[0]; };

  /* ---------- where the labels go: [text, x, y, size, sub, rotation, outside the hall?] ---------- */
  const LAB = {
    A4:['A4', 152, 359, 19], AX:['Central Entrance', 201.5, 306, 6.1, '', -42], A1:['A1', 249, 211, 22], TT:['Food tent', 237, 182, 8, '', 51],
    A2:['A2', 164, 205, 12], B1:['B1', 365, 266, 17, 0, 0, 1], B2:['B2', 470, 266, 17, 0, 0, 1], B3:['B3', 546, 266, 17, 0, 0, 1],
    B4:['B4', 623, 253, 17, 0, 0, 1], B7:['B7', 480, 144, 17, 0, 0, 1], FE:['East', 702, 269, 15, 0, 0, 1],
    A4U:['A4 up', 152, 370, 14, 0, 0, 1], C1:['Central up', 294, 332, 10, 0, 0, 1], B1U:['B1 up', 367, 266, 15, 0, 0, 1], B2U:['B2 up', 471, 266, 15, 0, 0, 1],
    B3U:['B3 up', 547, 266, 15, 0, 0, 1], B4U:['B4 up', 623, 256, 15, 0, 0, 1], FEU:['East up', 696, 269, 14, 0, 0, 1],
  };
  const UPAT = {wil:[227, 443], lol:[290, 449], mag:[352, 443], hur:[711, 447], bcx:[776, 443]};

  /* ---------- corridors: links walk along these, side by side ---------- */
  const N = {cw:D.CORES.cw.at, ce:D.CORES.ce.at,
    q:[226, 360], y0:[262, 350], y1:[340, 350], y2:[414, 350], y3:[470, 350], y4:[546, 350], y5:[581, 350], y6:[623, 350], y7:[692, 348],
    c0:[414, 276], c1:[424, 256], a0:[236, 317], a1:[212, 294], a2:[184, 268], a3:[181, 246], e0:[256, 318], e1:[276, 298]};
  const EDGES = 'cw-y0 q-y0 y0-y1 y1-y2 y2-y3 y3-y4 y4-y5 y5-y6 y6-y7 y7-ce y2-c0 c0-c1 cw-a0 a0-a1 a1-a2 a2-a3 cw-e0 a0-e0 e0-y0 e0-e1'.split(' ').map(e => e.split('-'));
  const GATES = {A4:['cw', 'q'], A4U:['cw', 'a0'], AX:['e0', 'e1'], C1:['e1'], A1:['a1', 'e0'], TT:['a3'], A2:['a3'], B1:['y1', 'y2'], B1U:['y1', 'y2'], B2:['y2', 'y3'],
    B2U:['y3'], B3:['y4'], B3U:['y4'], B4:['y5', 'y6'], B4U:['y5', 'y6'], B7:['c1'], FE:['ce', 'y7'], FEU:['ce', 'y7']};
  const adj = {}; for (const [a, b] of EDGES) { (adj[a] = adj[a] || []).push(b); (adj[b] = adj[b] || []).push(a); }
  const nd = (a, b) => hyp(a[0] - b[0], a[1] - b[1]);
  const walkMemo = {};
  /* Shortest walk from a set of gates to another; core sites are never walked through. Returns node ids. */
  function walk(a, b) {
    const key = a + '>' + b; if (walkMemo[key] !== undefined) return walkMemo[key];
    const A = D.SPOTS[a], B = D.SPOTS[b], end = B ? GATES[B.hall] : [b], from = A ? GATES[A.hall] : [a];
    const dist = {}, prev = {}, todo = new Set();
    for (const g of from) if (N[g] && (A ? g !== 'cw' && g !== 'ce' || g === b : true)) { dist[g] = A ? nd(A.at, N[g]) : 0; todo.add(g); }
    let best = null, bd = 1e9;
    while (todo.size) { let u = null; for (const n of todo) if (u === null || dist[n] < dist[u]) u = n; todo.delete(u);
      if (end.includes(u) && (!B || u !== 'cw' && u !== 'ce')) { const d = dist[u] + (B ? nd(B.at, N[u]) : 0); if (d < bd) { bd = d; best = u; } }
      if ((u === 'cw' || u === 'ce') && u !== a) continue;
      for (const v of adj[u] || []) { const d = dist[u] + nd(N[u], N[v]); if (!(d >= dist[v])) { dist[v] = d; prev[v] = u; todo.add(v); } } }
    const r = []; for (let n = best; n; n = prev[n]) r.unshift(n);
    return walkMemo[key] = best ? {n:r, len:bd} : null;
  }
  const W = {100:3.5, 40:2.7, 10:2, 1:1.3}, RIM = 1.3;          // tube widths in metres
  const at = id => (D.SPOTS[id] || D.CORES[id] || {at:[0, 0]}).at;
  const sameSide = (a, b) => D.SPOTS[a] && D.SPOTS[b] && nd(at(a), at(b)) < 70;
  const hash = s => { let h = 7; for (const c of String(s)) h = h * 31 + c.charCodeAt(0) | 0; return Math.abs(h); };
  function curve(a, b, id, bend) {
    const dx = b[0] - a[0], dy = b[1] - a[1], s = bend == null ? (hash(id) % 2 ? 1 : -1) * .13 : bend, c = [(a[0] + b[0]) / 2 - dy * s, (a[1] + b[1]) / 2 + dx * s], pts = [];
    for (let i = 0; i <= 8; i++) { const t = i / 8, u = 1 - t; pts.push([u*u*a[0] + 2*u*t*c[0] + t*t*b[0], u*u*a[1] + 2*u*t*c[1] + t*t*b[1]]); }
    return {d:`M${P(a)}Q${P(c)} ${P(b)}`, pts};
  }
  function rounded(pts) {
    let d = 'M' + P(pts[0]);
    for (let i = 1; i < pts.length - 1; i++) { const a = pts[i-1], b = pts[i], c = pts[i+1], l1 = nd(a, b) || 1, l2 = nd(b, c) || 1, r1 = Math.min(13, l1 / 2), r2 = Math.min(13, l2 / 2);
      d += `L${P([b[0] + (a[0] - b[0]) * r1 / l1, b[1] + (a[1] - b[1]) * r1 / l1])}Q${P(b)} ${P([b[0] + (c[0] - b[0]) * r2 / l2, b[1] + (c[1] - b[1]) * r2 / l2])}`; }
    return {d:d + 'L' + P(pts[pts.length - 1]), pts};
  }
  /* All routes at once, because neighbours in a corridor share its width. Cached until the set of links changes. */
  let routes = {}, routeKey = null;
  function layout(links) {
    const key = links.map(l => l.id + l.a + l.b + l.speed).join(); if (key === routeKey) return; routeKey = key; routes = {};
    const lanes = {}, L = [{id:'cwce', a:'cw', b:'ce', w:5, rank:1e6}];
    for (const l of links) { if (sameSide(l.a, l.b)) { routes[l.id] = curve(at(l.a), at(l.b), l.id); continue; }
      const w = walk(l.a, l.b); if (!w) { routes[l.id] = curve(at(l.a), at(l.b), l.id); continue; }
      L.push({id:l.id, a:l.a, b:l.b, w:W[l.speed] || 2, rank:w.len}); }
    L.sort((a, b) => b.rank - a.rank);
    const dir = (u, v) => { const A = N[u], B = N[v], f = A[0] < B[0] || A[0] === B[0] && A[1] < B[1] ? 1 : -1, l = nd(A, B); return [-(B[1] - A[1]) / l * f, (B[0] - A[0]) / l * f]; };
    const ek = (u, v) => u < v ? u + v : v + u;
    for (const l of L) { l.n = walk(l.a, l.b).n; for (let i = 1; i < l.n.length; i++) (lanes[ek(l.n[i-1], l.n[i])] = lanes[ek(l.n[i-1], l.n[i])] || []).push(l); }
    const off = {};
    for (const k in lanes) { const tot = lanes[k].reduce((s, l) => s + l.w + RIM + .7, 0); let y = tot / 2; for (const l of lanes[k]) { const w = l.w + RIM + .7; off[k + l.id] = y - w / 2; y -= w; } }
    for (const l of L) { const pts = D.SPOTS[l.a] ? [at(l.a)] : [];
      l.n.forEach((n, i) => { const p = N[n], cur = [], core = n === 'cw' || n === 'ce';
        for (const [u, v] of [[l.n[i-1], n], [n, l.n[i+1]]]) if (u && v) cur.push([dir(u, v), off[ek(u, v) + l.id]]);
        if (!cur.length) return pts.push(p);
        if (core || cur.length === 1) { const f = core ? .45 : 1, [m, o] = cur[0]; return pts.push([p[0] + m[0] * o * f, p[1] + m[1] * o * f]); }
        const [[m1, o1], [m2, o2]] = cur, det = m1[0] * m2[1] - m1[1] * m2[0];
        let q = Math.abs(det) > .25 ? [(o1 * m2[1] - o2 * m1[1]) / det, (m1[0] * o2 - m2[0] * o1) / det] : [(m1[0] * o1 + m2[0] * o2) / 2, (m1[1] * o1 + m2[1] * o2) / 2];
        const lim = 1.6 * Math.max(Math.abs(o1), Math.abs(o2), 1), ql = hyp(q[0], q[1]); if (ql > lim) q = [q[0] * lim / ql, q[1] * lim / ql];
        pts.push([p[0] + q[0], p[1] + q[1]]); });
      if (D.SPOTS[l.b]) pts.push(at(l.b));
      routes[l.id] = rounded(pts); }
    routes.cwhh = curve(at('cw'), at('hh'), 'cwhh', .16); routes.ceber = curve(at('ce'), at('ber'), 'ceber', -.16);
    for (const u in D.UPS) routes['up' + u] = curve([at(D.UPS[u].pop)[0], at(D.UPS[u].pop)[1] + 6], UPAT[u], u, u === 'wil' ? -.1 : u === 'lol' ? 0 : .1);
  }

  /* ---------- scenery: small glyphs in metres, y down, origin at the foot ---------- */
  const put = (x, y, s, g, r) => `<g transform="translate(${X(x)} ${Y(y)}) scale(${K * s})${r ? ` rotate(${r})` : ''}">${g}</g>`;
  const COL = ['#FF4F9A', '#FFD23F', '#2F8CFF', '#22C47A', '#FF8A3D', '#7B61FF'];
  const G = {
    tree:`<ellipse class="shd" cx="1" cy="0" rx="4.6" ry="1.6"/><rect class="ln" x="-.8" y="-4" width="1.6" height="4.4" style="fill:var(--m-wood)"/><circle class="ln" cy="-7.4" r="4.6" style="fill:var(--m-leaf)"/><circle cx="-1.4" cy="-8.8" r="1.4" style="fill:var(--m-leaf2)"/>`,
    lamp:'<path class="ln nf" d="M0 0V-10q0-1.6 2-1.6"/><circle class="ln" cx="3" cy="-11" r="1.7" style="fill:var(--sun)"/><circle class="glow" cx="3" cy="-11" r="5"/>',
    man:(c, arm) => `<ellipse class="shd" cx=".4" rx="1.7" ry=".6"/><path class="ln" d="M-1.4 0v-2.4a1.4 1.4 0 0 1 2.8 0V0z" style="fill:${c}"/><circle class="ln" cy="-4.8" r="1.3" style="fill:#FFD9B8"/>${arm ? '<path class="ln nf" d="M1.3-2.6 2.8-4.4"/>' : ''}`,
    angel:'<ellipse class="shd" cx=".4" rx="1.7" ry=".6"/><path class="ln" d="M-1.2-2.4q-3-2-3 .6 1 1.4 3 .6M1.2-2.4q3-2 3 .6-1 1.4-3 .6" style="fill:#fff"/><path class="ln" d="M-1.4 0v-2.4a1.4 1.4 0 0 1 2.8 0V0z" style="fill:#fff"/><circle class="ln" cy="-4.8" r="1.3" style="fill:#FFD9B8"/><ellipse cy="-7" rx="1.5" ry=".5" style="fill:none;stroke:var(--sun);stroke-width:.5"/>',
    truck:c => `<ellipse class="shd" cx="1" cy=".6" rx="9" ry="1.6"/><rect class="ln" x="-8" y="-7.6" width="11.6" height="7" rx="1.2" style="fill:${c}"/><path class="ln" d="M3.6-5.6h2.8l2 2.4v2.6H3.6z" style="fill:#fff"/><path class="ln" d="M-6.6-5.8h7v2.6h-7z" style="fill:#5B4B8A"/><path class="ln" d="M-7.2-7.6h8.4l.8 2.2h-10z" style="fill:#fff"/><path d="M-5.4-7.6h2l-.2 2.2h-2.2zM-1.4-7.6h1.8l.6 2.2h-2.2z" style="fill:${c}"/><circle class="ln" cx="-4.6" cy="-.2" r="1.6" style="fill:#8893B0"/><circle class="ln" cx="4.8" cy="-.2" r="1.6" style="fill:#8893B0"/>`,
    lorry:'<ellipse class="shd" cx="1" cy=".8" rx="21" ry="2"/><rect class="ln" x="-20" y="-12" width="29" height="10.6" rx="1" style="fill:#fff"/><path d="M-19.4-5.2H8.4v2H-19.4z" style="fill:var(--me)"/><text x="-5.6" y="-6.6" class="tiny" font-size="4">LOAN POOL</text><path class="ln" d="M10-9.6h5.4q1.6 0 2.2 1.6l1.4 3.6v3H10z" style="fill:var(--t2)"/><path class="ln" d="M12.6-8.2h2.8l1.4 3.4h-4.2z" style="fill:#CFEFFF"/>' + [-15, -11, 3, 13.6].map(x => `<circle class="ln" cx="${x}" cy="-1" r="2" style="fill:#8893B0"/>`).join(''),
    rocket:'<ellipse class="shd" cx="1" cy=".4" rx="6" ry="1.8"/><path class="ln" d="M-3-3.6-6 0h3.4zM3-3.6 6 0H2.6z" style="fill:var(--me)"/><path class="ln" d="M0-19.6c4.6 4 4.4 12 2.8 17H-2.8c-1.6-5-1.8-13 2.8-17z" style="fill:#fff"/><path class="ln" d="M0-19.6c1.9 1.7 3 4 3.4 6.4h-6.8c.4-2.4 1.5-4.7 3.4-6.4z" style="fill:var(--me)"/><circle class="ln" cy="-9.6" r="1.8" style="fill:#7FD8FF"/><path class="ln" d="M-1.4-2.6h2.8L0 1.4z" style="fill:var(--sun)"/>',
    tower:'<ellipse class="shd" cx="2" cy=".6" rx="9" ry="2.4"/><path class="ln" d="M-3.4 0-1.6-40h3.2L3.4 0z" style="fill:var(--m-conc)"/><path class="ln" d="M-10-46h20l-2.4 5.6H-7.6z" style="fill:var(--m-conc)"/><path class="ln" d="M-8-50.4H8L10-46h-20z" style="fill:#7FD8FF"/><path class="ln" d="M-5.4-34.6H5.4l-1.4 3.4h-8z" style="fill:var(--m-conc)"/><path class="ln" d="M-1.3-50.4-.6-67H.6l.7 16.6z" style="fill:#fff"/><path d="M-.95-59h1.9l.2 4h-2.3z" style="fill:var(--bad)"/><circle class="ln" cy="-68" r="1.1" style="fill:var(--bad)"/>',
    stage:(w, c) => `<path class="ln" d="M${-w/2} -4h${w}l-2.4 8.4h${4.8 - w}z" style="fill:${c}"/><path d="M${-w/2 + 2} -2.4h${w - 4}" style="stroke:#fff;stroke-width:1;stroke-dasharray:.1 3;stroke-linecap:round"/><path class="beam" d="M${-w/4} -1l-5 13h10zM${w/4} -1l-5 13h10z"/>`,
    pot:'<path class="ln" d="M-4-4.6h8V-1q0 1.6-1.6 1.6h-4.8Q-4 .6-4-1z" style="fill:#AEB9D2"/><path class="ln nf" d="M-5.4-3.4h1.4M4-3.4h1.4M-4.6-4.8h9.2M-2-7q-1-1.2 0-2.4t0-2.4M2-7q-1-1.2 0-2.4t0-2.4"/>',
    tea:'<path class="ln" d="M4-3.6q3-.6 3.4-3l1 .6Q8-1.4 3.4-1.2M-4-5q-3.4 0-3 2.4T-3-1" style="fill:#FF8AC2"/><path class="ln" d="M-4.4-3.4q0-3.8 4.4-3.8t4.4 3.8T0 .6t-4.4-4z" style="fill:#FF8AC2"/><circle class="ln" cy="-7.8" r=".9" style="fill:var(--sun)"/>',
    cloud:'<path class="ln" d="M-6 0a3 3 0 0 1-.4-6 4.6 4.6 0 0 1 8.6-1.6A3.9 3.9 0 0 1 6 0z" style="fill:#fff"/>',
    ball:'<path class="ln nf" d="M0-9v3"/><circle class="ln" cy="-3" r="3.2" style="fill:#C9D6F5"/><path d="M-3-3h6M0-6.2v6.4M-2.4-5h4.8M-2.4-1h4.8" style="stroke:var(--edge);stroke-width:.3;opacity:.6"/>',
    pit:'<rect class="ln" x="-7" y="-4" width="14" height="8" rx="2.4" style="fill:#7FD8FF"/>' + [[-4.6,-1],[-2,1.6],[.6,-1.6],[3,1],[5,-1.4],[-5,2],[1,2]].map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="1.25" style="fill:${COL[i % 6]}"/>`).join(''),
    bar:'<path class="ln" d="M-8-2.4H8V1.6H-8z" style="fill:var(--m-wood)"/>' + [-5, -2, 1, 4].map((x, i) => `<path class="ln thin" d="M${x}-2.6v-2.2l.5-.6v-1.4h.9v1.4l.5.6v2.2z" style="fill:${i % 2 ? '#F2B441' : '#6B4A2B'}"/>`).join(''),
    queue:'<path class="ln nf thin" d="M-7 0q3.5 2 7 0t7 0" style="stroke:var(--me)"/><circle class="ln thin" cx="-7" r=".9" style="fill:var(--sun)"/><circle class="ln thin" r=".9" style="fill:var(--sun)"/><circle class="ln thin" cx="7" r=".9" style="fill:var(--sun)"/>',
    gear:'<rect class="ln" x="-4" y="-7" width="8" height="7.4" rx="1" style="fill:#FF8A3D"/><rect class="ln thin" x="-2.6" y="-5.6" width="5.2" height="4" style="fill:#fff"/><path class="ln thin" d="M-1.2-1.8v-1.4h2.4v1.4z" style="fill:var(--me)"/>',
    train:['#FF4D5E', '#FF4D5E', '#FF4D5E'].map((c, i) => `<g transform="translate(${i * 15 - 15} 0)"><rect class="ln" x="-7" y="-6.6" width="14" height="6" rx="${i % 2 ? 1 : 2}" style="fill:${c}"/><path class="ln thin" d="M-5-5.2h4v2h-4zM1-5.2h4v2H1z" style="fill:#CFEFFF"/><circle class="ln thin" cx="-4" cy="-.4" r="1.1" style="fill:#fff"/><circle class="ln thin" cx="4" cy="-.4" r="1.1" style="fill:#fff"/></g>`).join(''),
    lock:'<path class="ln nf fat" d="M-2.7-5.4v-2.4a2.7 2.7 0 0 1 5.4 0v2.4"/><rect class="ln" x="-4.4" y="-5.8" width="8.8" height="7" rx="1.6" style="fill:var(--sun)"/><circle cy="-2.8" r="1.1" style="fill:var(--edge)"/><path d="M-.5-2.6h1L.8-.4H-.8z" style="fill:var(--edge)"/>',
  };
  const hallSpots = h => Object.values(D.SPOTS).filter(s => s.hall === h).map(s => s.at);
  /* Rows of tables along the hall's longest wall, clear of the walls, the spots and the label. */
  function tables(id, o = {}) {
    const poly = D.HALLS[id].poly, sx = o.sx || 10.5, sy = o.sy || 8, tw = o.w || 7, th = o.h || 2.4; let a = 0, best = 0;
    poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length], l = nd(p, q); if (l > best) { best = l; a = Math.atan2(q[1] - p[1], q[0] - p[0]); } });
    const c = Math.cos(a), s = Math.sin(a), m = poly.reduce((t, p) => [t[0] + p[0] / poly.length, t[1] + p[1] / poly.length], [0, 0]), lab = LAB[id], keep = [...hallSpots(id), ...(o.keep || [])]; let d = '', e = '', f = '';
    for (let i = -14; i <= 14; i++) for (let j = -14; j <= 14; j++) { const u = i * sx, v = j * sy + sy / 2, p = [m[0] + u * c - v * s, m[1] + u * s + v * c];
      if (!inside(p, poly) || edgeDist(p, poly) < 5.4 || keep.some(k => nd(k, p) < (k[2] || 11))) continue;
      if (lab && !lab[6] && Math.abs(p[0] - lab[1]) < lab[3] * .8 + 5 && Math.abs(p[1] - lab[2] + 2) < lab[3] * .72) continue;
      if (o.only && !o.only(p)) continue;
      if (o.round) { d += `M${P([p[0] - 2, p[1]])}a8 8 0 1 0 16 0a8 8 0 1 0-16 0z`; for (const t of [.4, 2.5, 4.6]) f += `M${P([p[0] + Math.cos(t) * 3.5, p[1] + Math.sin(t) * 3.5])}h.1`; continue; }
      const at2 = (x, y) => P([p[0] + x * c - y * s, p[1] + x * s + y * c]), w = tw / 2, h = th / 2;
      d += `M${at2(-w, -h)}L${at2(w, -h)}L${at2(w, h)}L${at2(-w, h)}Z`;
      const r = hash(id + i + '.' + j); if (r % 3) e += `M${at2(-w * .5, 0)}L${at2(-w * .12, 0)}`; if (r % 5 > 1) e += `M${at2(w * .25, 0)}L${at2(w * .6, 0)}`;
      for (const x of [-w * .55, w * .45]) if (hash(r + ' ' + x) % 4) f += `M${at2(x, h + 1.1)}h.1`; }
    return `<path class="seat" d="${f}"/><path class="tbl" d="${d}"/><path class="lap" d="${e}"/>`;
  }
  const seats = (id, rows, clear = 9) => { let d = ''; const keep = hallSpots(id), lab = LAB[id];
    for (const [a, b] of rows) { const n = Math.round(nd(a, b) / 2.7); for (let i = 0; i <= n; i++) { const p = [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n];
      if (keep.some(k => nd(k, p) < clear) || !lab[6] && Math.abs(p[0] - lab[1]) < lab[3] * .95 && Math.abs(p[1] - lab[2] + 2) < lab[3] * .72) continue; d += `M${P(p)}h.1`; } }
    return `<path class="chair" d="${d}"/>`; };
  const span = (n, f) => Array.from({length:n}, (_, i) => f(i));
  const man = (x, y, i, arm) => put(x, y, 1, G.man(COL[i % 6], arm));
  const DECOR = {
    A4:() => { const u = [.777, .63], v = [.63, -.777], o = [129, 396];  // u along the stage, v away from it
      const at2 = (a, b) => [o[0] + u[0] * a + v[0] * b, o[1] + u[1] * a + v[1] * b];
      return seats('A4', [...span(8, i => [at2(-27, 21 + i * 5), at2(-3, 21 + i * 5)]), ...span(8, i => [at2(3, 21 + i * 5), at2(27, 21 + i * 5)]), ...span(6, i => [at2(-27, 66 + i * 5), at2(-3, 66 + i * 5)]), ...span(6, i => [at2(3, 66 + i * 5), at2(27, 66 + i * 5)])]) + put(o[0] - 3, o[1] + 2, 1, G.stage(48, 'var(--me)'), -39); },
    AX:() => put(275, 292, .8, G.queue, -51) + man(188, 272, 1) + man(196, 284, 3) + put(247, 336, .8, G.angel) + man(290, 268, 4),
    A1:() => tables('A1', {keep:[[238, 262, 12], [229, 272, 9]]}) + put(238, 257, .85, G.rocket) + put(227, 271, .7, G.bar, 51) + man(246, 258, 5, 1) + man(288, 250, 0) + man(262, 236, 2) + put(309, 194, .9, G.angel),
    TT:() => { const [a, b, c, d] = D.HALLS.TT.poly, l = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]; let s = '';
      for (let i = 0; i < 12; i += 2) s += polyD([l(a, d, i / 12), l(b, c, i / 12), l(b, c, (i + 1) / 12), l(a, d, (i + 1) / 12)]);
      return `<path class="stripe" d="${s}"/>` + tables('TT', {round:1, sx:10, sy:9, keep:[[237, 182, 14], [229, 192, 8], [245, 172, 8], [206, 208, 14]]}); },
    A2:() => tables('A2', {round:1, sx:11, sy:10}) + put(192, 190, .8, G.bar, 51) + put(214, 146, .9, G.ball) + man(207, 146, 0, 1) + man(219, 151, 3, 1),
    B1:() => tables('B1', {only:p => p[0] < 398 && p[1] > 306, round:1, keep:[[351, 318, 14]]}) + put(349, 316, .95, G.pit) + put(376, 297, .85, G.bar) + man(343, 296, 4) + man(377, 289, 2),
    B2:() => tables('B2', {keep:[[492, 312, 8], [486, 288, 7]]}) + put(494, 310, .8, G.gear) + put(486, 287, .7, G.bar) + man(453, 303, 1) + man(484, 296, 5),
    B3:() => tables('B3', {sx:11, only:p => p[1] < 300}) + put(531, 320, .8, G.pot) + put(562, 320, .8, G.pot) + put(534, 288, .8, G.angel),
    B4:() => tables('B4', {keep:[[608, 284, 9]]}) + put(608, 284, .8, G.bar) + man(622, 300, 0) + man(596, 296, 3),
    B7:() => `<path class="wall" d="M${P([440, 198])}L${P([500, 198])}"/>` + seats('B7', [...span(9, i => [[459 + i * 5, 205], [459 + i * 5, 234]]), ...span(9, i => [[459 + i * 5, 164], [459 + i * 5, 192]])], 9.5) + put(509, 219, .9, G.stage(28, 'var(--t2)'), 90) + put(509, 178, .9, G.stage(28, 'var(--cdn)'), 90) + put(414, 233, .8, G.tree) + put(442, 226, .8, G.bar),
    FE:() => put(708, 303, .85, G.queue) + put(708, 298, .85, G.queue) + man(679, 317, 2) + man(702, 311, 0) + man(690, 319, 4) + man(722, 292, 3),
    A4U:() => seats('A4U', span(4, i => [[174 + i * 3.6, 318 - i * 4.6], [190 + i * 3.6, 330 - i * 4.6]]), 8) + tables('A4U', {only:p => p[0] > 205, round:1}) + man(200, 337, 2),
    C1:() => tables('C1', {round:1, only:p => p[0] > 290}) + put(257, 325, .8, G.queue, 51) + man(282, 279, 0) + man(263, 299, 3) + put(239, 344, .8, G.angel),
    B1U:() => put(350, 318, .9, G.cloud) + put(396, 296, .9, G.cloud) + put(378, 292, .7, G.cloud) + put(362, 311, .85, G.angel) + put(394, 318, .85, G.angel) + put(343, 302, .85, G.angel) + put(398, 309, .75, G.angel),
    B2U:() => tables('B2U', {round:1}) + man(450, 306, 1),
    B3U:() => tables('B3U', {round:1, keep:[[559, 299, 9]]}) + put(560, 297, .9, G.tea) + man(530, 316, 5),
    B4U:() => seats('B4U', span(7, i => [[604 + i * 5, 280], [604 + i * 5, 304]])) + put(596, 291, .8, G.stage(26, 'var(--ok)'), -90) + tables('B4U', {only:p => p[1] > 310}),
    FEU:() => tables('FEU', {round:1}) + man(676, 306, 4),
  };
  function hallMarkup(id) { const h = D.HALLS[id], d = polyD(h.poly);
    return `<path class="h-shadow" d="${d}" transform="translate(9 9)"/><path class="h-floor f-${id[0]}" d="${d}"/><g class="h-decor">${DECOR[id] ? DECOR[id]() : ''}</g><path class="h-hatch" d="${d}"/><path class="h-line" d="${d}"/><path class="h-sel" d="${d}"/>`; }
  function labelMarkup(id) { const h = D.HALLS[id], [t, x, y, s, , r] = LAB[id], sub = LAB[id][4] === '' ? '' : h.sub, z = s * K;
    return `<g transform="translate(${X(x)} ${Y(y)})${r ? ` rotate(${r})` : ''}"><g class="h-lock" transform="translate(0 ${-z * .5}) scale(${K * (r ? .75 : 1.15)})">${G.lock}</g><g class="h-name">
<text class="h-t" y="${r ? z * .34 : z * .3}" font-size="${z}">${esc(t)}</text>${sub ? `<text class="h-s" y="${z * .3 + 25}" font-size="22">${esc(sub)}</text>` : ''}<text class="h-o" y="${(r ? z * .34 : z * .3) + 25}" font-size="21">opens ${20 + h.opens} Dec</text></g></g>`; }
  function sceneryMarkup() {
    const g = []; const x0 = -200, x1 = 1100, y0 = -90, y1 = 690; let a = '', b = '';
    for (let x = x0; x <= x1; x += 20) (x % 40 ? a += `M${P([x, y0])}V${Y(y1)}` : b += `M${P([x, y0])}V${Y(y1)}`);
    for (let y = y0 - 2; y <= y1; y += 20) ((y - 8) % 40 ? a += `M${P([x0, y])}H${X(x1)}` : b += `M${P([x0, y])}H${X(x1)}`);
    g.push(`<path class="grid" d="${a}"/><path class="grid g2" d="${b}"/>`);
    /* the same grid squares as on the real map: columns 11 to 45, rows C to Q, 20 metres each */
    for (let i = 0; i < 18; i++) for (const y of [131, 461]) g.push(`<text class="g-t" x="${X(110 + i * 40)}" y="${Y(y) + 10}">${11 + i * 2}</text>`);
    for (let i = 0; i < 8; i++) for (const x of [87, 804]) g.push(`<text class="g-t" x="${X(x)}" y="${Y(158 + i * 40) + 10}">${String.fromCharCode(81 - i * 2)}</text>`);
    for (const [n, p] of D.YARDS) g.push(`<path class="yard" d="${polyD(p)}"/>`);
    g.push(`<path class="road" d="M${P([60, 372])}Q${P([84, 330])} ${P([104, 262])}T${P([160, 122])}"/><path class="road-l" d="M${P([60, 372])}Q${P([84, 330])} ${P([104, 262])}T${P([160, 122])}"/>`);
    const rx = 400, rw = 246, ry = 418, rh = 36, oval = `<rect x="${X(rx)}" y="${Y(ry)}" width="${rw * K}" height="${rh * K}" rx="${rh * K / 2}"/>`;   // Model Citizens get a model railway
    g.push(`<g class="rail-bed">${oval}</g><g class="rail-tie">${oval}</g><g class="rail">${oval}</g>`);
    g.push(`<text class="motto" x="${X(523)}" y="${Y(396)}">Model Citizens</text>` + put(480, 417, 1, G.train) + put(622, 388, .8, G.tree) + put(425, 394, .7, G.tree));
    for (const [x, y, s] of [[118, 330, 1], [108, 350, .8], [130, 300, 1.1], [150, 268, .9], [92, 410, 1], [112, 437, .9], [170, 425, 1], [318, 164, 1], [334, 152, .8], [346, 184, .9], [350, 236, 1], [398, 186, .9], [420, 160, .8], [540, 182, 1], [560, 200, .8], [548, 214, .9], [600, 210, .9], [640, 226, 1], [672, 236, .85], [690, 214, 1], [752, 270, .9], [768, 250, 1], [745, 226, .8], [776, 345, .9], [764, 360, .7], [380, 384, .9], [664, 424, 1], [680, 402, .8], [368, 428, .8]]) g.push(put(x, y, s, G.tree));
    for (const [x, y] of [[386, 370], [600, 370], [738, 286], [140, 232]]) g.push(put(x, y, 1, G.lamp));
    g.push(put(374, 172, 1, G.tower), put(436, 264, 1, G.truck('#FF8A3D')), put(433, 250, 1.05, G.truck('#22C47A')), put(664, 374, 1, G.lorry));
    { const [x, y, w, h] = WALL, r = (a, b, c, d, f, q = 1.4) => `<rect class="ln" x="${X(a)}" y="${Y(b)}" width="${c * K}" height="${d * K}" rx="${q * K}" style="fill:${f}"/>`;      // the frame; the picture itself is #wall
      g.push(`<ellipse class="shd" cx="${X(x + w / 2)}" cy="${Y(y - h - 6.4)}" rx="${w * K * .46}" ry="${1.6 * K}"/>` + r(x + 8, y - h, 2.4, 6.6, '#AEB9D2', .4) + r(x + w - 10.4, y - h, 2.4, 6.6, '#AEB9D2', .4) + r(x - 1.6, y + 1.6, w + 3.2, h + 3.2, '#1E2640', 2) + r(x + w / 2 - 15, y + 7.4, 30, 7, 'var(--sun)', 1.6) + `<text x="${X(x + w / 2)}" y="${Y(y + 2.2)}" text-anchor="middle" font-size="${4.6 * K}" class="tiny">PIXELPINGS</text>` + man(x - 5, y - h - 5, 1, 1) + man(x + w + 4, y - h - 5.6, 4)); }
    [[447, 263, 0], [450, 249, 2], [444, 252, 5], [566, 232, 0], [744, 306, 1], [750, 298, 0], [757, 312, 4], [742, 318, 3], [338, 222, 4], [160, 280, 2], [392, 250, 5]].forEach(p => g.push(man(p[0], p[1], p[2], p[0] % 2)));
    return g.join('');
  }

  /* ---------- the big screen next to A4: the real Pixelpings canvas, as it looks right now ----------
     The picture has 5 MB, so it comes once at the start and then every ten minutes, never in a hidden tab, and only on tap in the dashboard for
     people who save data. Whoever zooms in on the screen gets the real embed on top, live: it streams about 20 MB a minute, so it goes away again
     as soon as nobody looks. Without any of it (offline, or after the congress) the screen shows a small painting of our own. */
  const WALL = [198, 414, 54, 30.375], PXURL = 'https://pixelpings.ffmuc.net/api/canvas.png', PXLIVE = 'https://pixelpings.ffmuc.net/full?bg=transparent';
  let wall = null, wallAt = 0, wallLive = false, own = 0, wallOk = false, lookT = 0;
  function wallLook() { lookT = 0; if (!wall || !wallOk) return; const r = wall.getBoundingClientRect(), f = wall.querySelector('iframe'), u = ui();
    const near = r.width >= 200 && !document.hidden && !(u && u.modal) && Math.min(r.right, size.w) - Math.max(r.left, 0) > r.width / 2 && Math.min(r.bottom, size.h) - Math.max(r.top, 0) > r.height / 2;
    if (near && !f) { const n = document.createElement('iframe'); n.title = 'Pixelpings, live'; n.tabIndex = -1; n.referrerPolicy = 'no-referrer'; n.setAttribute('sandbox', 'allow-scripts allow-same-origin'); n.src = PXLIVE; n.onload = () => setTimeout(() => n.classList.add('on'), 2500); wall.append(n); }
    else if (!near && f) f.remove(); }
  const look = () => { if (!lookT) lookT = setTimeout(wallLook, 600); };
  function wallLoad() { if (!wall) return; wallAt = Date.now(); const i = new Image(); i.referrerPolicy = 'no-referrer'; i.onerror = () => { if (!wallLive) paintOwn(); };
    i.onload = () => { const c = wall.querySelector('canvas'), x = c.getContext('2d'); clearInterval(own); own = 0; wallLive = true; x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high'; x.drawImage(i, 0, 0, c.width, c.height); i.src = ''; i.onload = i.onerror = null; }; i.src = PXURL + '?t=' + Math.floor(wallAt / 1000); }
  function paintOwn() { if (own || !wall) return; const W1 = 96, H1 = 54, s = document.createElement('canvas'), c = wall.querySelector('canvas'), x = c.getContext('2d'); s.width = W1; s.height = H1; const p = s.getContext('2d'), box = (a, b, w, h, f) => { p.fillStyle = f; p.fillRect(a, b, w, h); };
    box(0, 0, W1, H1, '#0B1026'); ['#E5342B', '#FF8A3D', '#FFD23F', '#22C47A', '#2F8CFF', '#7B61FF'].forEach((f, i) => box(0, 40 + i * 2, 46, 2, f)); ['#5BCEFA', '#F5A9B8', '#FFFFFF', '#F5A9B8', '#5BCEFA'].forEach((f, i) => box(50, 41 + i * 2, 46, 2, f));
    p.save(); p.translate(8, 8); p.scale(2, 2); p.fillStyle = '#FFE800'; p.fillRect(-2, -2, 32, 11); p.fillStyle = '#000'; p.fill(new Path2D(CROWD.BLOCK), 'evenodd'); p.restore();
    box(74, 8, 12, 10, '#FFB13D'); box(74, 5, 3, 3, '#FFB13D'); box(83, 5, 3, 3, '#FFB13D'); box(77, 11, 2, 2, '#1E2640'); box(81, 11, 2, 2, '#1E2640'); box(79, 14, 2, 1, '#FF4F9A'); [[10, 32], [22, 34], [34, 31], [58, 33], [70, 30], [88, 34], [66, 24], [90, 25]].forEach(([a, b], i) => box(a, b, 2, 2, COL[i % 6]));
    const d = p.getImageData(0, 0, W1, H1).data, k = c.width / W1, l = Array.from({length:W1 * H1}, (_, i) => [Math.random(), i]).sort((a, b) => a[0] - b[0]).map(q => q[1]), dot = i => { x.fillStyle = `rgb(${d[i * 4]},${d[i * 4 + 1]},${d[i * 4 + 2]})`; x.fillRect((i % W1) * k, Math.floor(i / W1) * k, k + .5, k + .5); };
    x.fillStyle = '#0B1026'; x.fillRect(0, 0, c.width, c.height); let n = 0; const go = m => { for (let i = 0; i < m && n < l.length; i++) dot(l[n++]); if (n >= l.length) { clearInterval(own); own = -1; } };
    if (calm()) return go(l.length); own = setInterval(() => { if (!document.hidden) go(24); }, 150); }
  function wallInit() { wall = document.getElementById('wall'); if (!wall || wall.dataset.on) return; wall.dataset.on = 1; wall.style.width = WALL[2] * K + 'px'; wall.style.height = WALL[3] * K + 'px';
    /* it is a real link, but a finger that starts on it may still drag the map */
    wall.addEventListener('pointerdown', e => svg.dispatchEvent(new PointerEvent('pointerdown', e))); wall.addEventListener('wheel', e => { e.preventDefault(); svg.dispatchEvent(new WheelEvent('wheel', e)); }, {passive:false}); wall.addEventListener('dragstart', e => e.preventDefault());
    let from = [0, 0]; wall.addEventListener('pointerdown', e => { from = [e.clientX, e.clientY]; }); wall.addEventListener('click', e => { if (e.detail && nd(from, [e.clientX, e.clientY]) > 9) e.preventDefault(); });
    const net = navigator.connection || {}, robot = navigator.webdriver; paintOwn(); if (net.saveData || robot) return; wallOk = true; setTimeout(wallLoad, 1500); setInterval(look, 2000); document.addEventListener('visibilitychange', look); setInterval(() => { if (!document.hidden && Date.now() - wallAt > 6e5) wallLoad(); }, 3e4); }

  /* ---------- markers ---------- */
  const VC = {junipurr:'#3CC9A7', arrrhipster:'#4C8DFF', disco:'#FF86BE', hippie:'#FFA24A', cumuloose:'#9BE2F2', mikrowtik:'#C6D0E4', netgrrr:'#B59BFF'};
  const HAT = {junipurr:'<path class="ol" d="M-17-13-15-25-5-14zM17-13 15-25 5-14z" style="fill:inherit"/>', arrrhipster:'', disco:'<path d="M15-26l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5z" class="ol th" style="fill:var(--sun)"/>',
    hippie:'<g class="ol th"><circle cx="-14" cy="-17" r="3.4" style="fill:#fff"/><circle cx="-10" cy="-20" r="3.4" style="fill:#fff"/><circle cx="-9" cy="-15" r="3.4" style="fill:#fff"/><circle cx="-11.4" cy="-17.4" r="2.2" style="fill:var(--sun)"/></g>', mikrowtik:'<path class="ol" d="M0-14v-7" style="fill:none"/><circle class="ol th" cy="-23" r="3" style="fill:var(--bad)"/>', netgrrr:''};
  const EYES = {arrrhipster:'<path class="ol nf" d="M-19-9 17-3"/><path d="M-11-6.6h9v3q0 4.4-4.5 4.4T-11-3.6z" style="fill:var(--edge)"/><circle cx="7" cy="-3" r="2.5"/><path class="ol nf th" d="M-1.6 3.4q2 2 5 .4"/>',
    netgrrr:'<circle cx="-6.5" cy="-3" r="2.4"/><circle cx="6.5" cy="-3" r="2.4"/><path class="ol nf th" d="M-10.6-7.6l6 1.8M10.6-7.6l-6 1.8M-4 4l2-2 2 2 2-2 2 2"/>',
    dead:'<path class="ol nf" d="M-9-5.4l4.6 4.6M-4.4-5.4-9-.8M9-5.4 4.4-.8M4.4-5.4 9-.8M-3 4.6q3-3 6 0"/>', nap:'<path class="ol nf th" d="M-9.4-3q2.6 2.4 5.2 0M4.2-3q2.6 2.4 5.2 0M-1.8 3.6h3.6"/>'};
  const FACE = '<circle cx="-6.5" cy="-3" r="2.5"/><circle cx="6.5" cy="-3" r="2.5"/><path class="ol nf th" d="M-3.4 2q3.4 3.6 6.8 0"/>';
  function wrap(n) { n = String(n); if (n.length < 17) return [n]; const c = n.indexOf(': '); if (c > 0) return [n.slice(0, c), n.slice(c + 2)]; const m = n.length / 2; let k = -1;
    for (let i = 0; i < n.length; i++) if (n[i] === ' ' && (k < 0 || Math.abs(i - m) < Math.abs(k - m))) k = i; return k < 0 ? [n] : [n.slice(0, k), n.slice(k + 1)]; }
  const name = (n, y, c = 'n-t') => `<text class="${c}">${wrap(n).map((l, i) => `<tspan x="0" y="${y + i * 14}">${esc(l)}</tspan>`).join('')}</text>`;
  const bubble = (x, y, t) => `<g class="bub" transform="translate(${x} ${y})"><path class="ol" d="M-10-9H10q4 0 4 4V3q0 4-4 4H-1l-6 6V7h-3q-4 0-4-4V-5q0-4 4-4z" style="fill:#fff"/><text y="3.6">${t}</text></g>`;
  const working = '<g class="work"><ellipse cx="0" cy="-10.5" rx="6" ry="2" class="halo"/><circle class="ol th" cy="-4" r="4.4" style="fill:#FFD9B8"/><path class="ol th" d="M-6 7q0-6.6 6-6.6T6 7z" style="fill:#fff"/></g>';
  /* the angel who works there, with their own face */
  const worker = id => { if (typeof ART === 'undefined' || id === 1) return working; try { const f = CORE2[id] ? ART.char(id, 30) : ART.face(id, 30, 'ok'); return f ? `<g class="work"><circle cy="-6" r="16.500" style="fill:#fff" class="ol th"/><g transform="translate(-15 -21)">${f}</g></g>` : working; } catch (e) { return working; } };
  function spotMarkup(id, X2) {
    const s = D.SPOTS[id], w = S.sw[id]; let h = '<g class="hot">';
    if (!w) h += X2.open ? '<circle class="slot" r="15"/><path class="plus" d="M-6 0H6M0-6V6"/>' : '<circle class="slot" r="10"/>';
    else { const v = (D.MODELS[w.model] || {}).v, who = CROWD.of(id);
      h += `<g class="sw">${CROWD.body(who, CROWD.COL[v] || '#C6D0E4', w.dead ? 'dead' : w.on === false ? 'nap' : 'ok', {cyber:S.cy.on[id]})}</g><circle class="ol dot" cx="25" cy="-11" r="6"/>`;
      if (w.ap) h += `<g class="ap" transform="translate(-20 17)"><rect class="ol th" x="-11" y="-9" width="${w.ap > 9 ? 30 : 25}" height="15" rx="7.5" style="fill:#fff"/><path class="arc" d="M-7.4-2.4q3.4-3.4 6.8 0M-5.6-.2q1.6-1.6 3.2 0"/><circle cx="-4" cy="2" r="1.2"/><text x="${w.ap > 9 ? 9 : 6.6}" y="2.6">${+w.ap}</text></g>`;
      if (X2.cam != null) h += `<g class="cam ${X2.cam ? 'live' : 'off'}" transform="translate(-27 -15)"><path class="ol th" d="M8-3l8-5v13L8 0z" style="fill:#8FA0C4"/><rect class="ol th" x="-10" y="-8" width="19" height="14" rx="3.5" style="fill:#33405F"/><circle class="rec" cx="-3.5" cy="-1" r="3.2"/></g>`;
      if (X2.ant != null) h += `<g class="dect ${X2.ant ? 'live' : 'off'}" transform="translate(-25 -14)"><path d="M-6-7a8.6 8.6 0 0 0 0 11M6-7a8.6 8.6 0 0 1 0 11" class="w"/><path class="ol nf th" d="M0-1v9"/><circle class="ol th" cy="-2" r="4" style="fill:var(--sun)"/></g>`;
      if (w.hard) h += '<path class="ol th" d="M20 5l7 2.4v5q0 5.6-7 8.4-7-2.8-7-8.4v-5z" style="fill:var(--ok)"/><path d="M16.8 12.6l2.6 2.6 4-4.6" style="fill:none;stroke:#fff;stroke-width:2.2"/>'; }
    if (X2.job) h += `<g transform="translate(0 ${w ? -23 : -16})">${worker(X2.job)}</g>`;
    if (X2.tk) h += bubble(X2.job ? 18 : -6, w ? -29 : -26, X2.tk > 1 ? X2.tk : '!');
    return h + '</g>' + name(s.n, w ? 34 : 29);
  }
  function coreMarkup(id) { const c = D.CORES[id], on = !!S.cores[id];
    if (c.edge) return popMarkup(id, on);
    if (id === 'cw' && !on && S.fb === 1) return `<g transform="scale(1.35) translate(0 4)">${CROWD.fries()}</g>` + name('Fritten!Box', 44, 'n-t n-core');
    if (!on) return `<rect class="slot" x="-25" y="-19" width="50" height="38" rx="9"/><path class="plus" d="M-8 0H8M0-8V8"/>` + name(id === 'cw' && !S.fb ? 'Fritten!Box' : c.n, 35, 'n-t n-core');
    return `<g transform="scale(1.5) translate(0 -1)">${CROWD.body(CROWD.of(id), CROWD.COL.core, 'ok', {cyber:S.cy.on[id]})}</g>${id === 'cw' && S.fb === 1 ? `<g transform="translate(44 8) scale(.72)">${CROWD.fries()}</g>` : ''}` + name(c.n, 40, 'n-t n-core'); }
  function popMarkup(id, on) { const c = D.CORES[id];
    return `<ellipse class="shd" cx="8" cy="22" rx="76" ry="9"/><g class="${on ? '' : 'pop-off'}"><path class="ol" d="M-62 20V-30h124v50z" style="fill:var(--m-pop)"/><path class="ol" d="M-68-30h136v-9q0-4-4-4H-64q-4 0-4 4z" style="fill:${id === 'hh' ? 'var(--t2)' : 'var(--t1)'}"/>
<g class="ol th" style="fill:#33405F"><rect x="-54" y="-20" width="22" height="34" rx="3"/><rect x="32" y="-20" width="22" height="34" rx="3"/></g><path class="leds" d="M-49-13h13M-49-5h13M-49 3h13M37-13h13M37-5h13M37 3h13"/>
<g class="ol th" style="fill:#AEB9D2"><rect x="-48" y="-54" width="20" height="11" rx="2"/><rect x="24" y="-54" width="20" height="11" rx="2"/></g><path class="ol nf th" d="M-42-48.6h8M30-48.6h8"/>
<path class="ol th" d="M-11 20V3q0-3 3-3H8q3 0 3 3v17z" style="fill:var(--sun)"/>${on ? '' : '<g style="fill:var(--edge)"><circle cx="-9" cy="-14" r="3.6"/><circle cx="9" cy="-14" r="3.6"/></g><path class="ol nf th" d="M-4-8q4 3.6 8 0"/>'}</g>${on ? `<g transform="translate(0 -8) scale(1.05)">${CROWD.body(CROWD.of(id), CROWD.COL.core, 'ok', {cyber:S.cy.on[id]})}</g>` : ''}
<text class="n-t n-pop" y="${id === 'hh' ? 41 : 41}">${esc(c.n)}</text>${on ? '' : '<g transform="translate(62 -44)"><circle class="ol" r="13" style="fill:#fff"/><path class="plus" d="M-6 0H6M0-6V6"/></g>'}`; }
  function upMarkup(id) { const u = D.UPS[id], l = wrap(u.n), w = Math.max(...l.map(t => t.length)) * 8.6 + 40, h = l.length * 19 + 15, s = S.ups[id] || {};
    return `<rect class="shb" x="${-w/2 + 5}" y="${-h/2 + 5}" width="${w}" height="${h}" rx="17"/><rect class="ol up-b" x="${-w/2}" y="${-h/2}" width="${w}" height="${h}" rx="17"/><circle class="ol th dot" cx="${-w/2 + 14}" r="6"/><text class="up-t">${l.map((t, i) => `<tspan x="8" y="${(i - (l.length - 1) / 2) * 18 + 6}">${esc(t)}</tspan>`).join('')}</text>${s.up && s.w ? `<path class="up-w" d="${[0, 1, 2].slice(0, clamp(s.w | 0, 0, 3)).map(i => `M${w/2 - 16 - i * 9} ${h/2}v0`).join('')}"/>` : ''}`; }

  /* ---------- state of the picture ---------- */
  let svg, world, ov, L = {}, lvl = 0, view = {x:0, y:0, k:.5}, size = {w:800, h:600, l:0, t:0}, moved = false, linkFrom = null, valid = null, anim = 0, nodes = [], cache = {};
  const isSel = (t, id) => { const s = ui() && ui().sel; return !!s && s.type === t && s.id === id; };
  const qual = id => { const w = S.sw[id]; if (!w) return ''; if (w.dead) return 'bad'; if (!Q.online(id)) return 'off'; const q = Q.quality(id); return q < .5 ? 'bad' : q < .8 ? 'warn' : 'ok'; };
  const heat = l => { if (!Q.seesLoad()) return ''; const q = l && l.cap ? l.g / l.cap : 0; return q >= .85 ? ' hot' : q >= .6 ? ' mid' : ' low'; };
  const busy = l => l && l.g > 0;
  const cur = l => D.SPOTS[l.a].lvl === lvl || D.SPOTS[l.b] && D.SPOTS[l.b].lvl === lvl;
  function linkClass(l) { const ld = Q.load(l.id), dead = l.down, act = !dead && !l.backup && Q.online(l.a);
    return `lk w${l.speed}${dead ? ' down' : heat(ld)}${l.backup ? ' bk' : ''}${act && busy(ld) ? ' flow' : ''}${cur(l) ? '' : ' far'}${isSel('link', l.id) ? ' sel' : ''}`; }
  function pathClass(id) { const v = S.paths[id], ld = v === 1 || v === true ? Q.pathLoad(id) : null;
    return `lk bb${v === 'down' ? ' down' : v ? heat(ld) : ' ghost'}${busy(ld) ? ' flow' : ''}${isSel('path', id) ? ' sel' : ''}`; }
  function upClass(id) { const u = S.ups[id] || {}, ld = u.up && !u.down ? Q.upLoad(id) : null; return `lk ub${u.down ? ' down' : u.up ? heat(ld) : ' ghost'}${busy(ld) ? ' flow' : ''}`; }
  function spotClass(id) { const s = D.SPOTS[id], w = S.sw[id], v = valid && valid.has(id);
    return `nd sp${s.lvl === lvl || v || id === linkFrom ? '' : ' far'}${w ? ' q-' + qual(id) : Q.isOpen(s.hall) ? ' empty' : ' empty shut'}${isSel('spot', id) ? ' sel' : ''}${v ? ' target' : ''}${id === linkFrom ? ' from' : ''}`; }
  const coreClass = id => `nd co${D.CORES[id].edge ? ' pop' : ''}${S.cores[id] || id === 'cw' && S.fb === 1 ? '' : ' empty'}${isSel('core', id) ? ' sel' : ''}${valid && valid.has(id) ? ' target' : ''}`;
  const upNode = id => { const u = S.ups[id] || {}; return `nd un q-${u.down ? 'bad' : u.up ? 'ok' : 'off'}${u.up ? '' : ' empty'}${isSel('up', id) ? ' sel' : ''}`; };
  const hallClass = id => { const h = D.HALLS[id]; return `hall l${h.lvl}${h.lvl === lvl ? '' : ' ghost'}${Q.isOpen(id) ? '' : ' closed'}${isSel('hall', id) ? ' sel' : ''}`; };
  function spotAria(id) { const s = D.SPOTS[id], w = S.sw[id], q = qual(id), h = D.HALLS[s.hall].n;
    return `${s.n}, ${h}. ` + (!Q.isOpen(s.hall) ? 'Hall still closed' : !w ? 'Empty, wants a switch' : `${(D.MODELS[w.model] || {n:'Switch'}).n}, ${{ok:'online', warn:'struggling', bad:w.dead ? 'fainted' : 'in trouble', off:'offline'}[q]}, ${+w.ap || 0} access points`); }

  /* Keyed children: only what changed touches the DOM, so focus and animations survive a redraw. */
  function sync(layer, items) {
    const c = cache[layer] = cache[layer] || new Map(), g = L[layer], seen = new Set();
    for (const it of items) { seen.add(it.k); let e = c.get(it.k);
      if (!e) { e = {el:document.createElementNS(NS, 'g'), a:{}}; c.set(it.k, e); g.appendChild(e.el); }
      if (e.html !== it.html) { e.el.innerHTML = it.html; e.html = it.html; }
      attrs(e, it.a); }
    for (const [k, e] of c) if (!seen.has(k)) { e.el.remove(); c.delete(k); }
  }
  const attrs = (e, a) => { for (const n in a) if (e.a[n] !== a[n]) { e.a[n] = a[n]; e.el.setAttribute(n, a[n]); } };
  const tube = (r, x) => `<path class="t-s" d="${r.d}"/><path class="t-o" d="${r.d}"/><path class="t-c" d="${r.d}"/><path class="t-h" d="${r.d}"/><path class="t-f" d="${r.d}"/>` +
    (x ? (m => `<g class="cross" transform="translate(${P(m)})"><g class="ns"><circle class="ol" r="10" style="fill:var(--bad)"/><path d="M-4-4 4 4M4-4-4 4"/></g></g>`)(mid(r.pts)) : '');

  function draw() {
    if (!svg || typeof S === 'undefined' || !S || !S.sw) return;
    const links = S.links || []; layout(links);
    const jobs = {}, tk = {};
    for (const j of S.jobs || []) if (j.run && j.spot) jobs[j.spot] = jobs[j.spot] || j.who || 1;
    for (const t of S.tickets || []) if (t.state === 'open' && t.spots && t.spots[0]) tk[t.spots[0]] = (tk[t.spots[0]] || 0) + 1;
    for (const id in D.HALLS) { const c = hallClass(id), a = {class:c, 'aria-label':`${D.HALLS[id].n}, ${D.HALLS[id].sub}${Q.isOpen(id) ? '' : `, opens ${20 + D.HALLS[id].opens} December`}`, tabindex:D.HALLS[id].lvl === lvl ? 0 : -1};
      attrs(L.hall[id], a); attrs(L.lab[id], {class:c}); }
    sync('paths', [...Object.keys(D.UPS).map(u => ({k:'up' + u, html:tube(routes['up' + u], (S.ups[u] || {}).down), a:{class:upClass(u)}})),
      ...Object.keys(D.PATHS).map(p => ({k:p, html:tube(routes[p], S.paths[p] === 'down'), a:{class:pathClass(p), role:'button', tabindex:0, 'data-t':'path', 'data-id':p, 'aria-label':`${D.PATHS[p].n}, ${S.paths[p] === 'down' ? 'broken' : S.paths[p] ? 'lit' : 'not lit yet'}`}}))]);
    sync('links', links.filter(l => routes[l.id] && D.SPOTS[l.a]).map(l => ({k:l.id, html:tube(routes[l.id], l.down), a:{class:linkClass(l), 'data-t':'link', 'data-id':l.id}})));
    nodes = [];
    const add = (t, id, p, cls, aria, html, o) => { nodes.push({t, id, p, ...o}); const [dx, dy] = (o && o.off) || [0, 0];
      return {k:t + id, html:`<g class="ns"><g${dx || dy ? ` transform="translate(${dx} ${dy})"` : ''}><circle class="ring" r="${o && o.r || 27}"/>${html}</g></g>`, a:{class:cls, transform:`translate(${P(p)})`, role:'button', tabindex:o && o.far ? -1 : 0, 'aria-label':aria, 'data-t':t, 'data-id':id}}; };
    const here = Object.values(D.SPOTS).filter(s => s.lvl === lvl), list = Object.values(D.SPOTS).map(s => { const far = s.lvl !== lvl; let off;
      if (far) { let b = null, bd = 16; for (const o of here) { const d = nd(o.at, s.at); if (d < bd) { bd = d; b = o; } }   // step aside for the marker on this floor
        if (b) { const d = bd || 1; off = bd < 1 ? [30, -24] : [Math.round((s.at[0] - b.at[0]) / d * 34), Math.round(-(s.at[1] - b.at[1]) / d * 34)]; } }
      return add('spot', s.id, s.at, spotClass(s.id), spotAria(s.id), spotMarkup(s.id, {open:Q.isOpen(s.hall), job:jobs[s.id], tk:tk[s.id], cam:S.voc && S.voc.st[s.id] ? Q.stream(s.id) : null, ant:S.poc && S.poc.at[s.id] ? Q.dect(s.id) : null}), {off, far}); });
    const far = list.filter((_, i) => nodes[i].far), near = list.filter((_, i) => !nodes[i].far);
    sync('far', far); sync('nodes', near);
    sync('cores', [...Object.keys(D.CORES).map(c => add('core', c, at(c), coreClass(c), `${D.CORES[c].n}, ${S.cores[c] ? 'running' : c === 'cw' && S.fb === 1 ? 'the Fritten!Box stands in for it' : 'not installed yet'}`, coreMarkup(c), {r:D.CORES[c].edge ? 74 : 42, big:1, pop:D.CORES[c].edge})),
      ...Object.keys(D.UPS).map(u => add('up', u, UPAT[u], upNode(u), `${D.UPS[u].n}, ${D.UPS[u].kind}, ${(S.ups[u] || {}).down ? 'down' : (S.ups[u] || {}).up ? 'up' : 'not connected'}`, upMarkup(u), {r:0, big:1, pop:1}))]);
    alarms(); svg.classList.toggle('paused', S.speed === 0);
  }
  function alarms() { const out = [];
    for (const i of S.inc || []) { if (i.state !== 'open' || i.known === false) continue; const l = i.link || (i.type === 'wave' ? 'ceber' : null), r = l && routes[l];
      if (r) out.push({k:i.id + 'l', html:`<path class="al-l" d="${r.d}"/>`, a:{class:'al'}});
      const p = D.SPOTS[i.spot] ? at(i.spot) : UPAT[i.up] ? UPAT[i.up] : r ? mid(r.pts) : null;
      if (p) { const lv = D.SPOTS[i.spot], o = (lv && lv.lvl !== lvl && nodes.find(n => n.id === i.spot) || {}).off; out.push({k:i.id + 'p', html:`<g class="ns"><g${o ? ` transform="translate(${o})"` : ''}><circle class="al-r" r="24"/><circle class="al-r two" r="24"/><g class="al-i" transform="translate(${UPAT[i.up] ? '44 -24' : '22 -28'})"><path class="ol" d="M0-12 12 9H-12z" style="fill:var(--sun)"/><path d="M0-4.4v6M0 5.4v.1"/></g></g></g>`, a:{class:'al', transform:`translate(${P(p)})`}}); }
      else if (D.HALLS[i.hall]) out.push({k:i.id + 'h', html:`<path class="al-h" d="${polyD(D.HALLS[i.hall].poly)}"/>`, a:{class:'al' + (D.HALLS[i.hall].lvl === lvl ? '' : ' far')}}); }
    for (const i of S.inc || []) if (i.type === 'squirrel' && i.state === 'open') { const r = routes[i.link]; if (r) out.push({k:i.id + 'sq', html:`<g class="ns"><g class="byte">${CROWD.squirrel(0, -6, 1.25)}</g></g>`, a:{class:'al', transform:`translate(${P(mid(r.pts))})`}}); }
    if (S.flags.byte) out.push({k:'byte', html:`<g class="ns"><g class="byte">${CROWD.squirrel(0, 0, .95, 1)}</g></g>`, a:{class:'', transform:`translate(${P([254, 352])})`}});
    for (const c of S.cy.loose) out.push({k:'cy' + c.id, html:`<g class="ns"><g class="cyb">${CROWD.cyber(0, 0, c.r, 1.25)}</g></g>`, a:{class:'', transform:`translate(${P([c.x, c.y])})`, 'data-t':'cyber', 'data-id':c.id, role:'button', 'aria-label':'A CYBER sticker, pick it up'}});
    sync('alarm', out);
  }
  function tick() {
    if (!svg || !S || !S.sw || !cache.links) return;
    const set = (layer, k, c) => { const e = cache[layer] && cache[layer].get(k); if (e) attrs(e, {class:c}); return e; };
    for (const l of S.links) set('links', l.id, linkClass(l));
    for (const p in D.PATHS) set('paths', p, pathClass(p));
    for (const u in D.UPS) { set('paths', 'up' + u, upClass(u)); set('cores', 'up' + u, upNode(u)); }
    for (const id in S.sw) if (D.SPOTS[id]) attrs((cache.nodes.get('spot' + id) || cache.far.get('spot' + id) || {a:{class:spotClass(id)}}), {class:spotClass(id)});
    svg.classList.toggle('paused', S.speed === 0);
  }

  /* ---------- camera ---------- */
  const nodePx = () => clamp(view.k * K * 15, 27, 50);
  const nsOf = n => (n && n.pop ? clamp(view.k * K * 22, 31, 74) : n && n.t === 'core' ? nodePx() * 1.12 : nodePx()) / 48;
  let raf = 0;
  function apply() { raf = 0; const k = view.k;
    world.setAttribute('transform', `translate(${view.x.toFixed(1)} ${view.y.toFixed(1)}) scale(${k.toFixed(4)})`);
    if (wall) wall.style.transform = `translate(${(view.x + X(WALL[0]) * k).toFixed(1)}px,${(view.y + Y(WALL[1]) * k).toFixed(1)}px) scale(${k.toFixed(4)})`;
    if (view.kk !== k) { view.kk = k; const st = svg.style; st.setProperty('--ns', (nodePx() / 48 / k).toFixed(3)); st.setProperty('--nc', (nsOf({t:'core'}) / k).toFixed(3)); st.setProperty('--np', (nsOf({pop:1}) / k).toFixed(3));
      svg.classList.toggle('names', k * K >= 2.55); svg.classList.toggle('subs', k * K >= 1.7); } }
  const paint = () => { if (!raf) raf = requestAnimationFrame(apply); };
  /* The part of the screen no panel covers: HUD on top, drawers beside it on desktop, sheet and tab bar below on phones. */
  function free(calmly) { const r = {l:0, t:70, r:size.w, b:size.h};
    for (const id of ['left', 'panel', 'tabbar']) { const e = document.getElementById(id); if (!e || e.hidden) continue; const st = getComputedStyle(e); if (st.display === 'none' || st.visibility === 'hidden' || +st.opacity === 0) continue; const b = e.getBoundingClientRect(); if (!b.width || !b.height) continue;
      const x = b.left - size.l, y = b.top - size.t, x2 = x + b.width, y2 = y + b.height; if (x2 <= 0 || x >= size.w || y >= size.h || y2 <= 0) continue;
      if (b.width > size.w * .7) { if (y > size.h * .25) r.b = Math.min(r.b, y); } else if (x + x2 < size.w) r.l = Math.max(r.l, x2); else r.r = Math.min(r.r, x); }
    const mc = document.getElementById('mapctl'), mb = mc && mc.getBoundingClientRect(); if (mb && mb.height && mb.top - size.t > size.h * .5) r.b = Math.min(r.b, mb.top - size.t);
    if (calmly && size.w > 900 && size.h >= 500) { r.b = Math.min(r.b, size.h - 196); return r; }   // the card below comes and goes, the overview stays where it is
    if (calmly && size.h < 500 && size.w > size.h) { r.l += Math.min(330, size.w * .42); return r; }
    const nw = document.getElementById('now'), nb = nw && !nw.hidden && nw.getBoundingClientRect(); if (nb && nb.height && nb.top - size.t > size.h * .45) { if (size.h < 500 && size.w > size.h) r.l = Math.max(r.l, nb.right - size.l); else r.b = Math.min(r.b, nb.top - size.t); }
    if (r.r - r.l < 120) { r.l = 0; r.r = size.w; } return r; }
  const fitK = (f, b, pad = 10) => Math.min((f.r - f.l - pad * 2) / ((b.x1 - b.x0) * K), (f.b - f.t - pad * 2) / ((b.y1 - b.y0) * K));
  const kMin = () => Math.min(fitK({l:0, t:70, r:size.w, b:size.h}, BOX) * .55, .4), kMax = 2.4;
  function bound(v) { v.k = clamp(v.k, kMin(), kMax); const mx = size.w * .42, my = size.h * .42;
    v.x = clamp(v.x, mx - X(BOX.x1) * v.k, size.w - mx - X(BOX.x0) * v.k); v.y = clamp(v.y, my - Y(BOX.y0) * v.k, size.h - my - Y(BOX.y1) * v.k); return v; }
  function show(b, f, k) { const cx = (X(b.x0) + X(b.x1)) / 2, cy = (Y(b.y0) + Y(b.y1)) / 2; return bound({k, x:(f.l + f.r) / 2 - cx * k, y:(f.t + f.b) / 2 - cy * k}); }
  function home() { const f = free(true), phone = size.w <= 760 && size.h > size.w;
    if (!phone && size.h >= 500) return show(BOX, f, fitK(f, BOX));
    const b = {x0:94, x1:362, y0:134, y1:460}, k = phone ? (f.r - f.l) / ((b.x1 - b.x0) * K) : Math.max(.38, fitK(f, BOX)), v = show(b, f, k), tall = (b.y1 - b.y0) * K * k;
    if (!phone) v.x = f.l + 14 - X(b.x0) * k;
    if (tall > f.b - f.t) v.y = f.t - Y(b.y1) * k; return bound(v); }
  function fly(to, ms = 420) { cancelAnimationFrame(anim); bound(to); if (calm() || !ms) { Object.assign(view, to); return paint(); }
    const a = {x:view.x, y:view.y, k:view.k}, t0 = performance.now(), cx = size.w / 2, cy = size.h / 2, w0 = [(cx - a.x) / a.k, (cy - a.y) / a.k], w1 = [(cx - to.x) / to.k, (cy - to.y) / to.k];
    const step = now => { const t = clamp((now - t0) / ms, 0, 1), e = t < .5 ? 4*t*t*t : 1 - Math.pow(-2*t + 2, 3) / 2, k = a.k * Math.pow(to.k / a.k, e);
      view.k = k; view.x = cx - (w0[0] + (w1[0] - w0[0]) * e) * k; view.y = cy - (w0[1] + (w1[1] - w0[1]) * e) * k; apply(); if (t < 1) anim = requestAnimationFrame(step); };
    anim = requestAnimationFrame(step); }
  function zoomAt(f, px, py, ms) { const k = clamp(view.k * f, kMin(), kMax), r = k / view.k, to = {k, x:px - (px - view.x) * r, y:py - (py - view.y) * r}; moved = true;
    if (ms) return fly(to, ms); cancelAnimationFrame(anim); Object.assign(view, bound(to)); paint(); }
  /* Slide just far enough that this place is not under a panel, a card or a thumb. */
  function reveal(t, id) { if (!svg) return; const o = {spot:D.SPOTS, core:D.CORES, hall:D.HALLS}[t], n = o && o[id]; if (!n || n.lvl != null && t !== 'core' && n.lvl !== lvl) return; let q = t === 'core' ? at(id) : n.at;
    if (t === 'hall') { const xs = n.poly.map(p => p[0]), ys = n.poly.map(p => p[1]); q = [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2]; } if (!q) return;
    const f = free(), px = view.x + X(q[0]) * view.k, py = view.y + Y(q[1]) * view.k, mx = Math.min(56, (f.r - f.l) / 2), mt = Math.min(72, (f.b - f.t) / 2), mb = Math.min(48, (f.b - f.t) / 2);
    const dx = clamp(px, f.l + mx, f.r - mx) - px, dy = clamp(py, f.t + mt, f.b - mb) - py; if (Math.abs(dx) > 1 || Math.abs(dy) > 1) fly({k:view.k, x:view.x + dx, y:view.y + dy}, 320); }
  let settled = '';
  function settle(sel) { const k = sel ? sel.type + ':' + sel.id : ''; if (k === settled) return; settled = k; setTimeout(() => { if (k !== settled || !svg) return; if (sel) reveal(sel.type, sel.id); else if (!moved && (size.w > 900 || size.w > size.h)) fly(home()); }, 30); }
  function focus(type, id) { let p, b;
    if (type === 'spot' && D.SPOTS[id]) { const s = D.SPOTS[id]; if (s.lvl !== lvl) level(s.lvl); p = s.at; }
    else if (type === 'core' && D.CORES[id]) p = at(id);
    else if (type === 'up' && UPAT[id]) p = UPAT[id];
    else if (type === 'hall' && D.HALLS[id]) { const h = D.HALLS[id]; if (h.lvl !== lvl) level(h.lvl); b = h.poly; }
    else if (type === 'link' || type === 'path') { const r = routes[id]; if (r) b = r.pts; const l = (S.links || []).find(l => l.id === id); if (l && !cur(l)) level(D.SPOTS[l.a].lvl); }
    if (!p && !b) return; moved = true; const f = free();
    if (p) return fly(show({x0:p[0], x1:p[0], y0:p[1], y1:p[1]}, f, Math.max(view.k, .74)));
    const xs = b.map(q => q[0]), ys = b.map(q => q[1]), box = {x0:Math.min(...xs) - 12, x1:Math.max(...xs) + 12, y0:Math.min(...ys) - 22, y1:Math.max(...ys) + 12};
    fly(show(box, f, Math.min(fitK(f, box), 1.1))); }

  /* ---------- hands ---------- */
  function hit(px, py, touch) { const p = [(px - view.x) / view.k / K, TOP - (py - view.y) / view.k / K]; if (p[0] > WALL[0] && p[0] < WALL[0] + WALL[2] && p[1] < WALL[1] && p[1] > WALL[1] - WALL[3]) return {t:'wall'}; let best = null, bd = 1e9, cy = null, cd = 1e9;
    if (!linkFrom) for (const c of S.cy.loose) { const s = nodePx() / 48, dx = px - (view.x + X(c.x) * view.k), dy = py - (view.y + Y(c.y) * view.k); if (Math.abs(dx) < Math.max(touch ? 20 : 14, 21 * s) && Math.abs(dy) < Math.max(touch ? 15 : 9, 10 * s)) { const d = hyp(dx / 21, dy / 12) * 14 / s; if (d < cd) { cd = d; cy = {t:'cyber', id:c.id}; } } }
    for (const n of nodes) { const s = nsOf(n), o = n.off || [0, 0], dx = px - (view.x + X(n.p[0]) * view.k + o[0] * s), dy = py - (view.y + Y(n.p[1]) * view.k + o[1] * s);
      const live = valid && valid.has(n.id), rx = Math.max(touch ? 24 : 21, (n.pop ? n.t === 'up' ? 56 : 66 : 26) * s), ry = Math.max(touch ? 24 : 21, (n.pop ? n.t === 'up' ? 26 : 46 : 26) * s), d = hyp(dx / rx, dy / ry) * 24 + (n.far && !live ? 7 : 0);
      if (Math.abs(dx) <= rx && Math.abs(dy) <= ry && d < bd) { bd = d; best = n; } }
    if (cy && (!best || bd > 12 && cd < bd)) return cy;       // a sticker never sits between a finger and a switch
    if (best) return best;
    const lim = (touch ? 20 : 12) / view.k / K; bd = lim;
    for (const l of S.links || []) if (cur(l) && routes[l.id]) { const d = lineDist(p, routes[l.id].pts); if (d < bd) { bd = d; best = {t:'link', id:l.id}; } }
    for (const id in D.PATHS) { const d = lineDist(p, routes[id].pts) - 1; if (d < bd) { bd = d; best = {t:'path', id}; } }
    if (best) return best;
    const hs = Object.keys(D.HALLS).filter(h => inside(p, D.HALLS[h].poly)), h = hs.find(h => D.HALLS[h].lvl === lvl) || hs[0]; if (h) return {t:'hall', id:h};
    for (const id in LAB) if (LAB[id][6] && D.HALLS[id].lvl === lvl && Math.abs(p[0] - LAB[id][1]) < 26 && Math.abs(p[1] - LAB[id][2] + 2) < 12) return {t:'hall', id};
    return null; }
  function choose(n) { const u = ui(); if (!u || n && n.t === 'wall') return; if (!n) { if (!linkFrom) u.pick(null, null); return; }
    if (n.t === 'cyber') return u.H.cyber(+n.id);
    if (linkFrom) { if (valid && valid.has(n.id) && u.linkTo) u.linkTo(n.id); return; }
    const o = n.t === 'spot' ? D.SPOTS[n.id] : n.t === 'hall' ? D.HALLS[n.id] : null; if (o && o.lvl !== lvl) level(o.lvl);
    u.pick(n.t, n.id); draw(); }
  function hands() { const ps = new Map(); let start = null, dragged = false, pinch = null, last = {t:0, x:0, y:0}, vel = null;
    const loc = e => [e.clientX - size.l, e.clientY - size.t];
    svg.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' && e.button) return; measure(); cancelAnimationFrame(anim); const p = loc(e); ps.set(e.pointerId, p); vel = null;
      if (ps.size === 1) { start = p; dragged = false; } else { dragged = true; pinch = null; } });
    addEventListener('pointermove', e => { if (!ps.has(e.pointerId)) return; const p = loc(e), o = ps.get(e.pointerId); ps.set(e.pointerId, p);
      if (ps.size === 1) { if (!dragged && nd(p, start) > (e.pointerType === 'mouse' ? 5 : 9)) { dragged = true; try { svg.setPointerCapture(e.pointerId); } catch (_) {} svg.classList.add('dragging'); }
        if (dragged) { view.x += p[0] - o[0]; view.y += p[1] - o[1]; bound(view); moved = true; const n = performance.now(); vel = {x:p[0] - o[0], y:p[1] - o[1], t:n, dt:Math.max(8, vel ? n - vel.t : 16)}; paint(); } }
      else { const [a, b] = [...ps.values()], d = nd(a, b), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        if (pinch) { view.x += m[0] - pinch.m[0]; view.y += m[1] - pinch.m[1]; zoomAt(d / (pinch.d || 1), m[0], m[1]); } pinch = {d, m}; } });
    const up = e => { if (!ps.has(e.pointerId)) return; const p = loc(e); ps.delete(e.pointerId); pinch = null; if (ps.size) return; svg.classList.remove('dragging');
      if (e.type === 'pointercancel') return;
      if (dragged) { if (vel && performance.now() - vel.t < 50 && !calm()) { const f = 170 / vel.dt * 1; if (hyp(vel.x, vel.y) / vel.dt > .25) glide(vel.x * f, vel.y * f); } return; }
      const now = performance.now(), twice = now - last.t < 320 && nd(p, [last.x, last.y]) < 28; last = {t:twice ? 0 : now, x:p[0], y:p[1]};
      if (twice && !linkFrom) return zoomAt(1.8, p[0], p[1], 260);
      choose(hit(p[0], p[1], e.pointerType !== 'mouse')); };
    addEventListener('pointerup', up); addEventListener('pointercancel', up);
    const glide = (dx, dy) => { const a = {x:view.x, y:view.y}, t0 = performance.now(), step = n => { const t = clamp((n - t0) / 450, 0, 1), e = 1 - Math.pow(1 - t, 3); view.x = a.x + dx * e; view.y = a.y + dy * e; bound(view); apply(); if (t < 1) anim = requestAnimationFrame(step); }; anim = requestAnimationFrame(step); };
    svg.addEventListener('wheel', e => { e.preventDefault(); measure(); const u = e.deltaMode === 1 ? 18 : e.deltaMode ? 300 : 1, p = loc(e); zoomAt(Math.exp(-clamp(e.deltaY * u, -240, 240) * (e.ctrlKey ? .01 : .0018)), p[0], p[1]); }, {passive:false});
    const pick = e => { const g = e.target.closest && e.target.closest('[data-t]'); return g && {t:g.getAttribute('data-t'), id:g.getAttribute('data-id')}; };
    svg.addEventListener('click', e => { if (e.detail === 0 && !e.pointerType) choose(pick(e)); });        // assistive technology clicks without a pointer
    svg.addEventListener('keydown', e => { if (e.metaKey || e.ctrlKey || e.altKey) return; const s = 70, mv = {ArrowLeft:[s, 0], ArrowRight:[-s, 0], ArrowUp:[0, s], ArrowDown:[0, -s]}[e.key];
      if (mv) { moved = true; fly({k:view.k, x:view.x + mv[0], y:view.y + mv[1]}, 120); } else if (e.key === '+' || e.key === '=') zoom(1.35); else if (e.key === '-') zoom(1 / 1.35);
      else if (e.key === 'Enter' || e.key === ' ') { const p = pick(e); if (!p || !e.target.matches(':focus-visible')) return; choose(p); } else return; e.preventDefault(); e.stopPropagation(); });
    svg.addEventListener('focusin', e => { if (!e.target.matches(':focus-visible')) return; const g = pick(e), n = g && nodes.find(n => n.id === g.id && n.t === g.t); if (!n) return;
      const x = view.x + X(n.p[0]) * view.k, y = view.y + Y(n.p[1]) * view.k, f = free(); if (x < f.l + 20 || x > f.r - 20 || y < f.t + 20 || y > f.b - 20) fly({k:view.k, x:view.x + (f.l + f.r) / 2 - x, y:view.y + (f.t + f.b) / 2 - y}, 260); });
  }
  function measure() { const r = svg.getBoundingClientRect(); size = {w:r.width || innerWidth, h:r.height || innerHeight, l:r.left, t:r.top}; }

  /* ---------- the public face ---------- */
  function init(el) {
    svg = el; cache = {}; pointed = ''; routeKey = null; measure();
    svg.classList.add('c3map'); svg.removeAttribute('viewBox'); if (!svg.hasAttribute('aria-label')) svg.setAttribute('aria-label', 'Map of the halls');
    const hs = l => Object.keys(D.HALLS).filter(h => D.HALLS[h].lvl === l), hg = id => `<g data-h="${id}" role="button" data-t="hall" data-id="${id}">${hallMarkup(id)}</g>`;
    svg.innerHTML = `<defs><pattern id="mHatch" width="26" height="26" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M6.5 0V26" class="hatch-l"/></pattern></defs>
<g class="world"><g class="scenery">${sceneryMarkup()}</g><g class="halls">${hs(0).map(hg).join('')}${hs(1).map(hg).join('')}</g><g class="labs">${Object.keys(D.HALLS).map(id => `<g data-l="${id}">${labelMarkup(id)}</g>`).join('')}</g><g data-y="paths"></g><g data-y="links"></g><g data-y="far"></g><g data-y="cores"></g><g data-y="nodes"></g><g data-y="alarm"></g><g data-y="hand"></g></g>`;
    world = svg.querySelector('.world'); L = {hall:{}, lab:{}};
    svg.querySelectorAll('[data-y]').forEach(g => L[g.dataset.y] = g); svg.querySelectorAll('[data-h]').forEach(g => L.hall[g.dataset.h] = {el:g, a:{}}); svg.querySelectorAll('[data-l]').forEach(g => L.lab[g.dataset.l] = {el:g, a:{}});
    if (!svg.dataset.wired) { svg.dataset.wired = 1; hands(); const re = () => { const o = size; measure(); if (o.w === size.w && o.h === size.h) return; if (!moved) Object.assign(view, home()); else bound(view); paint(); };
      if (typeof ResizeObserver !== 'undefined') new ResizeObserver(re).observe(svg); else addEventListener('resize', re); }
    wallInit(); if (ui() && ui().level != null) lvl = ui().level ? 1 : 0;
    svg.classList.toggle('lv1', lvl === 1); moved = false; Object.assign(view, home()); draw(); apply();
    requestAnimationFrame(() => { if (!moved) { measure(); Object.assign(view, home()); apply(); } });   // the drawers are there by now
  }
  function level(n) { lvl = n ? 1 : 0; const u = ui(); if (u) u.level = lvl; if (!svg) return; svg.classList.toggle('lv1', lvl === 1); draw(); }
  function zoom(f) { const r = free(); zoomAt(f || 1, (r.l + r.r) / 2, (r.t + r.b) / 2, 220); }
  /* where something is on the screen, for the little pops; null when it is out of sight */
  function screen(t, id) { const o = {spot:D.SPOTS, core:D.CORES, hall:D.HALLS}[t], n = o && o[id]; if (!n || !svg || (t !== 'core' && n.lvl !== lvl)) return null; const x = size.l + view.x + X(n.at[0]) * view.k, y = size.t + view.y + Y(n.at[1]) * view.k; return x < 0 || y < 0 || x > size.w || y > size.h ? null : [x, y]; }
  /* the coach's finger */
  let pointed = '';
  function point(t, id) { const k = t ? t + ':' + id : ''; if (k === pointed || !svg) return; pointed = k; const o = t && {spot:D.SPOTS, core:D.CORES}[t], n = o && o[id]; if (n && n.lvl != null && n.lvl !== lvl) level(n.lvl); if (n) setTimeout(() => pointed === k && reveal(t, id), 60);
    sync('hand', n ? [{k:'hand', html:`<g class="ns"><circle class="p-r" r="30"/><g transform="translate(0 ${t === 'core' ? -44 : -34})"><path class="p-a ol" d="M-9-26H9V-10H18L0 8-18-10H-9z"/></g></g>`, a:{class:'point', transform:`translate(${P(n.at)})`}}] : []); }
  function linking(id) { linkFrom = id || null; valid = linkFrom ? new Set((Q.targets(id) || []).map(t => t.b)) : null; if (!svg) return; svg.classList.toggle('linking', !!linkFrom); draw(); }
  return {wallLoad, wallLive:() => wallLive, wallOn:() => { wallOk = true; look(); }, init, draw, tick, screen, point, focus, settle, level, zoom, linking, home:() => { moved = false; fly(home()); }};
})();
