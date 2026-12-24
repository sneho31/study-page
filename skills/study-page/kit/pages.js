/* Study page kit, part 2: the pages. Start, lessons, results, mixed practice, exam, cram sheet, notes, reviews, contents. */
(() => {
  'use strict';
  const { G, CARDS, hooks, byId, $, $$, el, btn, icon, hash, rng, shuffle, fb, reveal, turn, askCard, cards, record, due, dueCards, today, addDays, between, nice, save, now, recallRows } = Study;
  const S = () => Study.S, single = () => G.lessons.length === 1;
  let view = '', opened = '', touched = false, main, foot;

  /* names: 'start', 'astar-4' (lesson astar, step 4), 'astar-end', 'practice', 'exam', 'cram', 'notes', 'review', 'check', 'all' */
  const NAMES = { try: 'try it first', problem: 'the problem', idea: 'the idea', work: 'see it work', words: 'exam words', solved: 'a solved example', alone: 'one on your own', mistake: 'find the mistake', when: 'when to use it', check: 'quick check' };
  const nameOf = s => s.name || NAMES[s.move] || 'next step', cap = s => s[0].toUpperCase() + s.slice(1);
  function at(v) { const m = String(v).match(/^(.+)-(\d+|end)$/), L = m && byId(m[1]); if (!L) return null; if (m[2] === 'end') return { L, i: -1, end: true }; const i = +m[2] - 1; return L.steps[i] ? { L, i } : null; }
  const key = (L, i) => L.id + '-' + (i + 1), stepDone = (L, i) => !!S().seen[key(L, i)], count = L => L.steps.filter((s, i) => stepDone(L, i)).length, done = L => count(L) === L.steps.length, known = L => !!S().seen[L.id + '-known'], started = L => count(L) > 0;
  const mine = L => Object.keys(L.cards).map(c => L.id + '.' + c), missed = ids => ids.filter(c => S().q[c] && (!S().q[c].ok || !S().q[c].sure));
  const examLeft = () => S().exam ? between(today(), S().exam) : null;
  const skipped = L => known(L) && S().seen[L.id + '-known'].t >= (S().atT || 0); // shown to be known after it was last open
  function nextUp() { const p = at(S().at); if (p && !p.end && !done(p.L) && !skipped(p.L)) return key(p.L, p.i); const L = G.lessons.find(l => !done(l) && !known(l)); if (!L) return ''; const i = L.steps.findIndex((s, i) => !stepDone(L, i)); return key(L, Math.max(0, i)); }
  const home = () => single() ? key(G.lessons[0], 0) : 'start';

  /* ---------- a lesson step ---------- */
  function buildStep(L, i, all) {
    const st = L.steps[i], subs = {}, sec = el('section', { class: 'step' + (st.show ? '' : ' one') + (st.pin ? ' pin' : ''), 'data-step': key(L, i), 'data-move': st.move || '' });
    const full = c => c.includes('.') ? c : L.id + '.' + c;
    const ctx = { L, key: L.id + ':' + (i + 1), i, all, step: st, sec,
      on: (e, f) => (subs[e] = subs[e] || []).push(f), emit: (e, d) => (subs[e] || []).forEach(f => f(d)),
      miss: c => record(full(c), false), hit: c => { if (!S().q[full(c)]) record(full(c), true); },
      done() { if (!stepDone(L, i)) { S().seen[key(L, i)] = { t: now() }; save(); } paintBar(); paintFoot(); } };
    sec.append(el('div', { class: 'head' }, i === 0 && L.why && !all ? el('p', { class: 'note', html: L.why }) : '', el('h2', { tabindex: '-1', html: st.title }), el('div', {}, [].concat(st.text || []).map(t => el('p', { class: 'p', html: t })))));
    if (st.show) { const h = el('div', { class: 'show' }); sec.append(h); st.show.mount(h, ctx); }
    const a = el('div', { class: 'ask' }); sec.append(a); if (st.ask) st.ask.mount(a, ctx); else ctx.done();
    /* while you change or predict something, its picture stays in view on a phone, if it leaves enough room */
    if (st.show && st.pin == null && !all && /^(play|tune|tuneGuess|trace|paper|spotTrace)$/.test(st.ask?.kind || '')) requestAnimationFrame(() => { const h = sec.querySelector('.show')?.offsetHeight; if (h && h < innerHeight * .4) sec.classList.add('pin'); });
    return sec;
  }

  /* ---------- the idea map: lessons in learning order, lines from what each one needs ---------- */
  function ideaMap() {
    const depth = {}, deep = l => depth[l.id] ??= l.needs.length ? 1 + Math.max(...l.needs.map(n => deep(byId(n)))) : 0; G.lessons.forEach(deep);
    const rows = []; for (let d = 0; d <= Math.max(...Object.values(depth)); d++) { const r = G.lessons.filter(l => depth[l.id] === d); while (r.length) rows.push(r.splice(0, r.length === 3 && innerWidth > 1100 ? 3 : 2)); }
    const next = at(nextUp())?.L, svg = el('svg', { 'aria-hidden': 'true' }), box = {}, wrap = el('div', { class: 'idea' }, svg);
    for (const r of rows) wrap.append(el('div', { class: 'r' }, r.map(l => {
      const m = missed(mine(l)), st = done(l) ? 'd' : known(l) ? 'd' : l === next ? 'n' : '', back = m.map(c => due(S().q[c])).filter(Boolean).sort()[0];
      const line = done(l) ? (back ? `${m.length} back ${between(today(), back) > 1 ? 'on ' : ''}${nice(back).replace(/^To/, 'to')}` : 'Done') : known(l) ? 'Known' : l === next && started(l) ? `You’re here, step ${at(nextUp()).i + 1}` : l === next ? `Start here, ${l.minutes} min` : `${l.minutes} min`;
      return box[l.id] = btn('box ' + st, [el('b', { html: l.title }), el('span', {}, line)], () => go(started(l) && !done(l) ? key(l, l.steps.findIndex((s, i) => !stepDone(l, i))) : key(l, 0)));
    })));
    const draw = () => { const W = wrap.getBoundingClientRect(); if (!W.width) return; svg.setAttribute('viewBox', `0 0 ${W.width} ${W.height}`); svg.replaceChildren(...G.lessons.flatMap(l => l.needs.map(n => {
      const a = box[n].getBoundingClientRect(), b = box[l.id].getBoundingClientRect(), x1 = a.left + a.width / 2 - W.left, y1 = a.bottom - W.top, x2 = b.left + b.width / 2 - W.left, y2 = b.top - W.top, m = (y1 + y2) / 2;
      return el('path', { d: y2 > y1 ? `M${x1} ${y1}C${x1} ${m} ${x2} ${m} ${x2} ${y2}` : `M${Math.min(a.right, b.right) - W.left} ${a.top + a.height / 2 - W.top}H${Math.max(a.left, b.left) - W.left}`, class: done(byId(n)) || known(byId(n)) ? 'd' : '' }); }))); };
    new ResizeObserver(draw).observe(wrap); return wrap;
  }
  const dateRow = after => { const d = el('input', { type: 'date', id: 'exam-date', value: S().exam, min: today(), on: { change: () => { S().exam = d.value; S().examT = now(); save(); after?.(); } } }); return el('label', { class: 'date', for: 'exam-date' }, 'My exam is on', d); };
  const links = (...l) => el('div', { class: 'links' }, l.filter(Boolean).map(([t, v]) => btn('link', t, () => go(v))));

  /* ---------- pages ---------- */
  const PAGES = {
    start() {
      const mins = G.lessons.reduce((a, l) => a + l.minutes, 0), can = G.lessons.filter(l => l.can);
      return el('section', { class: 'step start' }, el('div', { class: 'head' }, el('h1', { tabindex: '-1', html: G.title }), el('p', { class: 'sub' }, `${G.lessons.length} lessons, about ${mins >= 90 ? `${Math.round(mins / 30) / 2} hours` : `${mins} minutes`}`, G.about ? el('span', { html: '. ' + G.about }) : '')),
        el('div', { class: 'show' }, ideaMap()),
        el('div', { class: 'ask' }, can.length ? el('div', { class: 'can' }, el('h3', {}, 'By the end, you can'), el('ul', {}, can.map(l => el('li', { class: done(l) || known(l) ? 'ok' : '', html: l.can })))) : '',
          G.lessons.some(l => !done(l) && !known(l)) && G.lessons.length > 2 ? el('div', { class: 'quick' }, el('p', {}, 'Know some of this already? One question per lesson shows what you can skip.'), btn('btn line', 'Take the 2-minute check', () => go('check'))) : '',
          dateRow(() => paintBar()), links(['Mixed practice', 'practice'], G.exam && ['Exam practice', 'exam'], ['Cram sheet', 'cram'], ['What I changed from your ' + (G.source || 'notes'), 'notes'])));
    },
    check() { // one question per lesson; right and sure means it can be skipped
      const ids = G.lessons.filter(l => !done(l) && !known(l)).map(l => l.id + '.' + (l.probe || Object.keys(l.cards)[0])), host = el('div', { class: 'ask' }), skip = [];
      if (!ids.length) return el('section', { class: 'step one' }, el('div', { class: 'head' }, el('h2', { tabindex: '-1' }, 'Nothing left to check'), el('p', { class: 'p' }, 'You’ve done or skipped every lesson. Mixed practice asks from all of them.')));
      const run = { key: 'check:' + today(), on() {}, done() {}, emit(e, d) { if (e === 'card' && d.ok && d.s) { const L = CARDS[d.id].L; skip.push(L.title); S().seen[L.id + '-known'] = { t: now() }; save(); } } };
      cards(ids, { end: () => el('div', { class: 'ask' }, el('p', { class: 'p', html: skip.length ? `You can skip ${skip.join(', ')}. They’ll still come back in reviews and mixed practice.` : 'Nothing to skip yet, so start from the first lesson.' }), btn('btn main', 'See my map', () => go('start'))) }).mount(host, run);
      return el('section', { class: 'step one' }, el('div', { class: 'head' }, el('h2', { tabindex: '-1' }, 'What do you know already?'), el('p', { class: 'p' }, 'One question per lesson. If you’re right and sure, you can skip that lesson.')), host);
    },
    end(L) {
      const recs = mine(L).filter(c => S().q[c]).map(c => [c, S().q[c]]), miss = recs.filter(([, r]) => !r.ok || !r.sure), firsts = recs.filter(([, r]) => r.first).length, wait = L.steps.map((s, i) => i).filter(i => !stepDone(L, i)), list = el('div', { class: 'ask' });
      const fill = () => {
        const days = {}; miss.forEach(([c, r]) => { const d = due(r) || today(); (days[d] = days[d] || []).push(CARDS[c].point); }); const rows = Object.entries(days).sort((a, b) => a[0] < b[0] ? -1 : 1), left = examLeft();
        list.replaceChildren(rows.length ? el('ul', { class: 'due' }, rows.map(([d, ps]) => el('li', {}, el('span', {}, nice(d)), el('ul', {}, ps.map(p => el('li', { html: p })))))) : el('p', { class: 'p' }, wait.length ? 'Nothing yet. Anything you miss in the lesson will be listed here.' : 'Nothing was missed, so nothing needs to come back early.'),
          el('p', { class: 'note' }, left == null ? 'Set your exam date and these days will fit around it.' : left <= 1 ? 'Your exam is very close, so look at these again today.' : `${left} days to go. Open this page on those days and the questions will be waiting, with new numbers where they have any.`));
      }; fill();
      const mem = L.recall.length ? el('div', { class: 'show' }, el('h3', { style: 'margin-bottom:4px' }, 'Say these from memory'), recallRows(L.recall)) : '';
      return el('section', { class: 'step' + (mem ? '' : ' one') }, el('div', { class: 'head' }, el('h2', { tabindex: '-1' }, wait.length ? 'Some steps are still open' : 'Lesson finished'), el('p', { class: 'p' }, wait.length ? `You can go back to them from Contents: ${wait.length > 4 ? wait.length + ' steps' : wait.map(i => nameOf(L.steps[i])).join(', ')}.` : recs.length ? `You got ${firsts} of ${recs.length} ideas right the first time.` : ''),
        el('h3', { style: 'margin-top:10px' }, 'What comes back, and when'), list, dateRow(fill)), mem, el('div', { class: 'ask' }, links(!single() && ['Mixed practice', 'practice'], ['What I changed from your ' + (G.source || 'notes'), 'notes'])));
    },
    practice() { // questions from different lessons, mixed, misses first
      const pool = G.lessons.filter(l => started(l) || known(l)), from = (pool.length ? pool : G.lessons).flatMap(mine), host = el('div', { class: 'ask' }), r = rng('mix' + now()), rank = c => { const q = S().q[c]; return !q ? 1 : !q.ok || !q.sure ? 0 : 2 + (q.t / 1e14); };
      const rest = shuffle(from, r).sort((a, b) => Math.floor(rank(a)) - Math.floor(rank(b)) || (S().q[a]?.t || 0) - (S().q[b]?.t || 0)), ids = [];
      while (ids.length < Math.min(8, from.length)) { const last = ids.length && CARDS[ids.at(-1)].L, i = rest.findIndex((c, k) => k < 14 && CARDS[c].L !== last); ids.push(...rest.splice(i < 0 ? 0 : i, 1)); }
      const bad = new Set();
      cards(ids, { each: (id, ok, s) => { if (!ok || !s) bad.add(CARDS[id].L); return el('p', { class: 'note' }, 'From ', btn('link in', el('span', { html: CARDS[id].L.title }), () => go(key(CARDS[id].L, (CARDS[id].step || 1) - 1)))); },
        end: (g, n) => el('div', { class: 'ask' }, el('p', { class: 'p', html: `${g} of ${n} are solid.${bad.size ? ` Look again at ${[...bad].map(l => l.title).join(', ')}.` : ' Nothing to go back to.'}` }), btn('btn main', 'Another round', () => show('practice'))) }).mount(host, { key: 'mix:' + now(), on() {}, emit() {}, done() {} });
      return el('section', { class: 'step one' }, el('div', { class: 'head' }, el('h2', { tabindex: '-1' }, 'Mixed practice'), el('p', { class: 'p' }, pool.length || single() ? 'Questions from different lessons, mixed up, starting with the ones you missed. Working out which idea a question needs is part of the exam.' : 'Questions from every lesson, mixed up. It works best after you’ve done a few lessons.')), host);
    },
    exam() {
      const E = G.exam, Q = E.questions, host = el('div', { class: 'ask' }), of = q => q.points.reduce((a, p) => a + p[1], 0), id = q => 'exam:' + q.id; let i = Q.findIndex(q => !S().q[id(q)]); 
      const total = () => el('div', { class: 'ask' }, el('ul', { class: 'due marks2' }, Q.map((q, k) => { const r = S().q[id(q)]; return el('li', {}, el('span', {}, r ? `${r.got} of ${of(q)}` : `${of(q)} marks`), btn('link in', el('span', { html: q.name || q.from || 'Question ' + (k + 1) }), () => { i = k; ask(); })); })),
        (() => { const d = Q.filter(q => S().q[id(q)]), got = d.reduce((a, q) => a + S().q[id(q)].got, 0), all = d.reduce((a, q) => a + of(q), 0); return el('p', { class: 'p' }, d.length ? `${got} of ${all} marks so far${d.length < Q.length ? `, with ${Q.length - d.length} to go` : ''}.` : ''); })(), i >= 0 && Q.some(q => !S().q[id(q)]) ? btn('btn main', 'Go on', () => { i = Q.findIndex(q => !S().q[id(q)]); ask(); }) : btn('btn line', 'Do them again', () => { Q.forEach(q => delete S().q[id(q)]); save(); i = 0; ask(); }));
      function ask() {
        const q = Q[i], n = of(q), subs = {}, ctx = { L: byId(q.lesson), key: id(q), on: (e, f) => (subs[e] = subs[e] || []).push(f), emit: (e, d) => (subs[e] || []).forEach(f => f(d)), hit() {}, miss() {}, done() {} }, fig = el('div'), body = el('div', { class: 'ask' });
        host.replaceChildren(el('p', { class: 'note' }, `Question ${i + 1} of ${Q.length}, ${n} mark${n > 1 ? 's' : ''}${q.from ? '. ' : ''}`, el('span', { html: q.from || '' })), el('p', { class: 'p', html: q.q }), fig, body); if (q.show) q.show.mount(fig, ctx);
        const open = btn('btn main', 'Show the answer and marks', () => {
          const boxes = q.points.map((p, k) => el('input', { type: 'checkbox', id: 'ex' + k, on: { change: score } })), sum = el('p', { class: 'res' });
          function score() { const got = q.points.reduce((a, p, k) => a + (boxes[k].checked ? p[1] : 0), 0); sum.textContent = `${got} of ${n} marks`; S().q[id(q)] = { ok: got === n, sure: true, got, of: n, t: now() }; save(); }
          body.replaceChildren(typeof q.model === 'function' ? q.model() : fb('ok', 'A full answer', q.model), el('div', {}, el('h3', {}, 'Give yourself the marks'), el('div', { class: 'marks' }, q.points.map((p, k) => el('label', { for: 'ex' + k }, boxes[k], el('span', {}, el('span', { html: p[0] }), el('i', {}, ` (${p[1]})`)))))), sum, el('div', { class: 'row' }, btn('btn main', i < Q.length - 1 ? 'Next question' : 'See my marks', () => { i++; i < Q.length ? ask() : host.replaceChildren(total()); scrollTo({ top: 0 }); }), q.lesson ? btn('btn text', 'Back to the lesson', () => go(key(byId(q.lesson), 0))) : '')); score(); reveal(body.firstChild);
        });
        body.append(turn('Write the whole answer on paper first.'), open);
      }
      if (i > 0 || i < 0) { host.append(total()); if (i < 0) i = 0; } else ask();
      return el('section', { class: 'step one' }, el('div', { class: 'head' }, el('h2', { tabindex: '-1' }, 'Exam practice'), el('p', { class: 'p', html: E.about || 'Written the way your exam asks, with the marks for each point.' })), host);
    },
    cram() {
      let cover = true; const host = el('div', { class: 'ask cram' }), sw = btn('btn line', '', () => { cover = !cover; fill(); });
      const fill = () => { sw.textContent = cover ? 'Show every answer' : 'Cover the answers'; host.replaceChildren(...G.lessons.filter(l => l.recall.length || l.keep).map(l => el('div', {}, el('h3', { html: l.title }), l.keep ? el('div', { class: 'keep', html: l.keep }) : '', recallRows(l.recall, cover)))); };
      fill(); return el('section', { class: 'step one' }, el('div', { class: 'head' }, el('h2', { tabindex: '-1' }, 'Cram sheet'), el('p', { class: 'p' }, 'The night before: say each answer out loud, then tap to check. What you can’t say is what to look at.'), el('div', { class: 'row' }, sw)), host);
    },
    notes() {
      const row = n => el('li', {}, el('h3', {}, el('span', { html: n[0] }), el('span', {}, n[1])), el('p', { html: n[2] })), per = G.lessons.filter(l => l.notes.length), src = G.source || 'notes';
      return el('section', { class: 'step one' }, el('div', { class: 'head' }, el('h2', { tabindex: '-1' }, 'What I changed from your ' + src), el('p', { class: 'p', html: G.notes.lead || `Every fix and addition, with where it was in your ${src}. If you ever doubt one, this is where to check.` })),
        el('div', { class: 'ask' }, per.map(l => el('div', {}, per.length > 1 ? el('h3', { class: 'lh', html: l.title }) : '', el('ul', { class: 'fix' }, l.notes.map(row)))), G.notes.list?.length ? el('div', {}, per.length ? el('h3', { class: 'lh' }, 'The whole set') : '', el('ul', { class: 'fix' }, G.notes.list.map(row))) : '', G.notes.sources ? el('p', { class: 'note', html: G.notes.sources }) : ''));
    },
    all() { const L = at(S().at)?.L || G.lessons[0]; return el('div', { class: 'all' }, L.steps.map((s, i) => buildStep(L, i, true))); },
    review() {
      const ids = dueCards(), host = el('div', { class: 'ask' }), back = (single() && at(S().at) && S().at) || nextUp() || home();
      const begin = () => cards(ids, { end: (g, n) => el('div', { class: 'ask' }, el('p', { class: 'p' }, `${g} of ${n} are solid now. Anything you missed comes back again before the exam.`), btn('btn main', back === 'start' ? 'Back to the start' : 'Back to the lesson', () => go(back))) }).mount(host, { key: 'review:' + today(), done() {}, emit() {}, on() {} });
      host.append(el('div', { class: 'row' }, btn('btn main', 'Start', begin), btn('btn text', 'Later', () => go(back))));
      return el('section', { class: 'step one' }, el('div', { class: 'head' }, el('h2', { tabindex: '-1' }, ids.length === 1 ? 'One question is back today' : `${ids.length} questions are back today`), el('p', { class: 'p' }, 'You missed them or weren’t sure, or it’s time for a second look. Trying again after a few days is what makes them stick.')), host);
    }
  };

  /* ---------- bar, foot, contents ---------- */
  function paintBar() {
    const p = at(view), left = examLeft(), seg = $('.seg'); seg.hidden = !p;
    $('#where').replaceChildren(...p ? [el('span', { class: 'lt' }, Study.plain(p.L.title)), el('span', {}, p.end ? ', finished' : `, step ${p.i + 1} of ${p.L.steps.length}`)] : [view === 'start' ? (left == null || left < 0 ? '' : left === 0 ? 'Exam today' : left === 1 ? 'Exam tomorrow' : `Exam in ${left} days`) : Study.plain(G.title)]);
    const lt = $('#where .lt'), words = lt ? lt.textContent.split(' ') : []; while (words.length > 1 && lt.scrollWidth > lt.clientWidth) { words.pop(); lt.textContent = words.join(' ') + '…'; }
    if (p) seg.replaceChildren(...p.L.steps.map((s, j) => el('i', { class: j === p.i ? 'n' : stepDone(p.L, j) ? 'd' : '' })));
  }
  function paintFoot() {
    const p = at(view); let back = '', next = ''; const big = (cls, t, v) => btn('btn next ' + cls, t, () => go(v));
    if (p && !p.end) { const { L, i } = p, last = i === L.steps.length - 1, ok = stepDone(L, i); if (i || !single()) back = i ? key(L, i - 1) : 'start'; next = big(ok ? 'main' : 'skip', !ok ? 'Skip this step' : last ? 'Finish' : 'Next: ' + nameOf(L.steps[i + 1]), last ? L.id + '-end' : key(L, i + 1)); }
    else if (p) { back = key(p.L, p.L.steps.length - 1); const n = nextUp(), to = at(n)?.L; if (!single()) next = to && to !== p.L ? big('main', el('span', {}, 'Next lesson: ', el('span', { html: to.title })), n) : big('main', 'Mixed practice', 'practice'); }
    else if (view === 'start') { const n = nextUp(), t = at(n); next = t ? big('main', el('span', {}, started(t.L) ? 'Continue with ' : 'Start with ', el('span', { html: t.L.title })), n) : big('main', 'Mixed practice', 'practice'); }
    else back = single() ? S().at || home() : 'start';
    foot.replaceChildren(el('div', { class: 'wrap' }, back ? btn('back', single() || at(back) ? 'Back' : view === 'review' ? '' : 'Start page', () => go(back)) : '', next)); foot.hidden = view === 'review';
  }
  function contents() {
    const d = $('#contents'), p = at(view), cur = p?.L || (single() ? G.lessons[0] : null), close = f => () => { d.close(); f(); }, item = (label, cls, v) => el('li', {}, el('button', { type: 'button', class: cls, on: { click: close(() => go(v)) } }, el('span', { html: label })));
    const steps = L => { const groups = []; L.steps.forEach((s, i) => { if (s.group || !groups.length) groups.push([s.group || '', []]); groups.at(-1)[1].push(item(cap(nameOf(s)), p && !p.end && p.i === i ? 'n' : stepDone(L, i) ? 'd' : '', key(L, i))); }); return groups.map(([g, li]) => el('div', {}, g ? el('h3', {}, g) : '', el('ul', {}, li))); };
    const again = btn('link', single() ? 'Start the lesson again' : 'Clear all my answers', () => { if (again.dataset.on) { Study.S = Object.assign(Study.blank(), { reset: now(), exam: S().exam, examT: S().examT }); save(); d.close(); view = ''; go(home()); } else { again.dataset.on = 1; again.textContent = 'Tap again to clear your answers'; } });
    const more = [!single() && ['Mixed practice', 'practice'], G.exam && ['Exam practice', 'exam'], !single() && ['Cram sheet', 'cram'], single() && ['Results and review days', cur.id + '-end'], ['What I changed from your ' + (G.source || 'notes'), 'notes'], cur && ['Every step of this lesson on one page', 'all']].filter(Boolean);
    d.replaceChildren(el('div', { class: 'in' }, el('div', { class: 'top' }, el('h2', { html: single() ? cur.title : G.title }), btn('close', icon('x'), () => d.close(), { 'aria-label': 'Close contents' })),
      single() ? steps(cur) : el('ul', {}, item('Start page', view === 'start' ? 'n' : '', 'start'), G.lessons.map(L => [item(L.title, L === cur ? 'n' : done(L) || known(L) ? 'd' : '', key(L, 0)), L === cur ? el('li', { class: 'sub2' }, steps(L)) : ''])),
      el('div', { style: 'display:grid;justify-items:start' }, more.map(([t, v]) => btn('link', t, close(() => go(v)))), again)));
    d.showModal();
  }

  /* ---------- moving around ---------- */
  function show(v) {
    let p = at(v); if (!p && (!PAGES[v] || v === 'end' || (v === 'start' && single()) || (v === 'exam' && !G.exam))) { v = home(); p = at(v); }
    view = v; if (p && !p.end && touched) { S().at = v; S().atT = now(); save(); }
    main.replaceChildren(p ? p.end ? PAGES.end(p.L) : buildStep(p.L, p.i) : PAGES[v]()); paintBar(); paintFoot(); scrollTo(0, 0);
    const h = $('h1,h2', main); if (h && touched) h.focus({ preventScroll: true });
  }
  function go(v) { touched = true; if (location.hash.slice(1) !== v) { try { location.hash = v; } catch { /* some frames refuse */ } } if (view !== v) show(v); }
  function start() {
    Study.setKey('study:' + G.id); const S0 = Study.blank();
    document.body.prepend(el('header', { class: 'bar' }, el('div', { class: 'wrap' }, el('button', { type: 'button', class: 'menu', 'aria-haspopup': 'dialog', on: { click: contents } }, icon('menu'), 'Contents'), el('p', { id: 'where', 'aria-live': 'polite' })), el('div', { class: 'wrap seg', 'aria-hidden': 'true' })), main = el('main', { class: 'wrap' }), foot = el('footer', { class: 'foot' }), el('dialog', { id: 'contents', 'aria-label': 'Contents', on: { click: e => { if (e.target.id === 'contents') e.target.close(); } } }));
    document.addEventListener('click', e => { // definitions open under their paragraph
      touched = true; const b = e.target.closest?.('.term'); if (!b) return; const p = b.closest('p,li,div'), open = p.querySelector('.def'), same = open?.dataset.t === b.dataset.term, text = Study.termText(b.dataset.term, at(view)?.L);
      open?.remove(); $$('.term', p).forEach(t => t.setAttribute('aria-expanded', 'false')); if (!same) { p.append(el('span', { class: 'def', 'data-t': b.dataset.term, role: 'note', html: text })); b.setAttribute('aria-expanded', 'true'); }
    });
    document.addEventListener('keydown', e => { if (e.altKey || e.ctrlKey || e.metaKey || $('#contents').open || /INPUT|TEXTAREA/.test(e.target.tagName)) return; const p = at(view); if (!p || p.end) return; if (e.key === 'ArrowRight') go(p.i === p.L.steps.length - 1 ? p.L.id + '-end' : key(p.L, p.i + 1)); if (e.key === 'ArrowLeft' && p.i > 0) go(key(p.L, p.i - 1)); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) Study.send(); });
    addEventListener('hashchange', () => { const v = location.hash.slice(1) || opened; if (v !== view) { touched = true; show(v); } });
    hooks.changed = () => { if (!touched && dueCards().length) show('review'); else if (!touched && single() && S().at && S().at !== view) show(S().at); else if (!touched && !single()) show(view); else { paintBar(); paintFoot(); } };
    const boot = hot => {
      Study.S = Study.merge(Study.merge(S0, Study.readLocal()), hot && hot.v ? hot : null);
      const h = location.hash.slice(1).replace(/^step-(?=\d+$)/, G.lessons[0].id + '-').replace(/^done$/, G.lessons[0].id + '-end'), wanted = at(h) || (PAGES[h] && h !== 'end') ? h : '';
      show(dueCards().length ? 'review' : wanted || (single() ? S().at : '') || home()); opened = view; Study.connect();
    };
    const hot = window.claude?.hot; hot?.snapshot?.(() => S()); if (hot?.ready) hot.ready(boot); else boot(hot?.data);
  }
  Object.assign(Study, { start, go, view: () => view, nameOf });
})();
