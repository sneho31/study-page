/* Study page kit, part 3: pictures. Each one lays itself out for the space it has and keeps its own labels apart.
   Put one in a step's `show`. An exercise in the same step changes it by sending a new state: {set:{...}}.
   Marks everywhere: 'on' (now), 'done', 'off' (faded), 'bad' (mistake), 'new' (just added). */
const Draw = (() => {
  'use strict';
  const { el, rich, plain, btn } = Study;
  const cx = document.createElement('canvas').getContext('2d');
  const wide = (t, f = '500 14px "Instrument Sans",sans-serif') => { cx.font = f; return cx.measureText(t).width; };
  const lines = (t, w, f) => { const out = ['']; for (const word of String(t).split(' ')) { const next = out.at(-1) ? out.at(-1) + ' ' + word : word; if (wide(next, f) <= w || !out.at(-1)) out[out.length - 1] = next; else out.push(word); } return out; };
  const T = (x, y, s, cls, a = 'middle') => el('text', { x, y, class: cls, 'text-anchor': a }, s);
  const tip = (x, y, a, s = 9, cls = 'tip') => el('path', { class: cls, d: `M${x} ${y}L${x - s * Math.cos(a - .42)} ${y - s * Math.sin(a - .42)}L${x - s * Math.cos(a + .42)} ${y - s * Math.sin(a + .42)}Z` });

  /* shared shell: keeps the state, repaints on a new state, a new width or late fonts */
  function live(kind, o, paint) {
    return { kind, o, mount(host, ctx) {
      const box = el('div', { class: 'pic ' + kind }); host.append(box); let st = { ...o }, before = {}, w = 0;
      const draw = () => { w = box.clientWidth; if (w) { paint(box, st, before, w); before = st; } };
      ctx.on('set', s => { if (s && s.for && s.for !== kind) return; const m = { ...st, ...s }; for (const k in s) if (s[k] && st[k] && typeof s[k] === 'object' && !Array.isArray(s[k]) && !Array.isArray(st[k]) && o.merge?.includes(k)) m[k] = { ...st[k], ...s[k] }; st = m; draw(); });
      new ResizeObserver(() => { if (box.clientWidth !== w) draw(); }).observe(box); document.fonts?.ready.then(() => { before = st; draw(); });
    } };
  }

  /* ---------- arrays, stacks, queues, memory ----------
     cells({rows:{list:[3,7,1]}, point:{list:{low:0,high:2}}, mark:{list:{1:'on'}}})  or  cells({items:[3,7,1], point:{low:0}, mark:{1:'on'}})
     kind:'stack' draws upwards with the top labelled; kind:'queue' labels front and back; index:false hides the numbers */
  function cells(o) {
    return live('cells', o, (box, s, was) => {
      const many = !!s.rows, rows = many ? s.rows : { '': s.items || [] }, of = (st, k, r) => (many ? st[k]?.[r] : st[k]) || {};
      const cw = Math.min(150, Math.max(52, ...Object.values(rows).flat().map(v => wide(plain(String(v ?? '')), '600 17px "Instrument Sans"') + 20))); box.style.setProperty('--cw', cw + 'px');
      box.replaceChildren(...Object.entries(rows).map(([name, items]) => {
        const mark = of(s, 'mark', name), old = of(was, 'mark', name), olds = (many ? was.rows?.[name] : was.items) || items, pts = {}; for (const [p, i] of Object.entries(of(s, 'point', name))) if (i != null) (pts[i] = pts[i] || []).push(p);
        const stack = s.kind === 'stack', q = s.kind === 'queue', n = items.length;
        const list = items.map((v, i) => el('div', { class: `c ${mark[i] || ''}${(mark[i] || '') !== (old[i] || '') || String(v) !== String(olds[i]) ? ' chg' : ''}` }, el('span', { class: 'v', html: v === '' || v == null ? '&nbsp;' : String(v) }), s.index === false || stack || q ? '' : el('span', { class: 'i' }, String(i + (s.first || 0))), el('span', { class: 'pt' }, (pts[i] || []).concat(stack && i === n - 1 ? ['top'] : q && i === 0 ? ['front'] : []).concat(q && i === n - 1 && n > 1 ? ['back'] : []).map(p => el('b', {}, p)))));
        const out = Object.keys(pts).filter(i => i >= n || i < 0).flatMap(i => pts[i]);
        return el('div', { class: 'cr' + (stack ? ' st' : '') + (n > 9 ? ' many' : '') }, name ? el('span', { class: 'nm', html: name }) : '', el('div', { class: 'cs', style: `--n:${Math.max(n, 1)}` }, n ? (stack ? list.reverse() : list) : el('span', { class: 'none' }, 'empty')), out.length ? el('span', { class: 'note' }, `${out.join(', ')} past the end`) : '');
      }), s.note ? el('p', { class: 'cap', html: s.note }) : '');
      box.setAttribute('role', 'img'); box.setAttribute('aria-label', Object.entries(rows).map(([k, v]) => `${plain(k)} ${v.join(', ')}`).join('. '));
    });
  }

  /* ---------- trees ----------
     tree({root:['8',['3',['1'],['6']],['10',null,['14']]], mark:{'3':'on'}, path:['8','3'], tags:{'3':'smaller'}}); null keeps an empty side
     same label twice? write 'id=label'. words on a branch: edge:{'3':'left'}. names for the levels: levels:['MAX','MIN'] */
  function tree(o) {
    return live('tree', o, (box, s, was, W0) => {
      const LV = s.levels ? Math.max(...s.levels.map(x => wide(x, '600 13px "Instrument Sans"'))) + 14 : 0, W = Math.min(W0, 460), nodes = [], links = [], id = t => t.includes('=') && t.indexOf('=') > 0 ? t.slice(0, t.indexOf('=')) : t, face = t => t.includes('=') && t.indexOf('=') > 0 ? t.slice(t.indexOf('=') + 1) : t; let leaf = 0, deep = 0;
      (function walk(t, d, up) { deep = Math.max(deep, d); const n = { t: face(String(t[0])), k: id(String(t[0])), d, up }, kids = t.slice(1).filter((k, i, a) => k || a.some(Boolean)); nodes.push(n); if (up) links.push([up, n]);
        const xs = kids.map(k => k ? walk(k, d + 1, n).x : leaf++ * 1 + .0); n.x = xs.length ? (xs[0] + xs.at(-1)) / 2 : leaf++; return n; })(s.root, 0, null);
      const longest = Math.max(...nodes.map(n => wide(n.t, '600 16px "Instrument Sans"'))), gap = (W - 8 - LV) / Math.max(leaf, 1), r = Math.max(13, Math.min(21, gap * .46, 21)), pill = longest > r * 1.7, vs = s.edge || s.tags ? 40 : 30, H = (deep + 1) * (r * 2 + vs) - vs + 8 + (s.tags ? 18 : 0), fs = Math.max(12, Math.min(16, r * .8)), X = n => 4 + LV + (n.x + .5) * gap, Y = n => r + 4 + n.d * (r * 2 + vs);
      const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': 'Tree: ' + nodes.map(n => n.up ? `${n.t} under ${n.up.t}` : `${n.t} at the top`).join(', ') }), on = s.path || [];
      links.forEach(([a, b]) => { const i = on.indexOf(b.k), hot = i > 0 && on[i - 1] === a.k, x1 = X(a), y1 = Y(a) + r, x2 = X(b), y2 = Y(b) - r, cut = s.cut?.includes(b.k); svg.append(el('path', { class: 'ln' + (hot ? ' hot' : cut ? ' bad' : s.mark?.[b.k] === 'off' ? ' off' : ''), d: `M${x1} ${y1}L${x2} ${y2}` })); if (cut) svg.append(el('path', { class: 'ln bad', d: `M${(x1 + x2) / 2 - 7} ${(y1 + y2) / 2 - 3}l14 6` })); if (s.edge?.[b.k]) svg.append(T(x1 + (x2 - x1) * .7, y1 + (y2 - y1) * .7 + 2, s.edge[b.k], 'eg')); });
      (s.levels || []).slice(0, deep + 1).forEach((t, d) => svg.append(T(2, r + 9 + d * (r * 2 + vs), t, 'lv', 'start')));
      nodes.forEach(n => { const m = s.mark?.[n.k] || '', room = Math.min(2 * X(n) - LV, 2 * (W - X(n)), ...nodes.filter(o => o !== n && o.d === n.d).map(o => Math.abs(X(o) - X(n)) - 6)), w = pill ? Math.max(r * 2 - 4, Math.min(room, wide(n.t, `600 ${fs}px "Instrument Sans"`) + 18)) : r * 2;
        svg.append(el('g', { class: `nd ${m}${m !== (was.mark?.[n.k] || '') ? ' chg' : ''}` }, el('rect', { x: X(n) - w / 2, y: Y(n) - r, width: w, height: r * 2, rx: pill ? 10 : r }), el('text', { x: X(n), y: Y(n) + .5, 'text-anchor': 'middle', style: `font-size:${fs}px` }, n.t)));
        if (s.tags?.[n.k] != null) svg.append(T(X(n), Y(n) + r + 15, String(s.tags[n.k]), 'tg')); });
      box.replaceChildren(svg, s.note ? el('p', { class: 'cap', html: s.note }) : '');
    });
  }

  /* ---------- boxes and arrows: processes, architecture, states, class links ----------
     flow({nodes:{a:'Idea', b:'Build|with a prototype'}, links:['a>b','b>c: ok','c>a: fails'], rows:[['a'],['b','c']], mark:{b:'on'}, hot:['a>b']})
     rows is optional: without it the order follows the arrows. "Name|small text|more" adds small lines under the name. */
  function flow(o) {
    const parse = l => { const m = l.match(/^\s*(\w+)\s*>\s*(\w+)\s*(?::\s*(.*))?$/); if (!m) throw Error('Arrow not understood: ' + l); return { a: m[1], b: m[2], t: m[3] || '', k: m[1] + '>' + m[2] }; };
    return live('flow', o, (box, s, was) => {
      const L = s.links.map(parse), ids = Object.keys(s.nodes); let rows = s.rows;
      if (!rows) { // layers from the arrows, ignoring the ones that go back
        const depth = {}, open = new Set(), back = new Set(), visit = n => { if (depth[n] != null) return; open.add(n); depth[n] = 0; L.filter(l => l.a === n).forEach(l => { if (open.has(l.b)) back.add(l); else visit(l.b); }); open.delete(n); };
        ids.forEach(visit); for (let k = 0; k < ids.length; k++) L.forEach(l => { if (!back.has(l) && depth[l.b] < depth[l.a] + 1) depth[l.b] = depth[l.a] + 1; });
        rows = []; ids.forEach(n => (rows[depth[n]] = rows[depth[n]] || []).push(n)); rows = rows.filter(Boolean);
        for (let k = 0; k < 4; k++) rows.forEach((r, i) => { if (!i) return; const up = rows[i - 1], pos = n => { const p = L.filter(l => l.b === n && up.includes(l.a)).map(l => up.indexOf(l.a)); return p.length ? p.reduce((a, b) => a + b, 0) / p.length : r.indexOf(n); }; r.sort((a, b) => pos(a) - pos(b)); });
      }
      const at = {}; rows.forEach((r, i) => r.forEach(n => { at[n] = i; })); const missing = ids.filter(n => at[n] == null); if (missing.length) throw Error('Not in rows: ' + missing.join(', '));
      /* arrows between neighbouring rows run straight down; the rest use lanes at the sides, short ones inside long ones */
      const self = L.filter(l => l.a === l.b), nextTo = l => at[l.a] === at[l.b] && Math.abs(rows[at[l.a]].indexOf(l.a) - rows[at[l.a]].indexOf(l.b)) === 1, blocks = (n, left) => { const r = rows[at[n]], i = r.indexOf(n); return left ? i : r.length - 1 - i; }, lanes = { l: [], r: [] };
      L.filter(l => l.a !== l.b && at[l.b] !== at[l.a] + 1 && !nextTo(l)).sort((p, q) => Math.abs(at[p.a] - at[p.b]) - Math.abs(at[q.a] - at[q.b])).forEach(l => { const up = at[l.b] <= at[l.a], cost = left => (blocks(l.a, left) + blocks(l.b, left)) * 4 + lanes[left ? 'l' : 'r'].length + (left === up ? 0 : .5); lanes[l.lane = cost(true) <= cost(false) ? 'l' : 'r'].push(l); });
      const node = n => { const [a, ...b] = String(s.nodes[n]).split('|'), m = s.mark?.[n] || ''; return el('div', { class: `fn ${m}${m !== (was.mark?.[n] || '') ? ' chg' : ''}`, 'data-n': n }, el('b', { html: a }), b.map(x => el('span', { html: x }))); };
      const svg = el('svg', { 'aria-hidden': 'true' }), tags = el('div', { class: 'ft' }), F0 = '500 13.5px "Instrument Sans"', side = {}; self.forEach(l => { side[l.k] = !blocks(l.a, true) && (blocks(l.a, false) || lanes.l.filter(q => at[q.a] <= at[l.a] && at[q.b] >= at[l.a] || at[q.b] <= at[l.a] && at[q.a] >= at[l.a]).length < lanes.r.filter(q => at[q.a] <= at[l.a] && at[q.b] >= at[l.a] || at[q.b] <= at[l.a] && at[q.a] >= at[l.a]).length) ? 'l' : 'r'; });
      const loopPad = d => Math.max(0, ...self.filter(l => side[l.k] === d).map(l => 34 + Math.min(110, wide(l.t, F0)))), gapOf = r => { const w = Math.max(0, ...L.filter(l => nextTo(l) && r.includes(l.a)).map(l => l.t ? Math.min(110, wide(l.t, F0)) + 30 : 34)); const lw = n => Math.max(0, ...L.filter(l => l.b === n && l.t && at[l.a] === at[n] - 1).map(l => Math.min(110, wide(l.t, F0)) + 12)), nw = n => Math.min(190, Math.max(66, wide(plain(String(s.nodes[n]).split('|')[0]), '600 15px "Instrument Sans"') + 29)), g = Math.max(w, 0, ...r.slice(1).map((n, i) => lw(n) && lw(r[i]) ? (lw(n) + lw(r[i]) - nw(n) - nw(r[i])) / 2 + 4 : 0)); return g > 22 ? `gap:${g}px;` : ''; }, pad = (k, d) => Math.max(loopPad(d), k.length ? 20 + 14 * (k.length - 1) + Math.min(56, Math.max(0, ...k.map((l, i) => wide(l.t, '500 13.5px "Instrument Sans"') / 2 + 5 - 14 * (k.length - 1 - i)))) : 0);
      const wrap = el('div', { class: 'fw', style: `padding:${lanes.l.concat(lanes.r).some(l => at[l.b] === 0 && blocks(l.b, l.lane === 'l')) ? 20 : 2}px ${pad(lanes.r, 'r')}px 2px ${pad(lanes.l, 'l')}px` }, svg, rows.map((r, i) => el('div', { class: 'fr', style: gapOf(r) + (i ? `margin-top:${L.some(l => l.t && at[l.a] === i - 1 && at[l.b] === i) ? 56 : 34}px` : '') }, r.map(node))), tags);
      box.replaceChildren(wrap, s.note ? el('p', { class: 'cap', html: s.note }) : ''); box.setAttribute('role', 'img'); box.setAttribute('aria-label', L.map(l => `${plain(String(s.nodes[l.a]).split('|')[0])} to ${plain(String(s.nodes[l.b]).split('|')[0])}${l.t ? ` (${plain(l.t)})` : ''}`).join('. '));
      const W = wrap.getBoundingClientRect(); if (!W.width) return; svg.setAttribute('viewBox', `0 0 ${W.width} ${W.height}`);
      const R = {}; wrap.querySelectorAll('.fn').forEach(n => { const r = n.getBoundingClientRect(); R[n.dataset.n] = { l: r.left - W.left, r: r.right - W.left, t: r.top - W.top, b: r.bottom - W.top, x: (r.left + r.right) / 2 - W.left, y: (r.top + r.bottom) / 2 - W.top }; });
      const vert = [], later = [], taken = [], outs = {}, ins = {}; const put = (l, spots, hot) => { const w = Math.min(120, wide(l.t, F0) + 10), h = wide(l.t, F0) > 110 ? 18 : 10; let best = null; spots.forEach(([x, y], i) => { const b = [x - w / 2, y - h, x + w / 2, y + h]; let bad = i * .4; Object.values(R).forEach(r => { if (b[0] < r.r + 2 && b[2] > r.l - 2 && b[1] < r.b + 1 && b[3] > r.t - 1) bad += 20; }); taken.forEach(t => { if (b[0] < t[2] + 3 && b[2] > t[0] - 3 && b[1] < t[3] && b[3] > t[1]) bad += 25; }); if (!best || bad < best.bad) best = { x, y, bad, b }; }); taken.push(best.b); tags.append(el('span', { class: 'fl' + hot, style: `left:${best.x}px;top:${best.y}px`, html: l.t })); };
      L.forEach(l => { if (at[l.b] === at[l.a] + 1) { (outs[l.a] = outs[l.a] || []).push(l); (ins[l.b] = ins[l.b] || []).push(l); } });
      const slot = (set, l, r, other) => { const a = set.slice().sort((p, q) => R[other(p)].x - R[other(q)].x), i = a.indexOf(l), w = Math.min(26, (r.r - r.l - 24) / Math.max(1, a.length - 1 || 1)); return r.x + (i - (a.length - 1) / 2) * w; };
      L.forEach(l => {
        const A = R[l.a], B = R[l.b], spots = [], hot = s.hot?.includes(l.k) ? ' hot' : s.bad?.includes(l.k) ? ' bad' : s.dim?.includes(l.k) ? ' off' : ''; let d, end, ang;
        if (at[l.b] === at[l.a] + 1) { const x1 = slot(outs[l.a], l, A, q => q.b), x2 = slot(ins[l.b], l, B, q => q.a), y1 = A.b, y2 = B.t - 2, m = (y1 + y2) / 2; d = Math.abs(x1 - x2) < 3 ? `M${x1} ${y1}V${y2 - 7}` : `M${x1} ${y1}C${x1} ${m} ${x2} ${m} ${x2} ${y2 - 7}`; end = [x2, y2]; ang = Math.PI / 2; const many = k => k.filter(q => q.t).length > 1; for (const t of many(outs[l.a]) ? [.66, .56, .74, .46, .3] : many(ins[l.b]) ? [.34, .44, .26, .54] : [.46, .3, .6, .2, .72]) { const u = 1 - t; spots.push([u * u * u * x1 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x2, y1 + (y2 - 7 - y1) * (3 * u * u * t * .5 + 3 * u * t * t * .5 + t * t * t)]); } }
        else if (l.a === l.b) { const left = side[l.k] === 'l', x = left ? A.l : A.r, k = left ? -1 : 1; d = `M${x} ${A.y - 9}C${x + k * 34} ${A.y - 20} ${x + k * 34} ${A.y + 20} ${x + k * 8} ${A.y + 10}`; end = [x + k * 2, A.y + 8]; ang = left ? .35 : Math.PI - .35; if (l.t) spots.push([x + k * (32 + Math.min(110, wide(l.t, F0)) / 2), A.y]); }
        else if (nextTo(l)) { const back = B.x < A.x, two = L.some(q => q.a === l.b && q.b === l.a), x1 = back ? A.l : A.r, x2 = back ? B.r + 2 : B.l - 2, y = A.y + (two ? (back ? 9 : -9) : 0), h = wide(l.t, F0) > 110 ? 20 : 12; d = `M${x1} ${y}H${x2 + (back ? 7 : -7)}`; end = [x2, y]; ang = back ? Math.PI : 0; spots.push([(x1 + x2) / 2, two && back ? y + h : y - h]); }
        else {
          const left = l.lane === 'l', i = lanes[l.lane].indexOf(l), all = Object.values(R), x = left ? Math.min(...all.map(r => r.l)) - 14 - i * 14 : Math.max(...all.map(r => r.r)) + 14 + i * 14, dx = left ? -1 : 1, q = 8, outA = !blocks(l.a, left), inB = !blocks(l.b, left), pts = [];
          if (outA) pts.push([left ? A.l : A.r, A.y]); else pts.push([A.x + dx * 12, A.b], [A.x + dx * 12, A.b + 13]);
          pts.push([x, pts.at(-1)[1]]); const yb = inB ? B.y + (at[l.a] === at[l.b] ? 9 : 0) : B.t - 13; pts.push([x, yb]); if (inB) pts.push([left ? B.l - 9 : B.r + 9, yb]); else pts.push([B.x + dx * 12, yb], [B.x + dx * 12, B.t - 9]);
          d = `M${pts[0]}`; for (let k = 1; k < pts.length - 1; k++) { const [p0, p1, p2] = [pts[k - 1], pts[k], pts[k + 1]], cut = (u, v) => { const len = Math.hypot(u[0] - v[0], u[1] - v[1]) || 1, m = Math.min(q, len / 2); return [v[0] + (u[0] - v[0]) / len * m, v[1] + (u[1] - v[1]) / len * m]; }; d += `L${cut(p0, p1)}Q${p1} ${cut(p2, p1)}`; } d += `L${pts.at(-1)}`;
          end = inB ? [left ? B.l - 2 : B.r + 2, yb] : [B.x + dx * 12, B.t - 2]; ang = inB ? (left ? 0 : Math.PI) : Math.PI / 2; vert.push([x, Math.min(pts.at(-2)[1], yb, A.y), Math.max(A.y, yb), l]); later.push([l, x, Math.min(A.y, yb), Math.max(A.y, yb), hot]);
        }
        svg.append(el('path', { class: 'ln' + hot, d }), tip(end[0], end[1], ang, 9, 'tip' + hot)); if (l.t && spots.length) put(l, spots, hot);
      });
      /* a lane's label goes where it touches no box, no other lane and no other label */
      later.forEach(([l, x, y1, y2, hot]) => { if (!l.t) return; const w = Math.min(120, wide(l.t, '500 13.5px "Instrument Sans"') + 10), h = wide(l.t, '500 13.5px "Instrument Sans"') > 110 ? 19 : 10; let best = null; for (let k = 0; k <= 24; k++) { const y = y1 + 12 + (y2 - y1 - 24) * k / 24, b = [x - w / 2, y - h, x + w / 2, y + h]; let bad = Math.abs(k - 12) / 40; Object.values(R).forEach(r => { if (b[0] < r.r + 3 && b[2] > r.l - 3 && b[1] < r.b + 2 && b[3] > r.t - 2) bad += 20; }); vert.forEach(v => { if (v[3] !== l && v[0] > b[0] - 2 && v[0] < b[2] + 2 && v[1] < b[3] && v[2] > b[1]) bad += 12; }); later.forEach(o => { if (o[0] !== l) [o[2], o[3]].forEach(yy => { if (yy > b[1] - 3 && yy < b[3] + 3) bad += 9; }); }); taken.forEach(t => { if (b[0] < t[2] && b[2] > t[0] && b[1] < t[3] && b[3] > t[1]) bad += 20; }); if (!best || bad < best.bad) best = { y, bad, b }; } taken.push(best.b); tags.append(el('span', { class: 'fl' + hot, style: `left:${x}px;top:${best.y}px`, html: l.t })); });
    });
  }
  /* a cycle: ring({nodes:['Plan','Do','Check','Act'], center:'2 weeks', mark:{0:'on'}}) */
  function ring(o) {
    return live('ring', o, (box, s, was, W0) => {
      const n = s.nodes.length, W = Math.min(W0, 440), H = Math.max(230, 62 * Math.ceil(n / 2) + 90), svg = el('svg', { viewBox: `0 0 ${W} ${H}`, 'aria-hidden': 'true' }), rx = W / 2 - 66, ry = H / 2 - 30, pos = i => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return [W / 2 + rx * Math.cos(a), H / 2 + ry * Math.sin(a)]; };
      const boxes = s.nodes.map((t, i) => { const [a, b] = String(t).split('|'), [x, y] = pos(i), m = s.mark?.[i] || ''; return el('div', { class: `fn ${m}${m !== (was.mark?.[i] || '') ? ' chg' : ''}`, style: `position:absolute;left:${x}px;top:${y}px;transform:translate(-50%,-50%);max-width:128px` }, el('b', { html: a }), b ? el('span', { html: b }) : ''); });
      const wrap = el('div', { class: 'rw', style: `width:${W}px;height:${H}px` }, svg, boxes, s.center ? el('p', { class: 'rc', html: s.center }) : ''); box.replaceChildren(wrap, s.note ? el('p', { class: 'cap', html: s.note }) : '');
      box.setAttribute('role', 'img'); box.setAttribute('aria-label', 'Cycle: ' + s.nodes.map(t => plain(String(t).split('|')[0])).join(', then ') + ', then back to the start');
      const o0 = wrap.getBoundingClientRect(), R = boxes.map(b => { const r = b.getBoundingClientRect(); return [r.left - o0.left - 4, r.top - o0.top - 4, r.right - o0.left + 4, r.bottom - o0.top + 4]; }), inside = (p, r) => p[0] > r[0] && p[0] < r[2] && p[1] > r[1] && p[1] < r[3];
      for (let i = 0; i < n; i++) { const j = (i + 1) % n, pts = []; for (let k = 0; k <= 80; k++) { const a = -Math.PI / 2 + (i + k / 80) * 2 * Math.PI / n, p = [W / 2 + rx * Math.cos(a), H / 2 + ry * Math.sin(a)]; if (!inside(p, R[i]) && !inside(p, R[j])) pts.push(p); } if (pts.length < 3) continue; const e = pts.at(-1), q = pts.at(-3), a = Math.atan2(e[1] - q[1], e[0] - q[0]); svg.append(el('path', { class: 'ln', d: 'M' + pts.slice(0, -1).map(p => p.map(v => v.toFixed(1))).join('L') }), tip(e[0], e[1], a)); }
    });
  }

  /* ---------- who sends what, in order ----------
     sequence({who:['Client','Server'], msgs:[{from:0,to:1,t:'SYN'},{at:1,t:'opens a slot'},{from:1,to:0,t:'SYN-ACK',lost:true}], upto:2, now:1}) */
  function sequence(o) {
    return live('sequence', o, (box, s, was, W0) => {
      const W = Math.min(W0, 480), n = s.who.length, F = '600 14.5px "Instrument Sans"', names = s.who.map(w => lines(w, W / n - 16, F)), m = Math.max(34, ...names.map(l => Math.max(...l.map(x => wide(x, F))) / 2 + 9)), X = i => n === 1 ? W / 2 : m + i * (W - 2 * m) / (n - 1), top = Math.max(...names.map(l => l.length)) * 18 + 14; let y = top + 16; const g = [];
      const upto = s.upto ?? s.msgs.length;
      s.msgs.forEach((q, i) => { const cls = i >= upto ? ' hid' : i === s.now ? ' now' : '', f = '500 13.5px "Instrument Sans"';
        if (q.at != null) { const [a, b] = [].concat(q.at, q.at).slice(0, 2), w0 = Math.min(W - 6, Math.max(110, Math.abs(X(b) - X(a)) + 70)), ls = lines(q.t, w0 - 18, f), w = Math.min(w0, Math.max(...ls.map(l => wide(l, f))) + 20), c = Math.max(w / 2 + 2, Math.min(W - w / 2 - 2, (X(a) + X(b)) / 2)), h = ls.length * 17 + 12; g.push(el('g', { class: 'nt' + cls + (q.bad ? ' bad' : '') }, el('rect', { x: c - w / 2, y, width: w, height: h, rx: 8 }), ls.map((l, k) => T(c, y + 18.5 + k * 17, l, '')))); y += h + 16; return; }
        const a = X(q.from), b = X(q.to), d = Math.sign(b - a), ls = lines(q.t, Math.abs(b - a) - 18, f), h = ls.length * 17, ay = y + h + 7, end = q.lost ? a + (b - a) * .62 : b - d * 3;
        g.push(el('g', { class: 'ms' + cls + (q.lost || q.bad ? ' bad' : '') }, ls.map((l, k) => T((a + b) / 2, y + 12 + k * 17, l, '')), el('path', { class: 'ln' + (q.dash ? ' dash' : ''), d: `M${a} ${ay}H${end - d * (q.lost ? 0 : 7)}` }), q.lost ? el('path', { class: 'ln', d: `M${end - 6} ${ay - 6}l12 12m0-12-12 12` }) : tip(end, ay, d > 0 ? 0 : Math.PI))); y = ay + 18; });
      const svg = el('svg', { viewBox: `0 0 ${W} ${y}`, role: 'img', 'aria-label': s.msgs.slice(0, upto).map(q => q.at != null ? q.t : `${s.who[q.from]} to ${s.who[q.to]}: ${q.t}${q.lost ? ', lost' : ''}`).map(plain).join('. ') });
      s.who.forEach((w, i) => { const wd = Math.max(...names[i].map(x => wide(x, F))) + 18; svg.append(el('path', { class: 'lane', d: `M${X(i)} ${top}V${y - 2}` }), el('g', { class: 'hd' }, el('rect', { x: X(i) - wd / 2, y: 1, width: wd, height: top - 4, rx: 9 }), names[i].map((l, k) => T(X(i), 20 + k * 18, l, '')))); });
      svg.append(...g); box.replaceChildren(svg, s.note ? el('p', { class: 'cap', html: s.note }) : '');
    });
  }

  /* ---------- lines and curves on axes ----------
     plot({x:{to:100,name:'Quantity'}, y:{to:20,name:'Price'}, curves:[{name:'Demand', pts:[[0,20],[100,0]]}, {name:'f', of:x=>x*x, kind:'soft'}],
           dots:[{x:50,y:10,t:'Balance',guide:true}], areas:[{pts:[[0,0],[50,0],[50,10]],t:'Revenue'}]}) kinds: '' main, 'soft', 'bad', 'dash' */
  function plot(o) {
    return live('plot', o, (box, s, was, W0) => {
      const W = Math.min(W0, 480), H = s.h || Math.round(W * .74), x0 = s.x.from || 0, y0 = s.y.from || 0, step = (a, b) => { const r = (b - a) / 4, p = 10 ** Math.floor(Math.log10(r)), q = r / p; return (q < 1.5 ? 1 : q < 3.5 ? 2 : q < 7.5 ? 5 : 10) * p; }, f = v => String(+v.toFixed(6)).replace('-', '−');
      const ticks = a => { if (a.ticks) return a.ticks; const t = a.step || step(a.from || 0, a.to), r = []; for (let v = Math.ceil((a.from || 0) / t) * t; v <= a.to + 1e-9; v += t) r.push(+v.toFixed(9)); return r; }, F = '500 13px "Instrument Sans"', tx = ticks(s.x), ty = ticks(s.y), L = Math.max(26, ...ty.map(v => wide(f(v), F) + 12)), B = 42, top = s.y.name ? 26 : 12, right = 14;
      const X = v => L + (v - x0) / (s.x.to - x0) * (W - L - right), Y = v => H - B - (v - y0) / (s.y.to - y0) * (H - B - top), svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': s.alt || `Graph of ${plain(s.y.name || 'y')} against ${plain(s.x.name || 'x')}. ${(s.curves || []).map(c => c.name).filter(Boolean).join(', ')}` }), segs = [], taken = [];
      if (!s.x.hide) tx.forEach(v => { svg.append(el('path', { class: 'gr', d: `M${X(v)} ${top}V${H - B}` }), T(X(v), H - B + 17, f(v), 'tk')); }); if (!s.y.hide) ty.forEach(v => { svg.append(el('path', { class: 'gr', d: `M${L} ${Y(v)}H${W - right}` }), T(L - 7, Y(v) + 4.5, f(v), 'tk', 'end')); });
      (s.areas || []).forEach(a => { svg.append(el('path', { class: 'ar2 ' + (a.kind || ''), d: 'M' + a.pts.map(p => `${X(p[0])} ${Y(p[1])}`).join('L') + 'Z' })); if (a.t) { const c = a.pts.reduce((q, p) => [q[0] + p[0] / a.pts.length, q[1] + p[1] / a.pts.length], [0, 0]); svg.append(T(X(c[0]), Y(c[1]) + 4, a.t, 'at')); taken.push([X(c[0]) - wide(a.t, F) / 2, Y(c[1]) - 9, X(c[0]) + wide(a.t, F) / 2, Y(c[1]) + 8]); } });
      svg.append(el('path', { class: 'ax', d: `M${L} ${top - 4}V${H - B}H${W - right + 4}` }), s.x.name ? T((L + W - right) / 2, H - 6, s.x.name, 'an') : '', s.y.name ? T(4, 13, s.y.name, 'an', 'start') : '');
      if (s.y.name) taken.push([0, 0, 4 + wide(plain(s.y.name), '600 13px "Instrument Sans"'), 15]);
      const curves = (s.curves || []).map(c => { let pts = c.pts; if (!pts) { pts = []; const a = c.from ?? x0, b = c.to ?? s.x.to; for (let i = 0; i <= 80; i++) { const x = a + (b - a) * i / 80, y = c.of(x); if (Number.isFinite(y) && y >= y0 - 1e-9 && y <= s.y.to + 1e-9) pts.push([x, y]); } } const P = pts.map(p => [X(p[0]), Y(p[1])]); for (let i = 1; i < P.length; i++) segs.push([P[i - 1], P[i], c]); if (P.length > 1) svg.append(el('path', { class: 'cv ' + (c.kind || ''), d: 'M' + P.map(p => p.map(v => v.toFixed(1)).join(' ')).join('L') })); return { c, P }; });
      const near = (b, own, dot) => { let k = 0; for (const [p, q, c] of segs) { const n = Math.max(4, Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 8)); let hit = 0; for (let i = 0; i <= n; i++) { const x = p[0] + (q[0] - p[0]) * i / n, y = p[1] + (q[1] - p[1]) * i / n; if (x > b[0] - 2 && x < b[2] + 2 && y > b[1] - 1 && y < b[3] + 1) hit += c === own ? 5 : 12; } k += Math.min(hit, c === own ? 25 : 48); } for (const t of taken) if (t !== dot && b[0] < t[2] + 4 && t[0] - 4 < b[2] && b[1] < t[3] + 2 && t[1] - 2 < b[3]) k += 200; if (b[0] < 2 || b[2] > W - 1 || b[1] < 0) k += 900; if (b[0] < L + 2 || b[1] < 14 || b[3] > H - B - 2) k += 60; return k; };
      const label = (x, y, t, cls, dot, gap = 9) => { const w = wide(t, '600 14px "Instrument Sans"'); let best = null; for (const [dx, dy, a] of [[gap, -10, 0], [-gap, -10, 1], [gap, 16, 0], [-gap, 16, 1], [0, -15, .5], [0, 24, .5], [gap + 4, 4, 0], [-gap - 4, 4, 1], [gap, -26, 0], [-gap, -26, 1], [gap, 32, 0], [-gap, 32, 1]]) { const l = x + dx - w * a, b = [l, y + dy - 12, l + w, y + dy + 4], k = near(b, null, dot) + Math.hypot(dx, dy) / 40; if (!best || k < best.k) best = { b, k }; } taken.push(best.b); svg.append(T(best.b[0], best.b[3] - 4, t, cls, 'start')); };
      (s.dots || []).forEach(d => { if (d.guide) svg.append(el('path', { class: 'gd', d: `M${L} ${Y(d.y)}H${X(d.x)}V${H - B}` })); });
      const spots = (s.dots || []).map(d => { svg.append(el('circle', { class: 'dt ' + (d.kind || ''), cx: X(d.x), cy: Y(d.y), r: 5.5 })); const r = [X(d.x) - 7, Y(d.y) - 7, X(d.x) + 7, Y(d.y) + 7]; taken.push(r); return r; });
      curves.forEach(({ c, P }) => { if (!c.name || !P.length) return; let best = null; for (const t of c.nameAt != null ? [c.nameAt] : [.96, .86, .74, .12, .24, .6, .45]) { const p = P[Math.min(P.length - 1, Math.round(t * (P.length - 1)))], w = wide(c.name, '600 14px "Instrument Sans"'), q = P.length < 4 ? [P[0][0] + (P.at(-1)[0] - P[0][0]) * t, P[0][1] + (P.at(-1)[1] - P[0][1]) * t] : p; for (const [dx, dy, a] of [[6, -8, 0], [-6, -8, 1], [6, 18, 0], [-6, 18, 1], [10, 4, 0], [-10, 4, 1]]) { const l = q[0] + dx - w * a, b = [l, q[1] + dy - 12, l + w, q[1] + dy + 4], k = near(b, c) + (1 - t); if (!best || k < best.k) best = { b, k }; } } taken.push(best.b); svg.append(T(best.b[0], best.b[3] - 4, c.name, 'cn ' + (c.kind || ''), 'start')); });
      (s.dots || []).forEach((d, i) => { if (d.t) label(X(d.x), Y(d.y), d.t, 'dn ' + (d.kind || ''), spots[i]); });
      box.replaceChildren(svg, s.note ? el('p', { class: 'cap', html: s.note }) : '');
    });
  }

  /* ---------- code ----------
     code({text:`...`, mark:{3:'on',4:'bad'}}) line numbers start at 1. codes({Before:`...`, After:`...`}) switches between versions */
  const WORDS = /\b(abstract|and|as|async|await|bool|boolean|break|byte|case|catch|char|class|const|continue|def|default|delete|del|do|double|elif|else|enum|except|export|extends|False|final|finally|float|for|foreach|from|func|function|if|implements|import|in|include|int|interface|is|lambda|let|long|namespace|new|not|null|None|nullptr|or|override|package|pass|private|protected|public|raise|return|SELECT|FROM|WHERE|AND|OR|NOT|INSERT|INTO|VALUES|UPDATE|SET|DELETE|JOIN|LEFT|INNER|ON|GROUP|BY|ORDER|HAVING|CREATE|TABLE|PRIMARY|KEY|FOREIGN|REFERENCES|short|sizeof|static|String|struct|super|switch|template|this|throw|throws|True|true|false|try|typedef|typename|unsigned|using|var|virtual|void|while|with|yield)\b/g;
  const paintCode = (t, hash) => { const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;'); return t.split(new RegExp(`(\\/\\/.*$|--\\s.*$|\\/\\*.*?\\*\\/|"(?:[^"\\\\]|\\\\.)*"|'(?:[^'\\\\]|\\\\.)*'${hash ? '|#.*$' : ''})`)).map((x, i) => i % 2 ? `<i class="${/^["']/.test(x) ? 'k-s' : 'k-c'}">${esc(x)}</i>` : esc(x || '').replace(WORDS, '<b>$1</b>')).join(''); };
  const codeLines = (text, mark = {}, was = {}) => el('pre', { class: 'code' }, String(text).replace(/^\n|\s+$/g, '').split('\n').map((l, i) => { const m = mark[i + 1] || '', s = el('span', { class: `l ${m}${m !== (was[i + 1] || '') ? ' chg' : ''}`, 'data-l': i + 1, style: `--in:${l.search(/\S|$/) + 2}ch` }); s.innerHTML = paintCode(l, !/#\s*(include|define|ifdef)/.test(text)) || ' '; return s; }));
  const fit = (box, texts) => { const len = texts.flatMap(t => String(t).split('\n').map(l => l.length)).sort((a, b) => a - b), top = len.at(-1), w = box.clientWidth, size = n => (w - 50) / Math.max(20, n) / .602; if (w) box.style.setProperty('--fs', Math.max(12, Math.min(13.5, size(top) >= 12 ? size(top) : size(len[Math.floor(len.length * .8)]))).toFixed(2) + 'px'); };
  const code = o => live('codeview', typeof o === 'string' ? { text: o } : o, (box, s, was) => { fit(box, [s.text]); box.replaceChildren(s.name ? el('p', { class: 'fname' }, s.name) : '', codeLines(s.text, s.mark, was.text === s.text ? was.mark : s.mark), s.note ? el('p', { class: 'cap', html: s.note }) : ''); });
  function codes(versions, o = {}) {
    return { kind: 'codes', o: { versions, ...o }, mount(host, ctx) {
      const names = Object.keys(versions), box = el('div', { class: 'pic codeview' }); let now = names[0], mark = o.mark || {};
      const bs = names.map(n => btn('', n, () => { now = n; draw(); })), draw = () => { bs.forEach((b, i) => b.setAttribute('aria-pressed', names[i] === now)); fit(box, Object.values(versions)); box.replaceChildren(codeLines(versions[now], mark[now])); };
      ctx.on('set', s => { if (s.version) now = s.version; if (s.mark) mark = { ...mark, ...s.mark }; draw(); }); host.append(el('div', { class: 'ask' }, el('div', { class: 'sw', role: 'group', 'aria-label': 'Which version' }, bs), box)); draw(); new ResizeObserver(() => fit(box, Object.values(versions))).observe(box);
    } };
  }

  /* ---------- what runs when ----------
     gantt({spans:[{t:'P1',from:0,to:4},{t:'P2',from:4,to:7}], to:12, rows:['CPU'], marks:[{x:2,t:'P2 arrives'}], upto:7}); span.row picks a row (0 first) */
  function gantt(o) {
    return live('gantt', o, (box, s, was, W0) => {
      const W = Math.min(W0, 480), names = s.rows || [''], F = '600 14px "Instrument Sans"', L = Math.max(4, ...names.map(n => n ? wide(n, F) + 12 : 4)), to = s.to || Math.max(...s.spans.map(p => p.to)), X = v => L + v / to * (W - L - 10), top = s.marks?.length ? 48 : 6, rh = 46, H = top + names.length * rh + 26, svg = el('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': s.spans.filter(p => s.upto == null || p.to <= s.upto).map(p => `${p.t} from ${p.from} to ${p.to}`).join(', ') });
      const every = s.every || (to <= 14 ? 1 : to <= 30 ? 2 : Math.ceil(to / 12)); for (let v = 0; v <= to; v += every) svg.append(el('path', { class: 'gr', d: `M${X(v)} ${top}V${H - 20}` }), T(X(v), H - 5, String(v), 'tk'));
      names.forEach((n, i) => n && svg.append(T(L - 10, top + i * rh + 26, n, 'rn', 'end')));
      s.spans.forEach(p => { const hid = s.upto != null && p.from >= s.upto, x = X(p.from), w = X(s.upto != null ? Math.min(p.to, Math.max(p.from, s.upto)) : p.to) - x, m = s.mark?.[p.t] || p.kind || ''; if (!hid) svg.append(el('g', { class: 'sp ' + m }, el('rect', { x: x + 1, y: top + (p.row || 0) * rh + 5, width: Math.max(1, w - 2), height: rh - 12, rx: 7 }), w > wide(p.t, F) * .84 + 1 ? el('text', { x: x + w / 2, y: top + (p.row || 0) * rh + 26, 'text-anchor': 'middle', style: w > wide(p.t, F) + 4 ? '' : 'font-size:12px;letter-spacing:-.02em' }, p.t) : '')); });
      let last = -99, low = 0, px = -99; (s.marks || []).slice().sort((a, b) => a.x - b.x).forEach(m => { const w = wide(m.t, '500 13px "Instrument Sans"'), x0 = Math.max(w / 2 + 2, Math.min(W - w / 2 - 2, X(m.x))); low = x0 - w / 2 < last + 6 ? 1 - low : 0; const x = low ? Math.max(x0, px + w / 2 + 5) : x0; last = Math.max(last, x + w / 2); px = X(m.x); const y = top + (m.row || 0) * rh + 3; svg.append(el('path', { class: 'mk', d: `M${X(m.x)} ${low ? 31 : 16}V${y - 7}` }), tip(X(m.x), y, Math.PI / 2, 9, 'mh'), T(x, low ? 27 : 12, m.t, 'mt')); });
      box.replaceChildren(svg, s.note ? el('p', { class: 'cap', html: s.note }) : '');
    });
  }

  /* ---------- amounts side by side ---------- bars({rows:[{n:'Linear search',v:1000},{n:'Binary search',v:10,kind:'on'}], unit:'steps'}) */
  function bars(o) {
    return live('hbars', o, (box, s, was, W) => { const n = Math.max(...s.rows.map(r => wide(plain(r.n), '500 15px "Instrument Sans"'))); box.classList.toggle('in', n < W * .3); const max = s.max || Math.max(...s.rows.map(r => r.v)); box.replaceChildren(...s.rows.map(r => el('div', { class: 'hb ' + (r.kind || '') }, el('span', { class: 'n', html: r.n }), el('span', { class: 't' }, el('i', { style: `width:${Math.max(.8, r.v / max * 100)}%` })), el('b', {}, r.t || `${r.v.toLocaleString('en-GB')}${s.unit ? ' ' + s.unit : ''}`))), s.note ? el('p', { class: 'cap', html: s.note }) : ''); box.setAttribute('role', 'img'); box.setAttribute('aria-label', s.rows.map(r => `${plain(r.n)} ${r.t || r.v}`).join(', ')); });
  }
  /* table({head:['','Stack','Queue'], rows:[['Removes','newest','oldest']], mark:{'0:1':'on'}}): up to 4 short columns; more becomes one block per row on a phone */
  function table(o) {
    return live('tab', o, (box, s, was, W) => { const n = s.head.length, tall = W < 520 && n > 2 && (n > 4 || s.rows.some(r => r.some((c, i) => i && plain(String(c)).length > (n > 3 ? 22 : 46)))), m = (r, c) => s.mark?.[`${r}:${c}`] || s.mark?.[r] || '';
      box.replaceChildren(tall ? el('div', { class: 'tall' }, s.rows.map((r, i) => el('div', {}, el('b', { class: m(i, 0), html: String(r[0]) }), el('dl', {}, r.slice(1).map((c, k) => el('div', {}, el('dt', { html: s.head[k + 1] }), el('dd', { class: m(i, k + 1), html: String(c) }))))))) : el('table', {}, el('thead', {}, el('tr', {}, s.head.map(h => el('th', { html: h })))), el('tbody', {}, s.rows.map((r, i) => el('tr', {}, r.map((c, k) => el(k ? 'td' : 'th', { class: m(i, k), html: String(c) })))))), s.note ? el('p', { class: 'cap', html: s.note }) : ''); });
  }
  /* what happened when: timeline({events:[['1969','Four computers are linked','ARPANET'],['1983','TCP/IP becomes the rule']], mark:{1:'on'}}) */
  function timeline(o) {
    return live('time', o, (box, s, was) => box.replaceChildren(el('ol', {}, s.events.map(([d, t, more], i) => { const m = s.mark?.[i] || ''; return el('li', { class: m + (m !== (was.mark?.[i] || '') ? ' chg' : '') }, el('b', { html: d }), el('span', {}, el('span', { html: t }), more ? el('i', { html: more }) : '')); })), s.note ? el('p', { class: 'cap', html: s.note }) : ''));
  }
  /* a figure from the notes that has to be seen as it is: image('slide-12.png', {alt:'...', pins:[[40,25,'ALU']], note:'Slide 12'})
     the file sits in the work folder's images/; pins are percent from the left and top */
  const files = {}, image = (name, o = {}) => live('photo', { name, ...o }, (box, s) => box.replaceChildren(el('div', { class: 'ph' }, el('img', { src: files[s.name] || '', alt: plain(s.alt || '') }), (s.pins || []).map(([x, y, t], i) => el('span', { class: 'imt ' + (s.mark?.[i] || ''), style: `left:${x}%;top:${y}%`, html: t }))), s.note ? el('p', { class: 'cap', html: s.note }) : ''));
  /* your own drawing, 350 wide: picture(`<path class="ln" d="..."/><text class="tx" x="..">..</text>`, {h:220, alt:'...'}) classes: ln, ln hot, ln bad, bx, bx on, tx, tx b, tip */
  const picture = (svg, o) => live('own', { svg, ...o }, (box, s) => { const d = el('div'); d.innerHTML = `<svg viewBox="0 0 350 ${s.h}" role="img" aria-label="${plain(s.alt || '').replace(/"/g, '&quot;')}">${typeof s.svg === 'function' ? s.svg(s) : s.svg}</svg>`; box.replaceChildren(d.firstChild, s.note ? el('p', { class: 'cap', html: s.note }) : ''); });

  return { cells, tree, flow, ring, sequence, plot, code, codes, codeLines, gantt, bars, table, timeline, image, files, picture, wide };
})();
