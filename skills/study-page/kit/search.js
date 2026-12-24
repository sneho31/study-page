/* Study page kit, part 5: graph search and other weighted-graph algorithms.
   Give it a graph; it draws the map, runs the search, asks for each step, explains wrong answers and builds the exam table.
   Every trace and every piece of feedback is worked out from the graph, so nothing has to be typed (or mistyped) by hand. */
const Search = (() => {
  'use strict';
  const { el, route, fb, reveal, turn, hook, pad10, numBox, icon, rng, shuffle } = Study;
  const cmp = (a, b) => a.toLowerCase() < b.toLowerCase() ? -1 : a.toLowerCase() > b.toLowerCase() ? 1 : 0;
  const and = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);

  /* graph({start,goal,size:[w,h],at:{S:[x,y]},roads:'S>B 6, A-C 2',left:{B:1},bend:{'A>C':24}})
     "S>B 6" is one-way, "A-C 2" goes both ways. left = the heuristic h. */
  function graph(d) {
    const roads = d.roads.split(',').map(s => { const m = s.trim().match(/^(\w+)([>-])(\w+) (\d+)$/); if (!m) throw Error('Road not understood: ' + s); return { a: m[1], b: m[3], c: +m[4], two: m[2] === '-', k: m[1] + '>' + m[3] }; });
    const goals = [].concat(d.goal), both = roads.some(r => r.two);
    const out = n => roads.filter(r => r.a === n || (r.two && r.b === n)).map(r => ({ to: r.a === n ? r.b : r.a, c: r.c, r })).sort((x, y) => cmp(x.to, y.to));
    return { size: [350, 290], left: {}, bend: {}, ...d, roads, goals, out, both, names: Object.keys(d.at) };
  }
  /* tree search. by: 'f' A*, 'g' uniform-cost, 'h' greedy. Ties: alphabetical, then oldest.
     slip: 'early' stops when a goal is added, 'pile' keeps adding each h on the way (two common mistakes) */
  function run(G, by = 'f', slip = '') {
    let id = 0; const h = n => G.left[n] ?? 0;
    const mk = (p, g, par, c) => { const n = p.at(-1), hn = h(n); return { id: id++, p, n, g, h: hn, f: slip === 'pile' && par ? par.f + c + hn : g + hn, c, par }; };
    let list = [mk([G.start], 0)]; const rows = [];
    while (list.length && rows.length < 60) {
      let b = list[0]; for (const x of list) if (x[by] < b[by] || (x[by] === b[by] && (cmp(x.n, b.n) || x.id - b.id) < 0)) b = x;
      const before = list, goal = G.goals.includes(b.n); list = list.filter(x => x !== b);
      const add = goal ? [] : G.out(b.n).filter(e => !(G.both && b.p.includes(e.to))).map(e => mk([...b.p, e.to], b.g + e.c, b, e.c));
      list = list.concat(add); rows.push({ open: b, before, add, list, goal });
      const hit = slip === 'early' && add.find(x => G.goals.includes(x.n));
      if (goal || hit) { const e = goal ? b : hit; return { rows, order: rows.map(r => r.open.n), path: e.p, cost: e.g }; }
    }
    return { rows, order: rows.map(r => r.open.n), path: null, cost: null };
  }

  /* ---------- the map ---------- */
  const seg = (p, a, b) => { const [x, y] = p, dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy); };
  function draw(G, o = {}) {
    const R = 22, [W, H] = G.size, at = G.at, exam = o.words === 'exam', svg = el('svg', { class: 'map', viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': describe(G, exam) });
    const E = {}, N = {}, lines = [], labels = [], eg = el('g'), ng = el('g');
    for (const r of G.roads) {
      const A = at[r.a], B = at[r.b], L = Math.hypot(B[0] - A[0], B[1] - A[1]), bend = G.bend[r.k] || 0, nx = -(B[1] - A[1]) / L, ny = (B[0] - A[0]) / L;
      const C = [(A[0] + B[0]) / 2 + nx * bend * 2, (A[1] + B[1]) / 2 + ny * bend * 2], cut = (P, Q, r) => { const l = Math.hypot(Q[0] - P[0], Q[1] - P[1]); return [P[0] + (Q[0] - P[0]) / l * r, P[1] + (Q[1] - P[1]) / l * r]; };
      const s = cut(A, bend ? C : B, R + 1), tip = cut(B, bend ? C : A, R + 2.5), e = cut(B, bend ? C : A, R + (r.two ? 1 : 10)), ang = Math.atan2(tip[1] - e[1], tip[0] - e[0]);
      const q = t => bend ? [0, 1].map(i => (1 - t) ** 2 * A[i] + 2 * t * (1 - t) * C[i] + t * t * B[i]) : [0, 1].map(i => A[i] + (B[i] - A[i]) * t);
      const g = el('g', { class: 'e' }, el('path', { d: bend ? `M${s}Q${C} ${e}` : `M${s}L${e}` }));
      if (!r.two) g.append(el('path', { class: 'h', d: `M${tip}L${[tip[0] - 10 * Math.cos(ang - .42), tip[1] - 10 * Math.sin(ang - .42)]}L${[tip[0] - 10 * Math.cos(ang + .42), tip[1] - 10 * Math.sin(ang + .42)]}Z` }));
      E[r.k] = { g, r, q }; for (let t = 0; t < 1; t += .1) lines.push([q(t), q(t + .1), r.k]); eg.append(g);
    }
    /* cost labels sit on their own road, wherever they are clear of everything else */
    for (const k in E) {
      const { q, r, g } = E[k]; let best = null;
      for (const t of [.5, .44, .56, .38, .62, .32, .68]) {
        const p = q(t); let bad = Math.abs(t - .5) * 6;
        for (const n of G.names) bad += Math.max(0, 36 - Math.hypot(p[0] - at[n][0], p[1] - at[n][1])) * 2;
        for (const l of lines) if (l[2] !== k) bad += Math.max(0, 13 - seg(p, l[0], l[1])) * 1.5;
        for (const l of labels) bad += Math.max(0, 24 - Math.hypot(p[0] - l[0], p[1] - l[1])) * 2;
        if (!best || bad < best.bad) best = { p, bad };
      }
      labels.push([...best.p, 9]); g.append(el('text', { x: best.p[0], y: best.p[1] }, String(r.c)));
    }
    /* h labels go to the emptiest side of their place */
    for (const n of G.names) {
      const [x, y] = at[n], goal = G.goals.includes(n), g = el('g', { class: 'n' + (goal ? ' goal' : '') }, el('circle', { cx: x, cy: y, r: R }), goal ? el('circle', { class: 'o', cx: x, cy: y, r: R - 4.5 }) : '', el('text', { class: 'l', x, y: y + .5 }, n));
      N[n] = g; ng.append(g);
      if (o.left === false || G.left[n] == null || (G.hideLeft || []).includes(n) || (goal && !exam)) continue;
      const s = G.label ? G.label(G.left[n], n) : exam ? `h=${G.left[n]}` : `${G.left[n]} left`, w = s.length * 7.3; let best = null;
      for (const [dx, dy, a] of [[0, 35, 'middle'], [30, 0, 'start'], [-30, 0, 'end'], [0, -35, 'middle'], [22, 24, 'start'], [-22, 24, 'end'], [22, -24, 'start'], [-22, -24, 'end']]) {
        const X = x + dx, Y = y + dy, l = a === 'middle' ? X - w / 2 : a === 'start' ? X : X - w, box = [l, Y - 8, l + w, Y + 8]; let bad = Math.abs(dy) === 24 ? 3 : dy < 0 ? 2 : 0;
        if (box[0] < 1 || box[2] > W - 1 || box[1] < 1 || box[3] > H - 1) bad += 400;
        for (const li of lines) for (const t of [0, .5, 1]) { const px = li[0][0] + (li[1][0] - li[0][0]) * t, py = li[0][1] + (li[1][1] - li[0][1]) * t; if (px > box[0] - 3 && px < box[2] + 3 && py > box[1] - 2 && py < box[3] + 2) bad += 14; }
        for (const m of G.names) if (m !== n) bad += Math.max(0, R + 10 - Math.hypot(Math.max(box[0], Math.min(at[m][0], box[2])) - at[m][0], Math.max(box[1], Math.min(at[m][1], box[3])) - at[m][1])) * 5;
        for (const q of labels) if (q[0] + q[2] > box[0] - 3 && q[0] - q[2] < box[2] + 3 && q[1] + 9 > box[1] && q[1] - 9 < box[3]) bad += 60;
        if (!best || bad < best.bad) best = { X, Y, a, bad, box, w };
      }
      labels.push([(best.box[0] + best.box[2]) / 2, best.Y, best.w / 2]); g.append(el('text', { class: 'q', x: best.X, y: best.Y, 'text-anchor': best.a }, s));
    }
    svg.append(eg, ng);
    /* view: {open:[names], list:[paths or names], path:[names], bad:[names], roads:['A>B'], cut:['A>B'], tags:{A:'0'}} */
    const tag = {}; for (const n in N) { const q = N[n].querySelector('.q'); tag[n] = q || null; }
    const set = (v = {}) => {
      const on = (p, cls) => { for (let i = 1; i < (p || []).length; i++) { const e = E[p[i - 1] + '>' + p[i]] || E[p[i] + '>' + p[i - 1]]; e?.g.classList.add(cls); } };
      for (const k in E) E[k].g.setAttribute('class', 'e' + (v.plain ? ' seen' : '')); (v.open || []).forEach(n => G.out(n).forEach(e => E[e.r.k].g.classList.add('seen')));
      for (const n in N) { const c = N[n].classList; c.toggle('open', (v.open || []).includes(n)); c.toggle('list', (v.list || []).some(p => (Array.isArray(p) ? p.at(-1) : p) === n) || !!v.plain); c.toggle('bad', (v.bad || []).includes(n)); }
      on(v.path, 'on'); on(v.badPath, 'bad'); (v.roads || []).forEach(k => on(k.split(/[>-]/), 'on')); (v.cut || []).forEach(k => on(k.split(/[>-]/), 'off')); if (v.tags) for (const n in v.tags) if (tag[n]) tag[n].textContent = v.tags[n];
    };
    const tap = f => { for (const n in N) { const g = N[n]; g.classList.add('tap'); g.setAttribute('role', 'button'); g.setAttribute('tabindex', '0'); g.setAttribute('aria-label', 'Add ' + n); g.append(el('circle', { class: 'hit', cx: at[n][0], cy: at[n][1], r: 28 })); g.addEventListener('click', () => f(n)); g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f(n); } }); } };
    set(o.view || { plain: true }); return { svg, set, tap };
  }
  const describe = (G, exam) => `Map from ${G.start} to ${G.goals.join(' or ')}. Roads: ${G.roads.map(r => `${r.a} to ${r.b} costs ${r.c}`).join(', ')}.${G.names.some(n => G.left[n] != null) ? ` ${exam ? 'Heuristic' : 'Guess of what is left'}: ${G.names.filter(n => G.left[n] != null).map(n => `${n} ${G.left[n]}`).join(', ')}.` : ''}`;
  /* a map that follows whatever exercise shares its step */
  const map = (G, o = {}) => ({ kind: 'map', G, mount(host, ctx) { const m = draw(G, o); host.append(m.svg); ctx.on('map', m.set); ctx.on('set', m.set); ctx.on('graph', g => { const n = draw(g, o); host.replaceChildren(n.svg); ctx.now = n; if (ctx.tapper) n.tap(x => ctx.tapper(x)); }); ctx.now = m; } });

  /* ---------- the first choice: what the search can see from the start ---------- */
  function peek(G) {
    return { kind: 'peek', G, mount(host, ctx) {
      const near = G.out(G.start), xs = near.length === 3 ? [58, 175, 292] : near.map((_, i) => 50 + i * 250 / (near.length - 1)), T = (x, y, s, c, a = 'middle') => el('text', { x, y, class: c, 'text-anchor': a }, s);
      const svg = el('svg', { class: 'map', viewBox: '0 0 350 254', role: 'img', 'aria-label': near.map(e => `${e.to}: paid ${e.c}, about ${G.left[e.to]} left`).join('. ') });
      const S = [175, 22], Z = [175, 228], nodes = {};
      near.forEach((e, i) => {
        const x = xs[i], y = 106, side = x < 170 ? -1 : 1, d = Math.hypot(x - S[0], y - S[1]), u = [(x - S[0]) / d, (y - S[1]) / d], dz = Math.hypot(x - Z[0], Z[1] - y), v = [(Z[0] - x) / dz, (Z[1] - y) / dz], mid = x === 175;
        const line = el('g', { class: 'e seen' }, el('path', { d: `M${S[0] + u[0] * 22} ${S[1] + u[1] * 22}L${x - u[0] * 24} ${y - u[1] * 24}` })), dots = el('path', { class: 'dot', d: `M${x + v[0] * (mid ? 53 : 36)} ${y + v[1] * (mid ? 53 : 36)}L${Z[0] - v[0] * 30} ${Z[1] - v[1] * 30}` });
        const paid = mid ? T(x + 9, 73, `paid ${e.c}`, 's', 'start') : T((x + S[0]) / 2 + side * 14, 58, `paid ${e.c}`, 's', side < 0 ? 'end' : 'start'), left = mid ? T(x + 8, 168, `${G.left[e.to]} left`, 'q', 'start') : T((x + Z[0]) / 2 + side * 16, 182, `${G.left[e.to]} left`, 'q', side < 0 ? 'end' : 'start');
        const sum = T(x + (mid ? 0 : side * 9), y + 43, '', 's'), n = el('g', { class: 'n list' }, el('circle', { cx: x, cy: y, r: 23 }), el('text', { class: 'l', x, y: y + .5 }, e.to));
        paid.style.fontWeight = 600; paid.style.fontSize = '14.5px'; svg.append(line, dots, paid, left, sum, n); nodes[e.to] = { n, line, sum, e, paid };
      });
      svg.append(el('g', { class: 'n open' }, el('circle', { cx: S[0], cy: S[1], r: 21 }), el('text', { class: 'l', x: S[0], y: S[1] + .5 }, G.start)), el('g', { class: 'n goal' }, el('circle', { cx: Z[0], cy: Z[1], r: 25 }), el('text', { class: 'l', x: Z[0], y: Z[1] + .5, style: 'font-size:14px' }, 'Goal')));
      host.append(svg);
      const best = near.map(e => ({ n: e.to, f: e.c + G.left[e.to] })).sort((a, b) => a.f - b.f)[0].n;
      ctx.on('answer', ({ x }) => { for (const k in nodes) { const o = nodes[k]; o.sum.textContent = `${o.e.c} + ${G.left[k]} = ${o.e.c + G.left[k]}`; if (k === best) { o.n.setAttribute('class', 'n open'); o.line.setAttribute('class', 'e on'); o.sum.style.fill = o.paid.style.fill = 'var(--deep)'; } else if (k === x.t) { o.n.setAttribute('class', 'n bad'); o.sum.style.fill = 'var(--clay)'; } } });
    } };
  }

  /* ---------- paid + left as bars, and which part each search reads ---------- */
  function sumBars(rows, o = {}) { // rows: {n, g, h}
    return { kind: 'sumBars', rows, mount(host, ctx) {
      const max = Math.max(...rows.map(r => r.g + r.h)); let mode = 'f', zero = false;
      const B = rows.map(r => { const g = el('i', { class: 'g' }, `${r.g}`), h = el('i', { class: 'h' }, `${r.h}`), t = el('span'); return { r, g, h, t, row: el('div', { class: 'b' }, el('b', {}, r.n), el('div', { class: 't' }, g, h), t) }; }), reads = el('p', { class: 'reads', 'aria-live': 'polite' });
      const names = [['g', 'Uniform-cost'], ['h', 'Greedy'], ['f', 'A*']], btn = names.map(([k, t]) => el('button', { type: 'button', on: { click: () => { mode = k; zero = false; paint(); } } }, t));
      const paint = () => {
        const val = r => mode === 'g' || zero ? r.g : mode === 'h' ? r.h : r.g + r.h, low = Math.min(...rows.map(val)); btn.forEach((b, i) => b.setAttribute('aria-pressed', names[i][0] === mode));
        B.forEach(b => { b.g.style.width = b.r.g / max * 100 + '%'; b.h.style.width = zero ? '0%' : b.r.h / max * 100 + '%'; b.h.style.borderWidth = zero ? 0 : ''; b.g.classList.toggle('off', mode === 'h'); b.h.classList.toggle('off', mode === 'g'); b.t.textContent = val(b.r); b.row.classList.toggle('win', val(b.r) === low); });
        const w = rows.find(r => val(r) === low).n; reads.textContent = zero ? `With every guess at 0, A* opens ${w} first, just as uniform-cost does.` : mode === 'g' ? `Uniform-cost reads only what’s paid, so it opens ${w} first.` : mode === 'h' ? `Greedy reads only the guess, so it opens ${w} first.` : `A* reads both, so it opens ${w} first.`;
      };
      host.append(el('div', { class: 'ask' }, el('div', { class: 'sw', role: 'group', 'aria-label': 'Which search' }, btn), el('div', { class: 'key2' }, el('span', {}, el('i', { style: 'background:var(--sage)' }), 'paid'), el('span', {}, el('i', { style: 'border:1.6px dashed #93A28B;background:#EEF3EB' }), 'guess of what’s left')), el('div', { class: 'bars' }, B.map(b => b.row)), reads));
      paint(); if (o.zeroOnAnswer) ctx.on('answer', ({ again }) => { mode = 'f'; if (again) { zero = true; paint(); } else { paint(); setTimeout(() => { zero = true; paint(); }, 350); } });
    } };
  }

  /* ---------- a big map, square by square ---------- */
  function flood(m, by) { // m: {w,h,from:[x,y],to:[x,y],walls:[[x,y]]}
    const K = p => p[1] * m.w + p[0], wall = new Set(m.walls.map(K)), hh = p => Math.abs(p[0] - m.to[0]) + Math.abs(p[1] - m.to[1]), g = new Map([[K(m.from), 0]]), par = new Map(), done = new Set(), order = []; let s = 0;
    const key = p => by === 'g' ? [g.get(K(p)), 0] : by === 'h' ? [hh(p), 0] : [g.get(K(p)) + hh(p), hh(p)], q = [[...key(m.from), 0, m.from]];
    while (q.length) {
      let b = 0; for (let i = 1; i < q.length; i++) if (q[i][0] - q[b][0] || q[i][1] - q[b][1] || q[i][2] - q[b][2]) { if ((q[i][0] - q[b][0] || q[i][1] - q[b][1] || q[i][2] - q[b][2]) < 0) b = i; }
      const p = q.splice(b, 1)[0][3], k = K(p); if (done.has(k)) continue; done.add(k); order.push(p); if (k === K(m.to)) break;
      for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) { const n = [p[0] + dx, p[1] + dy], c = K(n); if (n[0] < 0 || n[1] < 0 || n[0] >= m.w || n[1] >= m.h || wall.has(c) || done.has(c)) continue; if (!g.has(c) || g.get(k) + 1 < g.get(c)) { g.set(c, g.get(k) + 1); par.set(c, p); q.push([...key(n), ++s, n]); } }
    }
    const path = []; for (let p = m.to; p; p = par.get(K(p))) path.unshift(p);
    return { order, path, cost: path.length - 1 };
  }
  function panel(m, by, name, o = {}) {
    const r = flood(m, by), cv = el('canvas', { role: 'img', 'aria-label': `${name}: opened ${r.order.length} squares, route costs ${r.cost}` }), opened = el('dd', {}, '–'), cost = el('dd', {}, '–');
    const css = k => getComputedStyle(document.documentElement).getPropertyValue(k).trim(); let shown = o.done ? r.order.length : 0, raf = 0;
    const paint = () => {
      const w = cv.clientWidth; if (!w) return; const D = Math.min(3, devicePixelRatio || 1), u = w / m.w; cv.width = Math.round(w * D); cv.height = Math.round(u * m.h * D); cv.style.height = u * m.h + 'px'; const c = cv.getContext('2d'); c.scale(D, D);
      const sq = (x, y, col, gap = .7) => { c.fillStyle = col; c.beginPath(); c.roundRect(x * u + gap / 2, y * u + gap / 2, u - gap, u - gap, u * .16); c.fill(); };
      for (let y = 0; y < m.h; y++) for (let x = 0; x < m.w; x++) sq(x, y, '#EFF2EC');
      for (let i = 0; i < shown; i++) { const t = i / Math.max(120, r.order.length); sq(...r.order[i], `rgb(${168 + 42 * t | 0},${193 + 27 * t | 0},${158 + 42 * t | 0})`); }
      m.walls.forEach(([x, y]) => sq(x, y, '#3A4436', 0));
      const mid = p => [(p[0] + .5) * u, (p[1] + .5) * u];
      if (shown >= r.order.length) { c.lineJoin = c.lineCap = 'round'; for (const [lw, col] of [[u * .62, '#FAFAF7'], [u * .36, o.poor ? css('--clay') : css('--deep')]]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); r.path.forEach((p, i) => i ? c.lineTo(...mid(p)) : c.moveTo(...mid(p))); c.stroke(); } }
      for (const [p, s, fill, tx] of [[m.from, 'S', css('--ink'), '#fff'], [m.to, 'G', '#fff', css('--ink')]]) { const [x, y] = mid(p), rad = Math.max(8, u * .98); c.beginPath(); c.arc(x, y, rad, 0, 7); c.fillStyle = fill; c.fill(); c.lineWidth = 1.6; c.strokeStyle = css('--ink'); c.stroke(); c.fillStyle = tx; c.font = `700 ${rad * 1.18}px "Instrument Sans",sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y + .5); }
      opened.textContent = shown ? shown : '–'; if (shown >= r.order.length) { cost.textContent = r.cost; cost.className = o.poor ? 'poor' : 'good'; }
    };
    const play = again => { if (again || matchMedia('(prefers-reduced-motion:reduce)').matches) { shown = r.order.length; paint(); return; } const t0 = performance.now(), ms = 500 + r.order.length * 5; const f = t => { shown = Math.min(r.order.length, Math.ceil((t - t0) / ms * r.order.length)); paint(); if (shown < r.order.length) raf = requestAnimationFrame(f); }; cancelAnimationFrame(raf); raf = requestAnimationFrame(f); setTimeout(() => { if (shown < r.order.length) { cancelAnimationFrame(raf); shown = r.order.length; paint(); } }, ms + 1200); };
    new ResizeObserver(paint).observe(cv); document.fonts?.ready.then(paint);
    return { r, play, node: el('figure', { class: 'flood' + (o.side ? ' one' : '') }, el('div', {}, o.side ? '' : el('h3', {}, name), cv), el('div', {}, o.side ? el('h3', {}, name) : '', el('dl', {}, el('dt', {}, 'Squares opened'), opened, el('dt', {}, 'Route costs'), cost), o.text ? el('p', { class: 'note', style: 'margin-top:6px', html: o.text }) : '')) };
  }
  const duo = (m, list) => ({ kind: 'duo', m, list, mount(host, ctx) { const best = flood(m, 'g').cost, ps = list.map(([by, name]) => panel(m, by, name, { poor: flood(m, by).cost > best })); host.append(el('div', { class: 'duo' }, ps.map(p => p.node))); ctx.on('answer', ({ again }) => ps.forEach(p => p.play(again))); } });

  /* ---------- reasons, worked out from the numbers ---------- */
  const words = exam => exam ? { f: 'f', open: 'expand', opens: 'expands', opened: 'expanded', list: 'the fringe', small: 'smallest f' } : { f: 'total', open: 'open', opens: 'opens', opened: 'opened', list: 'the list', small: 'smallest total' };
  const name = (x, list) => list.filter(y => y.n === x.n).length > 1 ? `the route ${x.p.join('-')}` : x.n;
  const cap = s => s[0].toUpperCase() + s.slice(1);
  function whyNot(x, best, list, exam) {
    const w = words(exam), me = cap(name(x, list)), min = k => Math.min(...list.map(y => y[k]));
    if (x.f === best.f) return x.n === best.n ? `Both cost ${x.f}, and ${name(best, list)} has been waiting longer, so it goes first.` : `${me} ties with ${name(best, list)} at ${x.f}. Ties are broken alphabetically, so ${name(best, list)} goes first.`;
    if (x.h === min('h') && x.h < best.h) return exam ? `${me} has the smallest h, so greedy would take it. Its f is ${x.g} + ${x.h} = ${x.f}, and something on the fringe is smaller.` : `${me} looks closest, with ${x.h} left, so greedy would open it. But its total is ${x.f}, and something on the list is smaller.`;
    if (x.g === min('g') && x.g < best.g) return exam ? `${me} has the smallest g, so uniform-cost would take it. Its f is ${x.g} + ${x.h} = ${x.f}, and something on the fringe is smaller.` : `${me} was the cheapest to reach, so uniform-cost would open it. But its total is ${x.f}, and something on the list is smaller.`;
    return `${me}’s ${w.f} is ${x.f}. Something on ${w.list} is smaller.`;
  }
  function whySum(x, v, exam) { // a wrong total for x
    const P = x.par, roads = x.p.slice(1).map((_, i, a) => { let y = x; for (let j = a.length - 1; j > i; j--) y = y.par; return y.c; }), paid = roads.length > 1 ? `${roads.join(' + ')} = ${x.g}` : `${x.g}`, end = exam ? `g is ${paid} and h is ${x.h}.` : `Paid is ${paid}, and ${x.n}’s guess is ${x.h}.`;
    if (P && v === P.f + x.c + x.h && P.h) return exam ? `That still has ${P.n}’s h of ${P.h} inside it. Drop it: ${end}` : `That still has ${P.n}’s guess of ${P.h} inside it. You’ve left ${P.n}, so its guess no longer counts. ${end}`;
    if (v === x.g) return exam ? `That’s only g. Add h(${x.n}) = ${x.h}.` : `That’s only what you’ve paid. Add ${x.n}’s guess, ${x.h}.`;
    if (v === x.c + x.h && x.g !== x.c) return exam ? `That counts only the last road. g is the whole way from the start: ${paid}.` : `That counts only the last road. You’ve paid for the whole way from the start: ${paid}.`;
    if (v === x.h) return exam ? `That’s only h. Add g, the cost so far: ${paid}.` : `That’s only the guess. Add what you’ve paid: ${paid}.`;
    return exam ? `${end} Add them.` : `${end} Add the two.`;
  }

  /* ---------- run the search yourself ----------
     look 'list' = plain words with the open list; look 'table' = the exam's table.
     from: how many rows are already done; sums(x,i): should the student work out this total? */
  function trace(G, o = {}) {
    const exam = o.look === 'table', R = run(G), rows = R.rows, w = words(exam);
    return { kind: 'trace', G, R, o, mount(host, ctx) {
      let i = o.from || 1, pending = [], asked = false, live = false;
      const say = el('p', { class: 'say', role: 'status' }), prompt = el('div'), area = el('div'), padBox = el('div'), end = el('div', { class: 'ask' });
      const tb = exam ? el('div', { class: 'tb' }, el('div', { class: 'tr th' }, el('span', {}, 'Expanded'), el('span', {}, 'Fringe afterwards'))) : null;
      if (exam) { host.append(tb, say, prompt, padBox, end); for (let j = 0; j < i; j++) addRow(j, true); }
      else host.append(say, prompt, padBox, area, end);
      const known = x => !pending.includes(x), last = () => rows[i - 1];
      const mapNow = extra => ctx.emit('map', { open: rows.slice(0, i).map(r => r.open.n), list: last().list.map(x => x.p), ...extra });
      const setSay = (t, bad) => { say.classList.toggle('no', !!bad); say.innerHTML = Study.rich(t || ''); };
      const setTurn = t => prompt.replaceChildren(t ? turn(t) : '');

      function item(x, fresh, mode) { // one entry on the fringe, in the table
        const sum = fresh ? el('i', {}, ` ${x.g}+${x.h}=${x.f}`) : el('i', {}, ` ${x.f}`);
        return el(mode === 'tap' ? 'button' : 'span', { class: 'it' + (fresh ? ' new' : ''), ...(mode === 'tap' ? { type: 'button' } : {}) }, x.p.join('-'), sum);
      }
      function why(j) {
        const r = rows[j], b = r.open, tie = r.before.filter(x => x.f === b.f && x.n !== b.n), gl = r.add.filter(x => G.goals.includes(x.n));
        if (!j) return `Start at ${b.n} and add its neighbours.`;
        return (tie.length ? `${and([b, ...tie].map(x => x.n))} tie at ${b.f}. Alphabetical order picks ${b.n}. ` : `${b.n} has the smallest f, ${b.f}. `) + (gl.length ? `${gl[0].n} joins the fringe, but it hasn’t been expanded, so keep going.` : `It isn’t the goal, so add its neighbours.`);
      }
      function addRow(j, solved) {
        const r = rows[j], old = r.list.filter(x => !r.add.includes(x)), fr = el('span', { class: 'fr' }, r.goal ? el('span', { class: 'stop' }, 'Goal, so stop.') : [old.map(x => item(x)), r.add.map(x => item(x, true))]);
        const row = el('div', { class: 'tr' }, el('span', { class: 'ex' }, el('b', {}, r.open.p.join('-')), `${r.open.g}+${r.open.h}=${r.open.f}`), fr, solved && o.explain ? el('span', { class: 'why' }, why(j)) : ''); row._fr = fr; tb.append(row); return row;
      }
      function list(mode, f) { // draws the current open list (or the table's last row) and returns its tappable parts
        const L = last().list, map = new Map();
        if (exam) { const r = last(), fr = tb.lastChild._fr; fr.replaceChildren(...L.map(x => { const fresh = r.add.includes(x); if (!known(x)) return el('span', { class: 'it new' + (x === pending[0] ? ' cur' : '') }, x.p.join('-') + ' ?'); const n = item(x, fresh, mode === 'pick' ? 'tap' : ''); map.set(x, n); return n; })); }
        else area.replaceChildren(el('div', { class: 'plans' }, el('div', { class: 'hd' }, el('span', {}, 'On the list'), el('span', {}, 'paid'), el('span'), el('span', {}, 'left'), el('span'), el('span', {}, 'total')), L.map(x => {
          const k = known(x);
          const n = el(mode === 'pick' ? 'button' : 'div', { class: 'plan', ...(mode === 'pick' ? { type: 'button' } : {}) }, route(x.p), el('span', {}, k ? String(x.g) : ''), el('span', { class: 'm' }, k ? '+' : ''), el('span', {}, k ? String(x.h) : ''), el('span', { class: 'm' }, k ? '=' : ''), el('span', { class: 'f' }, k ? String(x.f) : '?')); map.set(x, n); return n; })), el('p', { class: 'opened', style: 'margin-top:9px' }, 'Opened so far: ', el('b', {}, rows.slice(0, i).map(r => r.open.n).join(', '))));
        if (mode === 'pick') L.forEach(x => map.get(x).addEventListener('click', () => f(x, map.get(x))));
        return map;
      }
      function next() {
        if (pending.length) return askSum();
        const gl = last().add.find(x => G.goals.includes(x.n));
        if (o.askStop && gl && !asked && !rows[i].goal) return askStop(gl);
        askPick();
      }
      function askSum() {
        const x = pending[0], b = numBox(exam ? `f for ${x.p.join('-')}` : `Total for ${x.n}`); let miss = false; list('sum');
        prompt.replaceChildren(el('div', { class: 'askn' }, turn(exam ? `What is f for ${x.p.join('-')}?` : `What is ${x.n}’s total?`), b));
        const go = () => { if (!b.value) return b.focus(); const v = +b.value;
          if (v === x.f) { hook(padBox); padBox.replaceChildren(); pending.shift(); if (o.cards?.sum) miss || ctx.hit(o.cards.sum); setSay(exam ? `Right: ${x.g} + ${x.h} = ${x.f}.` : `Right: paid ${x.g}, plus about ${x.h} left, makes ${x.f}.`); next(); }
          else { if (!miss && o.cards?.sum) ctx.miss(o.cards.sum); miss = true; b.classList.add('no'); setSay(whySum(x, v, exam), true); b.select(); } };
        padBox.replaceChildren(pad10(b, go)); hook(padBox, { num: x.f, wrong: [x.g, x.h, x.f + 20], box: b, go, out: say }); if (live) { if (matchMedia('(hover:hover)').matches) b.focus({ preventScroll: true }); reveal(padBox); }
      }
      function askPick() {
        const best = rows[i].open, L = last().list; let miss = false; setTurn(exam ? 'Which node does A* expand next? Tap it in the last row.' : 'Which one does A* open next?');
        const found = list('pick', (x, node) => {
          if (x !== best) { if (!miss && o.cards?.pick) ctx.miss(o.cards.pick); miss = true; [...node.parentNode.children].forEach(c => c.classList.remove('no')); node.classList.add('no'); setSay(whyNot(x, best, L, exam), true); reveal(exam ? prompt : area); return; }
          if (!miss && o.cards?.pick) ctx.hit(o.cards.pick); hook(prompt);
          const r = rows[i], tie = L.some(y => y !== best && y.f === best.f); if (exam) list(''); i++; // the row just used becomes plain text
          if (r.goal) return finish();
          pending = r.add.filter(y => o.sums?.(y, i - 1)); if (exam) addRow(i - 1);
          const first = tie ? `${cap(name(best, L))} ties at ${best.f} and goes first.` : `${cap(name(best, L))} has the ${w.small}, ${best.f}.`, to = and(r.add.map(y => y.n)), again = r.add.filter(y => rows.slice(0, i - 1).some(q => q.open.n === y.n)).map(y => y.n);
          setSay(r.add.length ? `${first} ${exam ? `Add ${to}.` : `It leads to ${to}, so ${to} join${r.add.length > 1 ? '' : 's'} the list.`}${again.length ? ` ${and(again)} was ${w.opened} before, but this is a new route to it, and tree search keeps every route.` : ''}` : `${first} It’s a dead end, so nothing joins.`); mapNow(); next(); if (exam) reveal(tb);
        }); hook(prompt, { btns: L.map(x => found.get(x)), ok: L.indexOf(best), out: say }); if (exam && live) reveal(prompt);
      }
      function askStop(gl) {
        asked = true; const min = rows[i].open; list('stop'); setTurn(`${gl.n}, the goal, is now on ${w.list} at ${gl.f}. Is A* finished?`);
        const ans = ok => { hook(row); row.remove(); if (o.cards?.stop) (ok ? ctx.hit : ctx.miss)(o.cards.stop); setSay(`${ok ? 'Right.' : `Not yet. Stopping here would return ${gl.g}.`} ${min.n}’s ${w.f} is only ${min.f}, so a route through ${min.n} could still beat ${gl.g}. A* stops when it ${w.opens} ${gl.n}, not when ${gl.n} joins ${w.list}.`, !ok); next(); };
        const row = el('div', { class: 'keys' }, el('button', { type: 'button', class: 'key', on: { click: () => ans(false) } }, 'Yes, stop'), el('button', { type: 'button', class: 'key', on: { click: () => ans(true) } }, 'No, keep going')); hook(row, { btns: [...row.children], ok: 1, once: true }); padBox.replaceChildren(); (exam ? prompt : area).append(row); row.style.marginTop = '12px'; reveal(row);
      }
      function finish() {
        const r = rows[i - 1]; if (exam) addRow(i - 1); setSay(''); setTurn(''); area.replaceChildren(); ctx.emit('map', { open: R.order, path: R.path, list: r.list.map(x => x.p) });
        const rest = r.list.map(x => x.f), t = el('span', {}, `A* ${w.opened} ${r.open.n}, so it stops.`);
        end.replaceChildren(exam ? el('div', { class: 'fb ok' }, el('b', { class: 't' }, 'Finish with these three lines'), el('dl', { class: 'ans', style: 'margin-top:8px' }, answer(R))) : el('div', { class: 'fb ok' }, el('b', { class: 't' }, t, ' ', route(R.path), ` costs ${R.cost}.`), el('p', {}, rest.length ? `Everything still on the list has a total of ${Math.min(...rest)} or more, so nothing there can beat ${R.cost}.` : ''), o.end ? el('p', { html: o.end }) : ''));
        reveal(end); ctx.done();
      }
      pending = last().add.filter(x => o.sums?.(x, i - 1)); mapNow(); setSay(o.begin || ''); next(); live = true; // scroll only after the student has started
    } };
  }
  const answer = R => [['Order of expansion', R.order.join(', ')], ['Solution path', route(R.path)], ['Path cost', String(R.cost)]].map(([a, b]) => el('div', {}, el('dt', {}, a), el('dd', {}, b)));
  /* the whole run as the exam wants it */
  function table(G) {
    const R = run(G), tb = el('div', { class: 'tb' }, el('div', { class: 'tr th' }, el('span', {}, 'Expanded'), el('span', {}, 'Fringe afterwards')));
    R.rows.forEach(r => { const old = r.list.filter(x => !r.add.includes(x)); tb.append(el('div', { class: 'tr' }, el('span', { class: 'ex' }, el('b', {}, r.open.p.join('-')), `${r.open.g}+${r.open.h}=${r.open.f}`), el('span', { class: 'fr' }, r.goal ? el('span', { class: 'stop' }, 'Goal, so stop.') : [old.map(x => el('span', { class: 'it' }, x.p.join('-'), el('i', {}, ' ' + x.f))), r.add.map(x => el('span', { class: 'it new' }, x.p.join('-'), el('i', {}, ` ${x.g}+${x.h}=${x.f}`)))]))); });
    return el('div', { class: 'ask' }, tb, el('dl', { class: 'ans' }, answer(R)));
  }

  /* ---------- a whole question on paper, then check it here ---------- */
  function diagnose(G, got) { // got: {order:[], path:[], cost:n}
    const R = run(G), out = {}, eq = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]), sum = p => { let c = 0; for (let i = 1; i < p.length; i++) { const e = G.out(p[i - 1]).find(e => e.to === p[i]); if (!e) return [p[i - 1], p[i]]; c += e.c; } return c; };
    if (!eq(got.order, R.order)) {
      const k = R.order.findIndex((x, i) => x !== got.order[i]);
      if (k < 0) out.order = `A* stops as soon as it expands ${R.order.at(-1)}, so nothing comes after it.`;
      else if (!k) out.order = `Start with ${R.order[0]}.`;
      else { const r = R.rows[k], b = r.open, tie = r.before.filter(x => x.f === b.f && x.n !== b.n), all = r.before.slice().sort((x, y) => x.f - y.f || cmp(x.n, y.n)).map(x => `${x.n} ${x.f}`).join(', '); out.order = (got.order.length <= k ? (r.goal ? `The goal counts too. A* expands ${b.n} last, then stops.` : `It goes on after ${R.order[k - 1]}.`) : `Right up to ${R.order[k - 1]}. Then the fringe is ${all}.`) + (r.goal && got.order.length <= k ? '' : tie.length ? ` ${and([b, ...tie].map(x => x.n))} tie at ${b.f}, so alphabetical order picks ${b.n}.` : ` The smallest f is ${b.n}’s ${b.f}.`); }
    }
    const c = sum(got.path);
    if (!eq(got.path, R.path)) {
      const gr = run(G, 'h'), early = run(G, 'f', 'early'), pile = run(G, 'f', 'pile');
      if (Array.isArray(c)) out.path = `There’s no road from ${c[0]} to ${c[1]}.`;
      else if (got.path[0] !== G.start || !G.goals.includes(got.path.at(-1))) out.path = `The path has to run from ${G.start} all the way to ${G.goals.join(' or ')}.`;
      else if (early.path && eq(got.path, early.path)) out.path = `That’s the route you get by stopping when ${got.path.at(-1)} joins the fringe. Keep going until ${got.path.at(-1)} is expanded.`;
      else if (gr.path && eq(got.path, gr.path)) out.path = 'That’s greedy’s route. Check that every f has g in it, the cost paid from the start.';
      else if (pile.path && eq(got.path, pile.path)) out.path = 'That’s the route you get by adding every h along the way. Each f uses only the last node’s h.';
      else out.path = `That route costs ${c}. A* returns one that costs ${R.cost}.`;
    }
    if (got.cost !== R.cost) out.cost = !out.path ? `Add the road costs along the path: ${R.path.slice(1).map((n, i) => G.out(R.path[i]).find(e => e.to === n).c).join(' + ')} = ${R.cost}. h is never part of the cost.` : got.cost === c ? 'That’s the right cost for the path you gave, but a cheaper path exists.' : 'Fix the path first, then add its road costs.';
    return out;
  }
  function points(G) { // what to look for on the paper
    const t = run(G).rows.map(r => ({ b: r.open, tie: r.before.filter(x => x.f === r.open.f && x.n !== r.open.n) })).find(x => x.tie.length);
    return ['Each row shows g + h = f for every node you added.', t && `${and([t.b, ...t.tie].map(x => x.n))} tie at ${t.b.f}, and you say that ties are broken alphabetically.`, 'The order, the path and the cost stand on three separate lines.'].filter(Boolean);
  }
  /* by: 'astar' (tree search, the default), 'bfs', 'dfs', 'ucs' or 'greedy'. more: true offers new graphs. */
  function method(by = 'astar', o = {}) {
    if (by === 'astar') return { name: 'A* tree search', solve: run, explain: diagnose, table, points, fresh };
    const solve = G => steps(G, by, o), noun = { bfs: 'queue', dfs: 'stack' }[by] || 'fringe', h = by === 'greedy';
    return { name: NAME[by] + (o.tree ? ', as tree search' : ', opening each node once'), solve,
      explain(G, got) {
        const R = solve(G), out = {}, eq = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
        if (!eq(got.order, R.order)) {
          const k = R.order.findIndex((x, i) => x !== got.order[i]), r = R.rows[k], l = r && [r.x, ...r.before.filter(y => y !== r.x)];
          out.order = k < 0 ? `It stops as soon as it opens ${R.order.at(-1)}, so nothing comes after it.` : !k ? `Start with ${R.order[0]}.` : r.goal && got.order.length <= k ? `The goal counts too. It opens ${r.x.n} last, then stops.` : `Right up to ${R.order[k - 1]}. Then the ${noun} is ${R.listed(R.rows[k - 1].list)}. ${by === 'bfs' ? `${r.x.n} has waited longest.` : by === 'dfs' ? `${r.x.n} is on top.` : (() => { const v = y => h ? G.left[y.n] ?? 0 : y.g, tie = l.filter(y => y.n !== r.x.n && v(y) === v(r.x)); return tie.length ? `${and([r.x, ...tie].map(y => y.n))} tie at ${v(r.x)}, and alphabetical order picks ${r.x.n}.` : `The smallest is ${r.x.n}.`; })()}`;
        }
        let c = 0; for (let i = 1; i < got.path.length; i++) { const e = G.out(got.path[i - 1]).find(e => e.to === got.path[i]); if (!e) { c = [got.path[i - 1], got.path[i]]; break; } c += e.c; }
        if (!eq(got.path, R.path)) { const other = ['ucs', 'bfs', 'dfs', 'greedy'].find(k => k !== by && eq(got.path, steps(G, k, o).path || [])); out.path = Array.isArray(c) ? `There’s no road from ${c[0]} to ${c[1]}.` : got.path[0] !== G.start || !G.goals.includes(got.path.at(-1)) ? `The path has to run from ${G.start} all the way to ${G.goals.join(' or ')}.` : other ? `That’s the route ${NAME[other]} returns.` : 'It returns another route. Read it off your table: who put the goal there, and who put that one there?'; }
        if (got.cost !== R.cost) out.cost = out.path ? (got.cost === c ? 'That’s the right cost for the path you gave. Fix the path first.' : 'Fix the path first, then add its road costs.') : `Add the road costs along the path: ${R.path.slice(1).map((n, i) => G.out(R.path[i]).find(e => e.to === n).c).join(' + ')} = ${R.cost}.${h ? ' h is never part of the cost.' : ''}`;
        return out;
      },
      table(G) { const R = solve(G); return el('div', { class: 'ask' }, el('div', { class: 'tb' }, el('div', { class: 'tr th' }, el('span', {}, 'Opened'), el('span', {}, { bfs: 'Queue afterwards, front first', dfs: 'Stack afterwards, top first' }[by] || 'Fringe afterwards')), R.rows.map(r => el('div', { class: 'tr' }, el('span', { class: 'ex' }, el('b', {}, o.tree ? r.x.p.join('-') : r.x.n)), el('span', { class: 'fr' }, r.goal ? el('span', { class: 'stop' }, 'Goal, so stop.') : el('span', {}, R.listed(r.list)))))), el('dl', { class: 'ans' }, answer(R))); },
      points(G) { const R = solve(G), v = y => h ? G.left[y.n] ?? 0 : y.g, t = by === 'bfs' || by === 'dfs' ? null : R.rows.slice(1).map(r => ({ x: r.x, tie: r.before.filter(y => y.n !== r.x.n && v(y) === v(r.x)) })).find(r => r.tie.length); return [`Each row shows the ${noun} after the opened node is taken off.`, t && `${and([t.x, ...t.tie].map(y => y.n))} tie at ${v(t.x)}, and you say that ties are broken alphabetically.`, 'The order, the path and the cost stand on three separate lines.'].filter(Boolean); },
      fresh(seed) { // new numbers, and for the searches that ignore numbers new names for the places in the middle
        const r = rng(seed), d = (a, b) => a + Math.floor(r() * (b - a + 1)); let G;
        for (let t = 0; t < 3000; t++) {
          const mid = 'ABCDE'.split(''), names = by === 'bfs' || by === 'dfs' ? shuffle(mid, r) : mid, to = n => mid.includes(n) ? names[mid.indexOf(n)] : n, at = {}, left = { S: d(5, 9), G: 0 }; for (const n in SHAPE.at) { at[to(n)] = SHAPE.at[n]; if (mid.includes(n)) left[to(n)] = d(1, 8); }
          G = graph({ ...SHAPE, at, left, roads: SHAPE.roads.map(k => `${to(k[0])}>${to(k[2])} ${d(1, 9)}`).join(', ') }); const R = solve(G), ties = R.rows.slice(1).filter(q => q.before.some(y => y.n !== q.x.n && (h ? left[y.n] === left[q.x.n] : by === 'ucs' && y.g === q.x.g))).length, near = steps(G, by === 'ucs' ? 'bfs' : 'ucs', o);
          if (R.path && R.order.length >= 4 && R.order.length <= (o.tree ? 9 : 7) && ties <= 1 && near.path.join() !== R.path.join()) return G;
        }
        return G;
      } };
  }
  function paper(G0, o = {}) {
    const M = method(o.by, { tree: o.tree }), exact = { run: M.solve, diagnose: M.explain, table: M.table, points: M.points, fresh: M.fresh };
    return { kind: 'paper', G: G0, o, mount(host, ctx) {
      const { run, diagnose, table, points, fresh } = exact; let G = G0, n = 0, F, at, out;
      function begin() {
        F = { order: [], path: [], cost: '' }; at = 'order'; out = el('div', { class: 'ask' });
        const rows = [['order', 'Order'], ['path', 'Path'], ['cost', 'Cost']].map(([k, t]) => { const v = el('span', { class: 'v' }), x = el('button', { type: 'button', class: 'x', 'aria-label': 'Delete last from ' + t }, icon('del')), wrap = el('div', { class: 'field' }, el('span', {}, t), v, x), why = el('p', { class: 'why', hidden: true });
          wrap.setAttribute('role', 'group'); wrap.setAttribute('aria-label', t); wrap.tabIndex = 0; wrap.addEventListener('click', e => { if (locked) return; if (e.target.closest('.x')) back(k); at = k; paint(); }); wrap.addEventListener('focus', () => { if (!locked) { at = k; paint(); } }); return { k, v, wrap, why, x }; });
        const padBox = el('div'), hint = el('div'), check = el('button', { type: 'button', class: 'btn main', on: { click: mark } }, 'Check my answer'), show = el('button', { type: 'button', class: 'btn text', on: { click: full } }, 'Show the full answer'); let locked = false, tries = 0;
        const back = k => { if (k === 'cost') F.cost = F.cost.slice(0, -1); else F[k].pop(); clear(k); };
        const clear = k => { const r = rows.find(r => r.k === k); r.wrap.classList.remove('ok', 'no'); r.why.hidden = true; };
        const paint = () => { rows.forEach(r => { r.wrap.classList.toggle('at', !locked && r.k === at); r.v.replaceChildren(r.k === 'cost' ? F.cost : r.k === 'path' ? (F.path.length ? route(F.path) : '') : F.order.join(', ')); r.x.style.visibility = locked || !F[r.k].length ? 'hidden' : ''; });
          hint.replaceChildren(locked ? '' : turn(at === 'cost' ? 'Now the cost of the path.' : at === 'path' ? `Tap the solution path, from start to goal.` : `Tap the nodes on the map${matchMedia('(hover:hover)').matches ? ', or type their letters,' : ''} in the order you expanded them.`)); padBox.replaceChildren(!locked && at === 'cost' ? digits() : ''); };
        const digits = () => { const d = el('div', { class: 'pad', role: 'group', 'aria-label': 'Number pad' }, [1, 2, 3, 4, 5, 'del', 6, 7, 8, 9, 0].map(k => k === 'del' ? el('button', { type: 'button', 'aria-label': 'Delete', on: { click: () => { back('cost'); paint(); } } }, icon('del')) : el('button', { type: 'button', on: { click: () => { if (F.cost.length < 3) F.cost += k; clear('cost'); paint(); } } }, String(k)))); return d; };
        ctx.tapper = x => { if (locked || at === 'cost') return; const k = at; F[k].push(x); clear(k); if (G.goals.includes(x)) at = k === 'order' && !F.path.length ? 'path' : k === 'path' && !F.cost ? 'cost' : at; paint(); if (at === 'cost') reveal(padBox); };
        (ctx.sec || host).onkeydown = e => { if (locked || e.ctrlKey || e.metaKey) return; const x = G.names.find(n => n.toLowerCase() === e.key.toLowerCase()); if (at === 'cost' && /^\d$/.test(e.key) && F.cost.length < 3) { F.cost += e.key; clear('cost'); paint(); } else if (at !== 'cost' && x) ctx.tapper(x); else if (e.key === 'Backspace') { back(at); paint(); e.preventDefault(); } };
        function mark() {
          if (!F.path.length && !F.cost && !F.order.length) { out.replaceChildren(fb('wait', '', 'Work it out on paper first, then tap your answer in here.')); return; }
          const d = diagnose(G, { order: F.order, path: F.path, cost: F.cost === '' ? null : +F.cost }), bad = Object.keys(d).length; tries++;
          rows.forEach(r => { r.wrap.classList.toggle('no', !!d[r.k]); r.wrap.classList.toggle('ok', !d[r.k]); r.why.hidden = !d[r.k]; r.why.textContent = d[r.k] || ''; });
          if (!n && tries === 1 && o.card) (bad ? ctx.miss : ctx.hit)(o.card);
          if (!bad) { locked = true; hook(host); paint(); ctx.emit('map', { open: run(G).order, path: run(G).path, list: [] }); check.hidden = true; out.replaceChildren(fb('ok', 'All three are right.', tries > 1 ? '' : 'That’s a full answer, as long as the table on your paper backs it up.'), again()); ctx.done(); reveal(out); }
          else { out.replaceChildren(fb('no', bad === 3 ? 'Not yet. Start with the order.' : 'Some of it is right.', 'Fix the lines marked in red and check again, or look at the full answer.')); reveal(rows[0].wrap); }
        }
        function full() { locked = true; hook(host); paint(); check.hidden = show.hidden = true; ctx.emit('map', { open: run(G).order, path: run(G).path, list: [] }); out.replaceChildren(table(G), el('div', {}, el('h3', {}, 'Check your paper for these'), el('ul', { class: 'moves', style: 'margin-top:8px' }, points(G).map(p => el('li', { html: p })))), again()); ctx.done(); }
        const again = () => o.more ? el('button', { type: 'button', class: 'btn line', on: { click: () => { n++; G = fresh(ctx.key + n + Date.now()); ctx.emit('graph', G); const t = ctx.sec?.querySelector('.head .p'); if (t) t.textContent = `New numbers, same rules: ${M.name}, ties broken alphabetically. Do the whole table on paper first, then tap your answer in here.`; begin(); scrollTo({ top: 0 }); } } }, 'Give me another graph') : '';
        host.replaceChildren(hint, el('div', { class: 'fields' }, rows.map(r => [r.wrap, r.why])), padBox, el('div', { class: 'row' }, check, show), out); paint(); ctx.now?.set({ plain: true }); hook(host, { paper: () => { const R = run(G); return { right: { order: R.order.slice(), path: R.path.slice(), cost: String(R.cost) }, wrong: ['greedy', 'ucs', 'dfs', 'bfs'].map(k => steps(G, k)).map(r => ({ order: r.order.slice(), path: r.path.slice(), cost: String(r.cost) })) }; }, fill: a => { Object.assign(F, a); at = 'cost'; paint(); }, check, show });
      }
      setTimeout(() => { begin(); ctx.now?.tap(x => ctx.tapper(x)); });
    } };
  }
  /* a new practice graph: same shape, new numbers. Kept only if one route is cheapest and each common mistake gives a different route. */
  const SHAPE = { start: 'S', goal: 'G', size: [350, 268], at: { S: [27, 134], A: [96, 40], D: [96, 228], B: [175, 134], C: [254, 40], E: [254, 228], G: [323, 134] }, roads: ['S>A', 'S>D', 'A>B', 'A>C', 'B>C', 'D>B', 'B>E', 'D>E', 'C>G', 'E>G'] };
  function fresh(seed) {
    const r = rng(seed), d = (a, b) => a + Math.floor(r() * (b - a + 1));
    for (let t = 0; t < 4000; t++) {
      const cost = {}; SHAPE.roads.forEach(k => { cost[k] = d(1, 9); }); const true_ = { G: 0 };
      for (const n of ['E', 'C', 'B', 'D', 'A', 'S']) true_[n] = Math.min(...SHAPE.roads.filter(k => k[0] === n).map(k => cost[k] + true_[k[2]]));
      const left = { G: 0 }; for (const n of 'SABCDE') left[n] = Math.max(1, true_[n] - d(0, 4));
      const G = graph({ ...SHAPE, left, roads: SHAPE.roads.map(k => `${k} ${cost[k]}`).join(', ') }), R = run(G), same = p => p && p.join() === R.path.join(), every = []; (function walk(p, c) { const n = p.at(-1); if (n === 'G') return every.push(c); G.out(n).forEach(e => walk([...p, e.to], c + e.c)); })(['S'], 0);
      const ties = R.rows.filter(x => x.before.some(y => y !== x.open && y.f === x.open.f)).length;
      if (every.filter(c => c === R.cost).length === 1 && R.cost === Math.min(...every) && R.rows.length >= 5 && R.rows.length <= 7 && ties <= 1 && !same(run(G, 'h').path) && !same(run(G, 'f', 'early').path)) return G;
    }
    throw Error('No practice graph found');
  }

  /* ---------- find the one wrong number in someone's working ----------
     rows: [['S',[['C',3,3],['B',6,1]]],...]; a third number overrides a correct sum. wrong: 'row:item' */
  function spotTrace(o) {
    return { kind: 'spotTrace', o, mount(host, ctx) {
      const out = el('div'), key = ctx.key; let miss = false, over = false; const btns = [];
      const ul = el('ul', { class: 'work' }, el('li', { class: 'hd' }, el('span', {}, 'Opened'), el('span', {}, 'Joins the list')), o.rows.map(([n, items], i) => el('li', {}, el('span', { class: 'o' }, n), el('span', { class: 'a' }, items.length ? items.map(([m, g, h], j) => { const b = el('button', { type: 'button', on: { click: () => tap(b, i, j, m, g, h) } }, el('b', {}, m), ` ${g} + ${h} = ${g + h}`); btns.push(b); return b; }) : el('span', { class: 'note' }, 'stop')))));
      let k = 0; o.rows.forEach(([, items], i) => items.forEach((x, j) => { if (`${i}:${j}` === o.wrong) k = btns.length && o.rows.slice(0, i).reduce((a, r) => a + r[1].length, 0) + j; })); hook(ul, { btns, ok: k, out });
      host.append(turn(o.prompt), ul, el('p', { class: 'note', html: o.result }), out);
      function tap(b, i, j, m, g, h) {
        if (over) return; btns.forEach(x => x.classList.remove('no'));
        if (o.wrong === `${i}:${j}`) { over = true; hook(ul); b.classList.add('ok'); btns.forEach(x => { x.disabled = true; }); out.replaceChildren(fb('ok', o.head, o.why)); if (o.card && !miss) ctx.hit(o.card); ctx.done(); reveal(out); }
        else { if (!miss && o.card) ctx.miss(o.card); miss = true; b.classList.add('no', 'fine'); out.replaceChildren(fb('no', `${m} is right here.`, o.check[`${i}:${j}`] || `Paid ${g}, guess ${h}, so ${g + h}.`)); reveal(out); }
      }
    } };
  }

  /* ---------- turn one guess up until the search goes wrong ---------- */
  function tuneGuess(G0, node, o) {
    return { kind: 'tuneGuess', G: G0, node, o, mount(host, ctx) {
      let v = o.from, found = false; const best = run({ ...G0, left: { ...G0.left, [node]: 0 } }).cost, val = el('output', { 'aria-live': 'polite' }), rows = el('div', { class: 'plans' }), res = el('p', { class: 'res', role: 'status' }), out = el('div');
      const less = el('button', { type: 'button', 'aria-label': 'Lower the guess', on: { click: () => set(v - 1) } }, '−'), more = el('button', { type: 'button', 'aria-label': 'Raise the guess', on: { click: () => set(v + 1) } }, '+');
      host.append(turn(o.prompt), hook(el('div', { class: 'tune' }, el('div', { class: 'stepper' }, el('span', {}, `Guess at ${node}`), less, val, more), rows, res), { steppers: [{ less, more }], at: () => v }), out);
      function set(x) {
        v = Math.max(0, Math.min(o.max, x)); val.textContent = v; less.disabled = v === 0; more.disabled = v === o.max;
        const G = { ...G0, left: { ...G0.left, [node]: v } }, R = run(G), first = R.rows[1].open, bad = R.cost > best;
        rows.replaceChildren(el('div', { class: 'hd' }, el('span', {}, `After opening ${G.start}`), el('span', {}, 'paid'), el('span'), el('span', {}, 'left'), el('span'), el('span', {}, 'total')), ...R.rows[1].before.map(p => el('div', { class: 'plan' + (p === first ? bad ? ' no' : ' ok' : '') }, route(p.p), el('span', {}, String(p.g)), el('span', { class: 'm' }, '+'), el('span', {}, String(p.h)), el('span', { class: 'm' }, '='), el('span', { class: 'f' }, String(p.f)))));
        res.classList.toggle('no', bad); res.replaceChildren('A* returns ', route(R.path), ` for ${R.cost}. `, bad ? `The cheapest is ${best}.` : 'That’s the cheapest.'); ctx.emit('map', { plain: true, open: [], ...(bad ? { badPath: R.path } : { path: R.path }) }); ctx.emit('left', v);
        if (bad && !found) { found = true; out.replaceChildren(fb('ok', o.head, o.why), o.after ? o.after() : ''); if (o.card) ctx.hit(o.card); ctx.done(); reveal(out.firstChild); }
      }
      set(v);
    } };
  }

  /* ---------- review questions with new numbers every time ---------- */
  const three = r => shuffle(['P', 'Q', 'R', 'M', 'N', 'K', 'T'], r).slice(0, 3).sort();
  const nextCard = { point: 'A* expands the node with the smallest f = g + h', make(r) {
    const d = (a, b) => a + Math.floor(r() * (b - a + 1)); let a, u, g;
    do { a = [d(4, 7), d(3, 6)]; u = [d(1, 3), 0]; u[1] = a[0] + a[1] + d(1, 2) - u[0]; g = [0, d(0, 1)]; g[0] = a[0] + a[1] + d(1, 3) - g[1]; } while (u[0] >= a[0] || g[1] >= a[1] || g[0] <= a[0] || u[0] + u[1] === g[0] + g[1]);
    const N = three(r), parts = shuffle([['a', a], ['u', u], ['g', g]], r).map(([k, x], i) => ({ k, n: N[i], g: x[0], h: x[1], f: x[0] + x[1] })), of = k => parts.find(p => p.k === k), A = of('a');
    return { fixed: true, tiles: true, q: 'Three nodes are on the fringe. Which one does A* expand next?',
      options: parts.map(p => ({ t: `<b>${p.n}</b>g = ${p.g}<br>h = ${p.h}`, ok: p.k === 'a', why: p.k === 'a' ? `f is ${p.g} + ${p.h} = ${p.f}. The other two come to ${and(parts.filter(x => x !== p).map(x => String(x.f)))}.` : p.k === 'g' ? `${p.n} has the smallest h, so greedy would take it. Its f is ${p.g} + ${p.h} = ${p.f}. ${A.n}’s f is ${A.f}, which is smaller.` : `${p.n} has the smallest g, so uniform-cost would take it. Its f is ${p.g} + ${p.h} = ${p.f}. ${A.n}’s f is ${A.f}, which is smaller.` })) };
  } };
  const sumCard = { point: 'Build each total from what you’ve paid, plus only the last node’s guess', make(r) {
    const d = (a, b) => a + Math.floor(r() * (b - a + 1)), g = d(3, 9), hp = d(2, 5), c = d(2, 6), h = d(1, 4), [a, b] = three(r), x = { n: b, g: g + c, h, f: g + c + h, c, p: ['S', a, b], par: { n: a, g, h: hp, f: g + hp, c: g, p: ['S', a] } };
    return { q: `You’ve paid ${g} to reach ${a}, and h(${a}) = ${hp}. The road from ${a} to ${b} costs ${c}, and h(${b}) = ${h}. What is f(${b})?`, label: `f(${b}) =`, num: x.f, why: `g is ${g} + ${c} = ${x.g}, plus h(${b}) = ${h}. ${a}’s h isn’t used any more.`, wrong: v => whySum(x, v, true) };
  } };
  const stopCard = { point: 'A* stops when it expands the goal, not when the goal joins the fringe', make(r) {
    const d = (a, b) => a + Math.floor(r() * (b - a + 1)), G = d(9, 16), m = G - d(1, 2), [a] = three(r);
    return { q: `A* has just added the goal G to the fringe with f = ${G}. Node ${a} is waiting with f = ${m}. What happens next?`, options: [{ t: `A* expands ${a}`, ok: true, why: `${m} is smaller than ${G}, and a route through ${a} might cost less than ${G}. A* stops only when G itself is expanded.` }, { t: `A* stops and returns the route costing ${G}`, why: `G has only been added. ${a} is at ${m}, so a route through ${a} might still cost less than ${G}. A* stops when G is expanded.` }, { t: `A* throws G away, because ${G} is too much`, why: `Nothing is thrown away. G waits on the fringe, and A* expands ${a} first because ${m} is smaller.` }] };
  } };

  const paperCard = { point: 'Run A* on paper, from the first row to the cost', make: () => ({ part(host, done) {
    const subs = {}, ctx = { key: 'paper-review', on: (e, f) => (subs[e] = subs[e] || []).push(f), emit: (e, d) => (subs[e] || []).forEach(f => f(d)), hit() {}, miss() { ctx.bad = true; }, done() { if (!ctx.over) { ctx.over = true; done(!ctx.bad); } } };
    const G = fresh('review' + Date.now()), a = el('div'), b = el('div', { class: 'ask' }); host.append(el('p', { class: 'p' }, 'Run A* tree search on this graph, on paper. Then tap your answer in.'), a, b); map(G, { words: 'exam' }).mount(a, ctx); paper(G, { card: 'paper' }).mount(b, ctx);
  } }) };

  /* ---------- any search, one opened node at a time ----------
     steps(G, 'bfs'|'dfs'|'ucs'|'greedy'|'astar', {tree: true}) -> {frames, order, path, cost} ready for play({frames}).
     It never opens a node twice, unless tree: true. Ties are broken alphabetically. Show it with
     stack(map(G, {left: false}), cells({kind: 'queue', items: [G.start]})), or kind: 'stack' for dfs */
  function steps(G, by, o = {}) {
    const h = n => G.left[n] ?? 0, val = { ucs: x => x.g, greedy: x => h(x.n), astar: x => x.g + h(x.n) }[by], word = { bfs: 'queue', dfs: 'stack' }[by] || 'fringe', show = x => val ? `${x.n} ${val(x)}` : x.n; let list = [{ n: G.start, p: [G.start], g: 0 }], path = null, cost = null; const order = [], frames = [], rows = [];
    const next = () => by === 'bfs' ? list[0] : by === 'dfs' ? list.at(-1) : list.reduce((a, b) => val(b) < val(a) || (val(b) === val(a) && cmp(b.n, a.n) < 0) ? b : a);
    const why = (x, b) => by === 'bfs' ? `${b.n} has been in the queue longer than ${x.n}. The oldest goes first.` : by === 'dfs' ? `${b.n} was added after ${x.n}. The newest goes first.` : val(x) === val(b) ? `Both are at ${val(b)}. Ties go in alphabetical order, so ${b.n} is first.` : `${x.n} is at ${val(x)} and ${b.n} is at ${val(b)}. The smallest goes first.`;
    while (list.length && order.length < 40) {
      const x = next(); list = list.filter(y => y !== x); if (!o.tree && order.includes(x.n)) continue; order.push(x.n); const before = [x, ...list.filter(y => o.tree || !order.includes(y.n))];
      const goal = G.goals.includes(x.n), seen = m => o.tree ? x.p.includes(m) : order.includes(m) || (by === 'bfs' && list.some(y => y.n === m)), add = goal ? [] : G.out(x.n).filter(e => !seen(e.to)).map(e => ({ n: e.to, p: [...x.p, e.to], g: x.g + e.c }));
      list = list.concat(by === 'dfs' ? add.slice().reverse() : add); const live = () => list.filter(y => o.tree || !order.includes(y.n)); if (goal) { path = x.p; cost = x.g; }
      const left = goal ? list.filter(y => o.tree || !order.slice(0, -1).includes(y.n)) : live(), b = goal || !left.length ? null : (() => { list = left; return next(); })(), opts = []; if (b) left.forEach(y => { if (!opts.some(z => z.n === y.n)) opts.push(y); }); if (b) { const i = opts.findIndex(z => z.n === b.n); opts[i] = b; }
      const few = opts.length > 4 ? [b, ...opts.filter(z => z !== b).slice(0, 3)] : opts;
      frames.push({ set: { open: order.slice(), list: left.map(y => y.p), items: left.map(show), ...(goal ? { path } : {}) },
        say: goal ? `${x.n} is the goal, so the search stops.` : add.length ? `${x.n} is opened. ${and(add.map(y => y.n))} join${add.length > 1 ? '' : 's'} the ${word}.` : `${x.n} is opened, and nothing new joins.`,
        ask: b && few.length > 1 ? { q: 'Which node is opened next?', options: few.slice().sort((p, q) => cmp(p.n, q.n)).map(z => ({ t: z.n, ok: z === b, why: z === b ? '' : why(z, b) })) } : null });
      rows.push({ x, before, add, list: left, goal, best: b }); if (goal) break;
    }
    /* the table an exam wants, with gaps, ready for fill({...steps(G, 'ucs').table({given: 1}), end: '…'}) */
    const face = y => (o.tree ? y.p.join('-') : y.n) + (val ? ` ${val(y)}` : ''), listed = l => l.length ? (by === 'dfs' ? l.slice().reverse() : l).map(face).join(', ') : 'empty';
    const head = ['Opened', { bfs: 'Queue, front first', dfs: 'Stack, top first' }[by] || 'Fringe afterwards'];
    function table({ given = 1 } = {}) {
      const out = rows.map((r, i) => {
        const name = o.tree ? r.x.p.join('-') : r.x.n; if (r.goal) return [name, 'goal, so stop']; if (i < given) return [name, listed(r.list)];
        const right = listed(r.list), old = r.list.filter(y => !r.add.includes(y)), wrong = [], put = (t, why) => { if (t !== right && !wrong.some(w => w.t === t)) wrong.push({ t, why }); };
        if (old.length && r.add.length) put(listed(r.add), `${and(old.map(y => y.n))} ${old.length > 1 ? 'are' : 'is'} still waiting. Opening ${r.x.n} doesn’t throw away the others.`);
        if (r.add.length && val && by !== 'greedy' && r.x.g) put(listed(r.list.map(y => r.add.includes(y) ? { ...y, g: y.g - r.x.g } : y)), `That counts only the last road. ${r.x.n} was reached at ${r.x.g}, so add that.`);
        if (r.add.length && old.length && !val) put(listed(by === 'bfs' ? [...r.add, ...old] : [...r.add.slice().reverse(), ...old]), by === 'bfs' ? 'New places join at the back. The ones that were there go first.' : 'New places go on top. That’s why this search goes deep.');
        put(listed([r.x, ...r.list]), `${r.x.n} has been opened, so it leaves the ${word}.`); if (wrong.length < 2 && r.list.length > 1) put(listed(r.list.slice(1)), `${r.list[0].n} hasn’t been opened yet, so it stays.`);
        return [name, { q: `What’s ${by === 'bfs' ? 'in' : 'on'} the ${word} after ${name} is opened?`, options: [{ t: right, ok: true, why: '' }, ...wrong.slice(0, 2)] }];
      });
      if (!path) return { head, rows: out };
      const others = ['ucs', 'dfs', 'bfs', 'greedy'].filter(k => k !== by).map(k => [k, steps(G, k, { tree: o.tree }).path]).filter(([, p]) => p && p.join() !== path.join()), alt = []; others.forEach(([k, p]) => { if (!alt.some(a => a.t === p.join('-'))) alt.push({ t: p.join('-'), why: `That’s the route ${NAME[k]} returns.` }); });
      if (alt.length) out.push(['Path', { q: 'Which path does it return?', options: [{ t: path.join('-'), ok: true, why: '' }, ...alt.slice(0, 2)] }]); else out.push(['Path', path.join('-')]);
      const roads = path.slice(1).map((n, i) => G.out(path[i]).find(e => e.to === n).c), wrong = {}; if (roads.length !== cost) wrong[roads.length] = 'That’s the number of roads. Add up what they cost.'; if (roads.at(-1) !== cost) wrong[roads.at(-1)] = 'That’s only the last road.';
      out.push(['Cost', { num: cost, q: `What does ${path.join('-')} cost?`, wrong, else: 'Add the cost of every road on the path.', why: `${roads.join(' + ')} = ${cost}.` }]); return { head, rows: out };
    }
    return { frames, order, path, cost, rows, table, listed };
  }
  const NAME = { bfs: 'breadth-first search', dfs: 'depth-first search', ucs: 'uniform-cost search', greedy: 'greedy search', astar: 'A*' };

  /* a card: cards: {paper: onPaper('ucs')} brings the whole exercise back with a new graph */
  const onPaper = (by = 'astar', o = {}) => ({ point: `Run ${NAME[by]} on paper, from the first row to the cost`, make: () => ({ part(host, done) {
    const subs = {}, ctx = { key: 'paper-review', on: (e, f) => (subs[e] = subs[e] || []).push(f), emit: (e, d) => (subs[e] || []).forEach(f => f(d)), hit() {}, miss() { ctx.bad = true; }, done() { if (!ctx.over) { ctx.over = true; done(!ctx.bad); } } }, M = method(by, o), G = M.fresh('review' + Date.now()), a = el('div'), b = el('div', { class: 'ask' });
    host.append(el('p', { class: 'p' }, `Run ${M.name} on this graph, on paper. Break ties alphabetically. Then tap your answer in.`), a, b); map(G, { words: 'exam', left: by === 'astar' || by === 'greedy' ? undefined : false }).mount(a, ctx); paper(G, { ...o, by, card: 'paper' }).mount(b, ctx);
  } }) });

  return { graph, run, steps, method, onPaper, draw, map, peek, sumBars, flood, panel, duo, trace, traceTable: table, paper, diagnose, fresh, spotTrace, tuneGuess, nextCard, sumCard, stopCard, paperCard };
})();
