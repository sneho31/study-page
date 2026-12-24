/* Study page kit, part 4: exercises. Each one explains every wrong answer and marks the step done when it's finished.
   A picture in the same step's `show` follows along: any `set` here is sent to it. */
const Practice = (() => {
  'use strict';
  const { el, btn, icon, fb, reveal, turn, hook, compact, say1, askNum, rng, hash, shuffle, arrange } = Study;
  const miss = (ctx, c) => c && ctx.miss(c), hit = (ctx, c) => c && ctx.hit(c);
  const say = (t, bad) => el('p', { class: 'say' + (bad ? ' no' : ''), role: 'status', html: t });

  /* one question inside an exercise: {q, options:[{t,ok,why}]} or {q, num, wrong:{}, why} */
  function askOne(q, ctx, key, done) {
    if (q.num != null) return askNum(q, (first, v) => done(first, v), { focus: ctx.live });
    const long = !compact(q.options.map(o => o.t)), list = q.fixed || !long ? q.options : arrange(q.options, hash(key) % q.options.length, rng(key)), out = el('div'); let first = true;
    const bs = list.map(o => el('button', { type: 'button', class: long ? 'opt' : 'key', on: { click: () => {
      if (o.ok) { hook(box); bs.forEach((b, j) => { b.disabled = true; b.classList.toggle('ok', !!list[j].ok); }); done(first, o); }
      else { first = false; bs.forEach(b => b.classList.remove('no')); bs[list.indexOf(o)].classList.add('no'); out.replaceChildren(say(o.why, true)); reveal(out); } } } }, say1(o.t)));
    const box = hook(el('div', { class: long ? 'opts' : 'keys', role: 'group', 'aria-label': 'Answers' }, bs), { btns: bs, ok: list.findIndex(o => o.ok), out }); return el('div', { class: 'ask' }, turn(q.q), box, out);
  }

  /* ---------- play: watch it happen, but say what comes next first ----------
     play({frames:[{set:{...}, say:'...', ask:{q, options|num, why}}, ...], end:'...'}) */
  function play(o) {
    return { kind: 'play', o, mount(host, ctx) {
      const F = o.frames, said = el('div'), slot = el('div'), end = el('div', { class: 'ask' }); let i = -1, prev = ''; host.append(said, slot, end); ctx.live = false;
      const show = (k, extra) => { if (F[k].set) ctx.emit('set', F[k].set); const t = [extra, F[k].say].filter(Boolean).join(' '); said.replaceChildren(t ? say(t) : ''); };
      function next(extra) {
        i++; if (i >= F.length) return finish(extra); show(i, extra); const f = F[i];
        if (f.ask) slot.replaceChildren(askOne(f.ask, ctx, ctx.key + ':' + i, (first, v) => { ctx.live = true; first ? hit(ctx, f.ask.card || o.card) : miss(ctx, f.ask.card || o.card); next(f.ask.why || v?.why || ''); }));
        else slot.replaceChildren(btn('btn line', i < F.length - 1 ? 'Go on' : 'Finish', () => { ctx.live = true; next(); }));
        if (ctx.live) reveal(slot);
      }
      function finish(extra) {
        let k = F.length - 1; const at = el('span', { class: 'note' }), move = d => { k = Math.max(0, Math.min(F.length - 1, k + d)); if (F[k].set) ctx.emit('set', F[k].set); paint(); note.replaceChildren(F[k].say ? say(F[k].say) : ''); }, note = el('div'), a = btn('step', icon('left'), () => move(-1), { 'aria-label': 'Earlier step' }), b = btn('step', icon('right'), () => move(1), { 'aria-label': 'Later step' });
        const paint = () => { at.textContent = `Step ${k + 1} of ${F.length}`; a.disabled = !k; b.disabled = k === F.length - 1; }; paint();
        if (o.last) ctx.emit('set', o.last); said.replaceChildren(); slot.replaceChildren();
        end.replaceChildren(fb('ok', o.head || 'That’s the whole run.', [extra, o.end].filter(Boolean)), F.length > 2 ? el('div', { class: 'scrub' }, a, at, b) : '', note); if (ctx.live) reveal(end); ctx.done();
      }
      setTimeout(() => next(o.begin));
    } };
  }

  /* ---------- sort: which group does each case belong to? ----------
     sort({prompt, bins:['Stack','Queue'], items:[{t:'Undo in an editor', bin:'Stack', why:'...', not:{Queue:'...'}}]}) */
  function sort(o) {
    return { kind: 'sort', o, mount(host, ctx) {
      const items = o.fixed ? o.items : shuffle(o.items, rng(ctx.key)); let i = 0, good = 0; const got = [];
      function ask() {
        const it = items[i], out = el('div', { class: 'ask' }), long = !compact(o.bins); let first = true;
        const bs = o.bins.map(b => btn(long ? 'opt' : 'key', el('span', { html: b }), () => {
          if (b === it.bin) { hook(box); bs.forEach((x, j) => { x.disabled = true; x.classList.toggle('ok', o.bins[j] === b); x.classList.remove('no'); }); good += first; got.push([it, first]); first ? hit(ctx, it.card || o.card) : miss(ctx, it.card || o.card);
            const last = i === items.length - 1, n = btn('btn main', last ? 'See them together' : 'Next case', () => { i++; last ? finish() : ask(); }); out.replaceChildren(fb('ok', it.head || `${it.bin}.`, it.why), n); reveal(out); }
          else { first = false; bs.forEach(x => x.classList.remove('no')); bs[o.bins.indexOf(b)].classList.add('no'); out.replaceChildren(say(it.not?.[b] || it.hint || 'Not that one. Look at what the case needs most.', true)); reveal(out); } }));
        const box = hook(el('div', { class: long ? 'opts' : 'keys', role: 'group', 'aria-label': 'Groups' }, bs), { btns: bs, ok: o.bins.indexOf(it.bin), out });
        host.replaceChildren(turn(o.prompt), el('p', { class: 'note' }, `Case ${i + 1} of ${items.length}`), it.show ? (() => { const h = el('div'); it.show.mount(h, ctx); return h; })() : '', el('p', { class: 'case', html: it.t }), box, out); if (i) scrollTo({ top: 0 });
      }
      function finish() { host.replaceChildren(fb('ok', `${good} of ${items.length} right the first time.`, o.end), el('ul', { class: 'when' }, o.bins.flatMap(b => got.filter(g => g[0].bin === b)).map(([it]) => el('li', {}, el('span', { html: it.short || it.t }), el('b', { html: it.bin }))))); reveal(host); ctx.done(); }
      ask();
    } };
  }

  /* ---------- order: tap the lines in the right order ----------
     order({prompt, items:[{t:'SYN', why:'said when it is tapped too early or too late'}], extra:[{t:'...', why:'...'}], code:true}) */
  function order(o) {
    return { kind: 'order', o, mount(host, ctx) {
      const right = o.items, all = shuffle([...right, ...(o.extra || [])], rng(ctx.key)), out = el('div'), list = el('ol', { class: 'ordered' + (o.code ? ' mono' : '') }), pool = el('div', { class: 'opts pool' + (o.code ? ' mono' : '') }); let k = 0, first = true;
      const btnOf = new Map(), face = x => o.code ? el('span', { class: 'cl', style: `--in:${x.t.search(/\S|$/) + 2}ch` }, x.t) : el('span', { html: x.t });
      all.forEach(x => { const b = btn('opt plain', face(x), () => {
        if (x === right[k] || (right.includes(x) && right[k].same && right[k].same === x.same)) { if (x !== right[k]) { const j = right.indexOf(x); right[j] = right[k]; right[k] = x; } k++; b.remove(); list.append(el('li', {}, face(x))); out.replaceChildren(x.say ? say(x.say) : ''); [...pool.children].forEach(c => c.classList.remove('no')); if (k === right.length) finish(); }
        else { first = false; [...pool.children].forEach(c => c.classList.remove('no')); b.classList.add('no'); const early = right.indexOf(x) > k; out.replaceChildren(say(!right.includes(x) ? x.why : right[k].before || (early ? x.why : '') || 'Something else has to come first.', true)); reveal(out); } }); btnOf.set(x, b); pool.append(b); });
      hook(pool, { get btns() { return [...pool.children]; }, get ok() { return [...pool.children].indexOf(btnOf.get(right[k])); }, out });
      function finish() { hook(pool); pool.remove(); first ? hit(ctx, o.card) : miss(ctx, o.card); out.replaceChildren(fb('ok', o.head || 'That’s the order.', o.end)); if (o.set) ctx.emit('set', o.set); reveal(out); ctx.done(); }
      host.append(turn(o.prompt), list, pool, out);
    } };
  }

  /* ---------- fill: a table with gaps ----------
     fill({head:['Round','Low','High','Mid'], rows:[['1',0,6,3],['2',{num:4,q:'What is low now?',wrong:{3:'...'}},6,{num:5}]]})
     a gap is {num,...} or {options:[...],...}; gaps are asked one at a time, row by row */
  function fill(o) {
    return { kind: 'fill', o, mount(host, ctx) {
      const gaps = [], cells = {}, isGap = c => c && typeof c === 'object' && !(c instanceof Node) && (c.num != null || c.options), slot = el('div'), out = el('div'), trs = []; let i = 0, clean = true;
      const show = c => c.show ?? (c.num != null ? String(c.num) : c.options.find(x => x.ok).t);
      const body = o.rows.map((r, y) => trs[y] = el('tr', {}, r.map((c, x) => { const td = el(x ? 'td' : 'th', { html: isGap(c) ? '' : String(c) }); if (isGap(c)) { gaps.push([y, x, c]); cells[y + ':' + x] = td; td.className = 'gap'; td.textContent = '?'; } return td; })));
      const tb = el('div', { class: 'pic tab scrolls' }, el('table', {}, el('thead', {}, el('tr', {}, o.head.map(h => el('th', { html: h })))), el('tbody', {}, body)));
      /* in a long table rows appear as they're reached; a row that holds data next to its gap stays, because the student may need it */
      const grow = y => { if (!o.whole && o.rows.length > 4) trs.forEach((tr, k) => { const r = o.rows[k], data = r.some(isGap) && r.slice(1).some(c => !isGap(c) && c !== '' && c != null); tr.hidden = k > y && !data; }); };
      function ask() {
        const [y, x, c] = gaps[i], td = cells[y + ':' + x]; grow(y); td.classList.add('cur'); if (c.set) ctx.emit('set', c.set);
        slot.replaceChildren(askOne({ ...c, q: c.q || `${Study.plain(String(isGap(o.rows[y][0]) ? show(o.rows[y][0]) : o.rows[y][0]))}, ${Study.plain(String(o.head[x])).toLowerCase()}?` }, ctx, ctx.key + ':' + i, (first) => {
          ctx.live = true; clean = clean && first; td.classList.remove('cur'); td.classList.add('done'); td.innerHTML = Study.rich(show(c)); first ? hit(ctx, c.card || o.card) : miss(ctx, c.card || o.card); out.replaceChildren(c.why ? say(c.why) : ''); i++; if (i < gaps.length) ask(); else finish(); })); if (ctx.live) reveal(slot);
      }
      function finish() { trs.forEach(tr => { tr.hidden = false; }); slot.replaceChildren(); out.replaceChildren(fb('ok', o.headline || 'The table is complete.', o.end)); reveal(out); ctx.done(); }
      host.append(o.prompt ? el('p', { class: 'say', html: o.prompt }) : '', tb, out, slot); ask();
    } };
  }

  /* ---------- solve: a worked solution whose later lines are yours ----------
     solve({q:'...', given:2, steps:[{name:'Find the change', work:'120 − 100 = 20', q:'What is the change?', num:20, wrong:{...}, why:'...'}], end:'...', make:r=>({q,steps,end})})
     make returns the same shape with new numbers, for "Give me another one" */
  function solve(o0) {
    return { kind: 'solve', o: o0, mount(host, ctx) {
      let n = 0;
      function begin(o) {
        const list = el('ol', { class: 'worked' }), slot = el('div'), out = el('div', { class: 'ask' }), given = n && o0.make ? (o.given ?? 0) : o.given || 0; let i = 0, clean = true;
        const line = (s, fresh) => el('li', { class: fresh ? 'mine' : '' }, el('b', { html: s.name }), el('span', { class: 'wk', html: s.work }), s.note || (s.why && !fresh) ? el('span', { class: 'wn', html: s.note || s.why }) : '');
        const goOn = extra => { if (i >= o.steps.length) return finish(extra); const s = o.steps[i]; if (s.set) ctx.emit('set', s.set);
          if (s.num == null && !s.options) { list.append(line(s, true)); i++; return goOn(extra); }
          slot.replaceChildren(extra ? say(extra) : '', askOne({ ...s, q: s.q || s.name + '?' }, ctx, ctx.key + ':' + n + ':' + i, first => { ctx.live = true; clean = clean && first; if (!n) first ? hit(ctx, s.card || o0.card) : miss(ctx, s.card || o0.card); list.append(line(s, true)); i++; goOn(s.why); })); if (ctx.live) reveal(slot); };
        function finish(extra) { slot.replaceChildren(); out.replaceChildren(fb('ok', clean ? o.head || 'Solved, with no slips.' : o.head || 'Solved.', [extra, o.end].filter(Boolean)), o0.make ? btn('btn line', 'Give me another one', () => { n++; ctx.live = false; begin(o0.make(rng(ctx.key + n + Date.now()))); scrollTo({ top: 0 }); }) : ''); reveal(out); ctx.done(); }
        for (; i < given; i++) list.append(line(o.steps[i]));
        host.replaceChildren(o.q ? el('p', { class: 'case', html: o.q }) : '', list, slot, out); if (o.graph) ctx.emit('graph', o.graph); if (o.set) ctx.emit('set', o.set); goOn();
      }
      setTimeout(() => begin(o0));
    } };
  }

  /* ---------- spot: tap the line that is wrong ----------
     spot({prompt, lines:['...','...'], wrong:1, head, why, check:{0:'why line 0 is fine'}, code:true}) */
  function spot(o) {
    return { kind: 'spot', o, mount(host, ctx) {
      const out = el('div'); let first = true, over = false;
      const bs = o.lines.map((t, i) => { const b = el('button', { type: 'button', class: 'sl', on: { click: () => tap(i) } }); if (o.code) b.append(...Draw.codeLines(t).childNodes); else b.append(el('span', { html: t })); return b; });
      function tap(i) {
        if (over) return; bs.forEach(b => b.classList.remove('no'));
        if (i === o.wrong) { over = true; hook(box); bs[i].classList.add('ok'); bs.forEach(b => { b.disabled = true; }); if (o.set) ctx.emit('set', o.set); out.replaceChildren(fb('ok', o.head || 'That’s the mistake.', o.why)); first ? hit(ctx, o.card) : miss(ctx, o.card); ctx.done(); }
        else { first = false; bs[i].classList.add('no'); out.replaceChildren(fb('no', 'That line is fine.', o.check?.[i] || 'Look for the line that breaks the rule.')); } reveal(out);
      }
      const box = hook(el('div', { class: 'spots' + (o.code ? ' mono' : '') }, bs), { btns: bs, ok: o.wrong, out }); host.append(turn(o.prompt || 'One line is wrong. Tap it.'), box, o.result ? el('p', { class: 'note', html: o.result }) : '', out);
    } };
  }

  /* ---------- tune: change a value until something happens ----------
     tune({prompt, vars:[{k:'p',name:'Price',from:10,min:0,max:40,step:5,unit:'taka'}], see:v=>({rows:[['Quantity',100-2*v.p]], set:{...}, text:'...', hit:v.p>25}), head, why}) */
  function tune(o) {
    return { kind: 'tune', o, mount(host, ctx) {
      const v = {}, rows = el('dl', { class: 'reads2' }), txt = el('p', { class: 'res', role: 'status' }), out = el('div', { class: 'ask' }); let found = false; o.vars.forEach(x => { v[x.k] = x.from; });
      const fmt = (x, n) => `${x.pre || ''}${String(+n.toFixed(4)).replace('-', '−')}${x.unit ? ' ' + x.unit : ''}`;
      const lines = o.vars.map(x => { const val = el('output', { 'aria-live': 'polite' }), put = n => { v[x.k] = Math.max(x.min, Math.min(x.max, +(n).toFixed(6))); go(); }, less = btn('', '−', () => put(v[x.k] - x.step), { 'aria-label': `Lower ${x.name}` }), more = btn('', '+', () => put(v[x.k] + x.step), { 'aria-label': `Raise ${x.name}` }), row = el('div', { class: 'stepper' }, el('span', { html: x.name }), less, val, more); return { row, less, more, paint() { val.textContent = fmt(x, v[x.k]); less.disabled = v[x.k] <= x.min; more.disabled = v[x.k] >= x.max; } }; });
      function go(quiet) {
        lines.forEach(l => l.paint()); const r = o.see({ ...v }); rows.replaceChildren(...(r.rows || []).map(([a, b, bad]) => el('div', {}, el('dt', { html: a }), el('dd', { class: bad ? 'bad' : '', html: typeof b === 'number' ? String(+b.toFixed(2)).replace('-', '−') : b })))); txt.innerHTML = Study.rich(r.text || ''); txt.classList.toggle('no', !!r.bad); if (r.set) ctx.emit('set', r.set);
        if (r.hit && !found) { found = true; out.replaceChildren(fb('ok', o.head || 'That’s it.', o.why), o.after ? (typeof o.after === 'function' ? o.after() : el('p', { class: 'p', html: o.after })) : ''); hit(ctx, o.card); ctx.done(); if (!quiet) reveal(out.firstChild); }
      }
      host.append(turn(o.prompt), hook(el('div', { class: 'tune' }, lines.map(l => l.row), rows, txt), { steppers: lines, at: () => ({ ...v }) }), out); setTimeout(() => go(true));
    } };
  }

  return { play, sort, order, fill, solve, spot, tune, askOne };
})();
