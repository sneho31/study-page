/* Reads a built page without a browser and checks its content. Used by check.py: node lint.js page.html -> JSON
   errors have to be fixed. looks are worth a second look and may be fine. numbers are the answers proof.py has to work out again. */
const load = require('./load.js');
const out = { errors: [], looks: [], numbers: [], untaught: {}, stats: {} }, done = () => { process.stdout.write(JSON.stringify(out)); process.exit(0); };
let box, Node_; try { box = load(process.argv[2]); Node_ = box.Node; } catch (e) { const m = String(e.stack).split('\n').slice(0, 3).join(' '); out.errors.push(['page', `The content stops with an error: ${m}`]); done(); }
const { G, CARDS, rng } = box.Study;

/* ---------- helpers ---------- */
const err = (where, m) => out.errors.push([where, m]), look = (where, m) => out.looks.push([where, m]);
const isNode = x => x instanceof Node_;
const flat = s => String(s ?? '').replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (m, a, b) => b || a).replace(/<svg.*?<\/svg>/gs, ' ').replace(/<sup>/g, '^').replace(/<sub>/g, '_').replace(/<(br|li|p|div|dt|dd|tr|td)\b[^>]*>/g, '. ').replace(/<[^>]+>/g, '').replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
const words = s => flat(s).replace(/\{\{.*?\}\}/g, 'x').split(/\s+/).filter(w => /[\wÀ-ž]/.test(w)), count = s => words(s).length;
const sentences = s => flat(s).replace(/\{\{.*?\}\}/g, 'x').replace(/\b(e\.g|i\.e|vs|etc|Fig|fig|no|No|approx)\./g, '$1').split(/(?<=[.?!:])\s+(?=[A-Z“‘(0-9])/).filter(x => /\w/.test(x));
const len = s => flat(s).length, MOVES = ['try', 'problem', 'idea', 'work', 'words', 'solved', 'alone', 'mistake', 'when', 'check'];
const REAL = /[a-zA-Z]{2}/;

/* ---------- wording ---------- */
const STALE = [/\bdelv(e|es|ing)\b/i, /\bcrucial(ly)?\b/i, /\bpivotal\b/i, /\bseamless(ly)?\b/i, /\btapestry\b/i, /\bunlock(s|ing)?\b(?! (the|a|an|its|this) (lock|file|mutex|resource|row|table|door|semaphore))/i, /\bempower/i, /\bgame.chang/i, /\bcutting.edge\b/i, /\bin today[’']s\b/i, /\b(important|worth) (to note|noting)\b/i, /\b(let[’']s )?dive (in|into|deep)/i, /\bdeep dive\b/i, /\bin conclusion\b/i, /\bat its core\b/i, /\bsimply put\b/i, /\bwhether you[’']re\b/i, /\b(is|are|it)(n[’']t|n[’']t| not) (just|only|merely)\b.*\b(but|it[’']s)\b/i, /\bmore than just\b/i, /\bkey takeaways?\b/i, /\b(great|good|nice) (job|work)\b/i, /\bwell done\b/i, /\bcongrat/i, /\b(awesome|amazing)\b/i, /\butili[sz]e[sd]?\b/i, /\bfacilitat/i, /\bholistic\b/i, /\bmyriad\b/i, /\bplethora\b/i, /\b(furthermore|moreover)\b/i, /\badditionally,/i, /\bjourney\b/i, /\bnavigate the\b/i, /\ba testament to\b/i, /\bplays? a (key|vital|central) role\b/i, /\bas an AI\b/i];
function maths(where, s) { for (const m of String(s).matchAll(/\{\{(.+?)\}\}/gs)) { const t = m[1].replace(/"[^"]*"/g, ''), n = c => t.split(c).length - 1; if (n('(') !== n(')') || n('[') !== n(']')) err(where, `Brackets don’t match in the formula {{${m[1]}}}.`); if (/\/\/|\*\*|\\|\^\^|__/.test(t)) err(where, `The formula {{${m[1]}}} has something the kit can’t read. A fraction is a/b, a power is x^2, times is xx.`); } if (/\{\{[^}]*$/.test(String(s))) err(where, `A formula isn’t closed: ${String(s).slice(-40)}`); }
function wording(where, s) {
  maths(where, s);
  const t = flat(s).replace(/`[^`]*`/g, ' ').replace(/\{\{.*?\}\}/g, ' ');
  if (/—|\s–\s/.test(t)) err(where, `Uses a dash to join two thoughts. Write two sentences or use a comma: “${cut(t, /—|\s–\s/)}”`);
  if (/[a-zà-ž]{3}!(\s|$|”)/.test(t)) err(where, `Exclamation mark. Say it plainly: “${cut(t, /!/)}”`);
  if (/\p{Extended_Pictographic}/u.test(t.replace(/[©®™↔↕▶◀✓✔]/g, ''))) err(where, `Emoji in the text: “${t.slice(0, 50)}”`);
  for (const r of STALE) if (r.test(t)) err(where, `Stock phrase “${t.match(r)[0]}”. Say the thing itself: “${cut(t, r)}”`);
  if (/\b(TODO|FIXME|TBD|lorem ipsum)\b/i.test(t)) err(where, `Unfinished: “${t.slice(0, 60)}”`);
  if (/\bundefined\b|\bNaN\b|\[object/.test(t)) err(where, `Broken value in the text: “${t.slice(0, 60)}”`);
}
const cut = (t, r) => { const i = Math.max(0, t.search(r)); return t.slice(Math.max(0, i - 25), i + 30); };

/* ---------- every sum in the text is worked out again ---------- */
function sums(where, s) {
  const clean = String(s ?? '').replace(/<[^>]+>/g, ' ').replace(/[\u00a0\u202f]/g, ' ').replace(/−/g, '-').replace(/×|·|\bxx\b/g, '*').replace(/÷/g, '/').replace(/²/g, '^2').replace(/³/g, '^3').replace(/≈/g, '=').replace(/\bsqrt\(/g, '√(').replace(/[A-Za-zÀ-žα-ω_“”’'"|][\wÀ-ž]*/g, '¤');
  for (const run of clean.match(/[\d.,%+\-*/()=^√ ]+/g) || []) {
    if (!run.includes('=') || !/[+\-*/^√]/.test(run)) continue;
    const parts = run.split('=').map(p => p.trim().replace(/[.,]+$/, '').replace(/^[.,]+/, '').trim()), vals = parts.map(value); let last = null;
    if (parts.some(p => /(^|[^\d.])0\d/.test(p)) || parts.every(p => !p || /^[01\s+\-*/()]+$/.test(p) && /[01]{2,}/.test(p))) continue; // binary numbers
    vals.forEach((v, i) => { if (v == null) { last = null; return; } if (last != null && !same(vals[last], v, parts[last], parts[i])) err(where, `This sum is wrong: ${parts[last]} = ${parts[i]} (it comes to ${+vals[last].toFixed(6)})`); last = i; });
  }
}
function value(p) {
  if (!/\d/.test(p)) return null; let t = p.replace(/(\d),(?=\d{3}(\D|$))/g, '$1'); if (t.includes(',')) return null;
  for (let k = 0; k < 6; k++) { const a = (t.match(/\(/g) || []).length, b = (t.match(/\)/g) || []).length; if (a > b && /^\(/.test(t)) t = t.slice(1).trim(); else if (b > a && /\)$/.test(t)) t = t.slice(0, -1).trim(); else break; }
  t = t.replace(/(\d+(?:\.\d+)?)%/g, '($1/100)').replace(/√/g, 'Math.sqrt').replace(/\^/g, '**'); if (/\d\s+\d|\)\s*[\d(]|\d\s*\(/.test(t.replace(/Math\.sqrt\(/g, ''))) return null;
  try { const v = Function(`"use strict";return (${t})`)(); return typeof v === 'number' && Number.isFinite(v) ? v : null; } catch { return null; }
}
const same = (a, b, pa, pb) => { const tol = p => { const m = p.match(/^-?\d[\d,]*(?:\.(\d+))?(%?)$/); return m ? .5 * 10 ** -(m[1] || '').length * (m[2] ? .01 : 1) : 0; }; return Math.abs(a - b) <= Math.max(tol(pa), tol(pb)) * 1.02 + 1e-9 * Math.max(1, Math.abs(a)); };

/* ---------- questions ---------- */
const all = []; let arranged = 0, longest = 0; const places = [];
function options(where, q, o = {}) {
  const xs = q.options || []; all.push({ where, q });
  if (xs.length < 2 || xs.length > 5) err(where, `${xs.length} options. Three good ones are enough, two or four are fine.`);
  if (xs.filter(x => x.ok).length !== 1) err(where, `${xs.filter(x => x.ok).length} options are marked right. There has to be exactly one: “${flat(q.q || q.prompt).slice(0, 50)}”`);
  const seen = new Set(); xs.forEach(x => {
    const t = flat(x.t); if (!t) err(where, 'An option has no text.'); if (seen.has(t)) err(where, `The option “${t}” is there twice.`); seen.add(t);
    if (/\b(all|none|both) of (the|these)\b|\ball the above\b/i.test(t)) err(where, `“${t}” gives the answer away or asks two things. Use a real mistake instead.`);
    else if (/^(both|neither)( of them)?\.?$/i.test(t)) look(where, `“${t}” often gives the answer away. Keep it only if it’s a real answer here.`);
    if (!x.ok && len(x.why) < 12) err(where, `The wrong option “${t}” doesn’t say why it’s wrong.`);
    if (x.ok && len(x.why) < 6 && !q.why && !o.quiet) err(where, `The right option “${t}” doesn’t say why it’s right.`);
    if (/\b(option|answer|choice) [A-D]\b/i.test(flat(x.why))) err(where, `“${cut(flat(x.why), /\b(option|answer|choice) [A-D]\b/i)}” names an option by letter, but the page mixes the order.`);
    if (count(x.why) > 65) look(where, `The reason for “${t.slice(0, 30)}” is ${count(x.why)} words. About 40 is enough.`);
  });
  const w = xs.filter(x => !x.ok).map(x => flat(x.why)); if (!o.auto && w.length > 1 && w[0] && new Set(w).size < w.length) err(where, 'Two wrong options share the same reason. Each mistake needs its own.');
  if (/\b(not|except|never)\b/i.test(flat(q.q || q.prompt)) && /\bNOT\b|\bEXCEPT\b/.test(flat(q.q || q.prompt))) look(where, 'Asks which one is NOT true. Ask for the true one.');
  const ok = xs.find(x => x.ok); if (!ok) return; const L = len(ok.t), W = Math.max(...xs.filter(x => !x.ok).map(x => len(x.t)), 1), short = box.Study.compact(xs.map(x => x.t));
  if (!short || o.card) { if (!q.fixed) { arranged++; if (L > W * 1.08) longest++; if (L > W * 1.7 && L > 30) look(where, `The right option is much longer than the others, so it can be guessed: “${flat(ok.t)}”`); } }
  else if (xs.length === 3 && !o.auto) places.push(xs.indexOf(ok));
}
function num(where, q, id, made) {
  all.push({ where, q }); if (typeof q.num !== 'number' || !Number.isFinite(q.num)) { err(where, `The answer to “${flat(q.q || q.name)}” isn’t a number: ${q.num}`); return; }
  if (q.wrong && typeof q.wrong === 'object') { for (const k in q.wrong) { if (!made && Math.abs(+k.replace('−', '-') - q.num) < 1e-9) err(where, `The right answer ${q.num} is also listed as wrong.`); if (Number.isNaN(+k.replace('−', '-'))) err(where, `“${k}” in wrong isn’t a number.`); if (len(q.wrong[k]) < 8) err(where, `The wrong answer ${k} has no reason.`); } }
  if (!q.wrong && !q.else) look(where, `No reason for any wrong number in “${flat(q.q || q.name).slice(0, 40)}”. Add the slips you expect: wrong: {12: '…'}`);
  if (!Number.isInteger(q.num) && String(q.num).replace(/^.*\./, '').length > 3 && q.near == null) look(where, `The answer ${q.num} needs a tolerance: near: .01`);
  if (id) out.numbers.push({ id: unique(id), asks: flat(q.q || q.name || ''), num: q.num, near: q.near ?? (Number.isInteger(q.num) ? 1e-6 : .006) });
}
const ids = {}, unique = id => { ids[id] = (ids[id] || 0) + 1; return ids[id] > 1 ? `${id} (${ids[id]})` : id; };
function one(where, q, id, o) { if (q.num != null) num(where, q, id, o?.made); else if (q.options) options(where, q, o); else err(where, `A question has neither options nor num: “${flat(q.q || q.prompt || '').slice(0, 50)}”`); }
const cardId = (L, c) => String(c).includes('.') ? c : L.id + '.' + c;
function uses(where, L, c) { if (c && !CARDS[cardId(L, c)]) err(where, `card: '${c}' doesn’t exist in cards: ${Object.keys(L.cards).join(', ')}`); }

/* what each exercise needs */
function exercise(where, a, L, sid) {
  const o = a.o || {}; uses(where, L, o.card); for (const k in o.cards || {}) uses(where, L, o.cards[k]);
  switch (a.kind) {
    case 'stack': a.parts.forEach(p => exercise(where, p, L, sid)); break;
    case 'pick': options(where, o); break;
    case 'number': num(where, o, sid); break;
    case 'write': if (!o.points?.length || o.points.length < 2) err(where, 'A written answer needs at least two marking points.'); if (!o.model) err(where, 'A written answer needs a model answer.'); if (o.points?.length > 6) look(where, `${o.points.length} marking points. Four is plenty.`); break;
    case 'cards': a.ids.forEach(c => uses(where, L, c)); if (a.ids.length < 2) err(where, 'The check needs at least two questions.'); if (a.ids.length > 5) look(where, `${a.ids.length} questions in one check. Three is enough, the rest comes back in practice.`); break;
    case 'play': { const asks = o.frames.filter(f => f.ask); if (o.frames.length < 2) err(where, 'A run needs at least two frames.'); if (!asks.length) err(where, 'Nothing is asked during the run. Ask what comes next before showing it.'); o.frames.forEach((f, i) => { if (!f.say && !f.ask && !f.set) err(where, `Frame ${i + 1} is empty.`); if (f.ask) { uses(where, L, f.ask.card); one(where, { why: 'x', ...f.ask }, `${sid} frame ${i + 1}`, { quiet: true, auto: true }); } }); break; }
    case 'sort': if (o.items.length < 3) err(where, 'Sorting needs at least three cases.'); o.items.forEach(it => { uses(where, L, it.card); if (!o.bins.includes(it.bin)) err(where, `“${flat(it.t).slice(0, 40)}” belongs to “${it.bin}”, which isn’t one of the groups.`); if (len(it.why) < 12) err(where, `No reason for “${flat(it.t).slice(0, 40)}”.`); for (const b of o.bins) if (b !== it.bin && !it.not?.[b] && !it.hint) err(where, `“${flat(it.t).slice(0, 40)}” doesn’t say why it isn’t ${b}. Add not: {'${b}': '…'}`); }); o.bins.forEach(b => { if (!o.items.some(it => it.bin === b)) look(where, `No case belongs to “${b}”.`); }); all.push({ where, q: { q: o.prompt, options: o.items } }); break;
    case 'order': if (o.items.length < 3) err(where, 'Ordering needs at least three lines.'); o.items.concat(o.extra || []).forEach((it, i) => { if (len(it.why) < 1) err(where, `The line “${flat(it.t).slice(0, 40)}” has no reason for being tapped too early.`); }); all.push({ where, q: { q: o.prompt, options: o.items } }); break;
    case 'spot': if (!(o.wrong >= 0 && o.wrong < o.lines.length)) err(where, `wrong: ${o.wrong} isn’t one of the ${o.lines.length} lines (the first is 0).`); if (!o.why) err(where, 'The mistake isn’t explained. Add why.'); o.lines.forEach((l, i) => { if (i !== o.wrong && !o.check?.[i]) look(where, `Line ${i} is fine, but nothing says why. Add check: {${i}: '…'}`); }); all.push({ where, q: { q: o.prompt, options: [] } }); break;
    case 'fill': { let gaps = 0; o.rows.forEach((r, y) => { if (r.length !== o.head.length) err(where, `Row ${y + 1} has ${r.length} cells, the head has ${o.head.length}.`); r.forEach((c, x) => { if (c && typeof c === 'object' && !isNode(c) && (c.num != null || c.options)) { gaps++; uses(where, L, c.card); const row = r[0] && typeof r[0] === 'object' ? y + 1 : r[0]; one(where, { q: `${row} ${o.head[x]}`, why: 'x', ...c }, `${sid} ${flat(row)} ${flat(o.head[x])}`, { quiet: true, auto: true }); } }); }); if (!gaps) err(where, 'The table has no gaps.'); if (o.head.length > 6) look(where, `${o.head.length} columns are tight on a phone. Five fit well.`); break; }
    case 'solve': solve(where, o, L, sid); if (o.make) for (let k = 0; k < 40; k++) { let r; try { r = o.make(rng('lint' + k)); } catch (e) { err(where, `make() stops with an error: ${e.message}`); break; } if (!solve(where + ' (make)', r, L)) break; } break;
    case 'tune': { const v = {}, grid = [[]]; o.vars.forEach(x => { if (!(x.step > 0) || x.min >= x.max) err(where, `${x.name}: min, max and step don’t work together.`); }); let combos = [{}]; o.vars.forEach(x => { const vals = []; for (let y = x.min; y <= x.max + 1e-9 && vals.length < 60; y += x.step) vals.push(+y.toFixed(6)); combos = combos.flatMap(c => vals.map(y => ({ ...c, [x.k]: y }))).slice(0, 4000); }); let hits = 0, start = false; try { start = o.see(Object.fromEntries(o.vars.map(x => [x.k, x.from]))).hit; for (const c of combos) { const r = o.see(c); if (r.hit) hits++; (r.rows || []).forEach(([n, y]) => { if (typeof y === 'number' && !Number.isFinite(y)) throw Error(`${n} is ${y} at ${JSON.stringify(c)}`); }); } if (!hits) err(where, 'No setting reaches the goal.'); if (start) err(where, 'The goal is already reached at the start.'); } catch (e) { err(where, `see() stops with an error: ${e.message}`); } if (!o.why) err(where, 'What the student finds isn’t explained. Add why.'); all.push({ where, q: { q: o.prompt, options: [] } }); break; }
    case 'trace': case 'paper': case 'spotTrace': case 'tuneGuess': all.push({ where, q: { q: o.prompt || '', options: [] } }); break;
    case 'pairs': if (a.rows.length > 8) look(where, `${a.rows.length} pairs. Six fit on a phone.`); break;
    case 'html': break;
    default: if (a.mount && !['map', 'peek', 'sumBars', 'duo'].includes(a.kind) && !DRAWN.includes(a.kind)) look(where, `Your own exercise “${a.kind || 'without a kind'}”. check.py can’t press it, so press every path yourself.`);
  }
}
const DRAWN = ['cells', 'tree', 'flow', 'ring', 'sequence', 'plot', 'codeview', 'codes', 'gantt', 'hbars', 'tab', 'time', 'photo', 'own'];
function solve(where, o, L, sid) { const n = out.errors.length, asks = (o.steps || []).filter(s => s.num != null || s.options); if (!o.steps?.length) err(where, 'No steps.'); else if ((o.given || 0) >= o.steps.length || !asks.length) err(where, 'Every step is already solved. Leave at least one for the student.'); (o.steps || []).forEach((s, i) => { if (!s.name) err(where, `Step ${i + 1} has no name. Say what is done: “Find the change”.`); if (s.work == null) err(where, `“${s.name}” has no work: the line that appears when it’s solved.`); if (s.num != null || s.options) { uses(where, L, s.card); one(where, { why: 'x', ...s }, sid && i >= (o.given || 0) ? `${sid} ${flat(s.name)}` : null, { quiet: true, auto: true, made: !sid || !!o.make }); } sums(where, s.work); sums(where, s.why); }); return out.errors.length === n; }

/* ---------- walk the guide ---------- */
if (!/^[a-z0-9][a-z0-9-]+$/.test(G.id || '')) err('guide.js', `id has to be lowercase words with hyphens. Saved progress hangs on it: “${G.id}”`);
if (!G.title || G.title === 'Study guide') err('guide.js', 'The guide needs a title.');
if (!G.lessons.length) { err('lessons', 'No lessons.'); done(); }
if (G.lessons.length > 2 && !G.about) look('guide.js', 'about is empty. One sentence on what the guide is about.');
const names = new Set(), order_ = {}; let asked = 0, steps = 0, stepWords = 0;
G.lessons.forEach((L, n) => {
  const w = L.id || `lesson ${n + 1}`, moves = L.steps.map(s => s.move), big = L.steps.length >= 8;
  if (!/^[a-z][a-z0-9]*$/.test(L.id || '')) err(w, `id has to be one short lowercase word, like rr or stack: “${L.id}”`); if (names.has(L.id)) err(w, 'Two lessons have this id.'); names.add(L.id); order_[L.id] = n;
  if (!L.title) err(w, 'No title.'); else if (count(L.title) > 7 || len(L.title) > 42) look(w, `The title is long for a phone: “${L.title}”`);
  if (!L.can) err(w, 'can is missing: what you can do after it, starting with a verb.');
  L.needs.forEach(x => { if (order_[x] == null) err(w, `needs '${x}', but that isn’t an earlier lesson.`); });
  if (L.steps.length < 3 || L.steps.length > 12) err(w, `${L.steps.length} steps. Small lessons have 4 to 7, big ones 8 to 11.`);
  if (moves[0] !== 'try') err(w, 'The first step has to be move: \'try\': a guess before any teaching.'); if (moves.at(-1) !== 'check') err(w, 'The last step has to be move: \'check\'.'); if (!moves.includes('idea')) err(w, 'No step with move: \'idea\'.');
  if (big) for (const m of ['work', 'words', 'mistake', 'when']) if (!moves.includes(m)) err(w, `A big lesson also needs move: '${m}'.`); if (big && !moves.includes('alone')) look(w, 'No step where you do one alone.');
  if (!big && L.steps.length < 4) look(w, 'Only three steps. Is it a lesson, or a card in another lesson?');
  const cs = Object.entries(L.cards); if (cs.length < (big ? 3 : 2)) err(w, `${cs.length} cards. ${big ? 'A big lesson needs at least 3' : 'A small one needs at least 2'}, so there’s something to come back to.`);
  if (L.probe && !L.cards[L.probe]) err(w, `probe: '${L.probe}' isn’t one of the cards.`);
  if (L.recall.length < 2) err(w, 'recall needs at least two rows for the cram sheet.'); L.recall.forEach(r => { if (!Array.isArray(r) || !r[0] || !r[1]) err(w, 'A recall row has to be [question, answer].'); else if (count(r[1]) > 34) look(w, `Cram answer of ${count(r[1])} words: “${flat(r[0]).slice(0, 40)}”. Under 30 can be said out loud.`); });
  if (!L.notes.length) err(w, 'notes is empty. List what was fixed, added, moved or kept, with the slide.'); L.notes.forEach(r => { if (!Array.isArray(r) || r.length !== 3 || r.some(x => !x)) err(w, 'A notes row has to be [what changed, where in the notes, what you did].'); });
  const used = new Set();
  L.steps.forEach((s, i) => {
    const id = `${L.id}-${i + 1}`, t = [].concat(s.text || []).join(' '); steps++;
    if (!MOVES.includes(s.move)) err(id, `move: '${s.move}' isn’t one of ${MOVES.join(', ')}.`); if (!s.title) err(id, 'No title.'); else if (count(s.title) > 10) look(id, `The title is ${count(s.title)} words. Under 9 fits on two lines.`);
    if (/^[A-Z]\S*( [A-Z]\S*){2,}$/.test(flat(s.title))) look(id, `Title Case: “${s.title}”. Only the first word and names get a capital.`);
    const wc = count(t); stepWords += wc; if (wc > 50) err(id, `The text is ${wc} words. Keep a step under 45: move a part to its own step, or into the feedback.`); else if (wc > 42) look(id, `The text is ${wc} words. Can a sentence go?`);
    sentences(t).forEach(x => { if (count(x) > 28) err(id, `A sentence of ${count(x)} words. Split it: “${x.slice(0, 60)}…”`); else if (count(x) > 23) look(id, `A long sentence (${count(x)} words): “${x.slice(0, 50)}…”`); });
    if (!s.ask && !s.show && !s.text) err(id, 'The step is empty.'); if (s.ask) asked++; else look(id, 'Nothing to do on this step. Can the student predict, choose or work something out?');
    if (i === 0 && s.ask && !['pick', 'number', 'peek'].includes(s.ask.kind)) look(id, 'The opening question should be one quick guess.'); if (i === 0 && !s.ask) err(id, 'The first step has to ask something.');
    if (s.show?.kind) { if (!s.show.mount) err(id, 'show isn’t a picture.'); if (s.show.kind === 'stack') s.show.parts.forEach(p => { if (p.kind === 'pairs') exercise(id, p, L, id); }); else if (s.show.kind === 'pairs') exercise(id, s.show, L, id); } else if (s.show) err(id, 'show has to be a picture like cells({...}).');
    if (s.ask) { if (!s.ask.mount) err(id, 'ask has to be an exercise like pick({...}).'); else exercise(id, s.ask, L, id); }
    const c = JSON.stringify(s, (k, v) => typeof v === 'function' ? undefined : v) || ''; for (const m of c.matchAll(/"card":"([\w.]+)"/g)) used.add(cardId(L, m[1])); if (s.ask?.kind === 'cards') s.ask.ids.forEach(k => used.add(cardId(L, k))); if (s.ask?.o?.cards) Object.values(s.ask.o.cards).forEach(k => used.add(cardId(L, k)));
  });
  for (let i = 2; i < L.steps.length; i++) if (['pick'].includes(L.steps[i].ask?.kind) && L.steps[i - 1].ask?.kind === 'pick' && L.steps[i - 2].ask?.kind === 'pick') { look(`${L.id}-${i + 1}`, 'The third choose-one step in a row. Let the student order, sort, fill in or work something out.'); break; }
  cs.forEach(([k, c]) => {
    const id = `${L.id}.${k}`; if (!c.point) err(id, 'point is missing: the one thing this question tests, as a statement.'); if (!used.has(id)) look(id, 'No step uses this card, so it can’t come back before practice. Add card: \'' + k + '\' to the step that teaches it.');
    if (!c.make) { cardCheck(id, c, id, true); return; } const seen = new Set(); let luck = 0;
    for (let i = 0; i < 60; i++) { let q; try { q = c.make(rng('lint' + i)); } catch (e) { err(id, `make() stops with an error: ${e.message}`); return; } const before = out.errors.length; seen.add(flat(q.q) + JSON.stringify((q.options || []).map(o => o.t))); if (q.part) return; cardCheck(id, q, null, i === 0); if (q.num != null && typeof q.wrong === 'object' && Object.keys(q.wrong).some(k => Math.abs(+k.replace('−', '-') - q.num) < 1e-9)) luck++; if (out.errors.length > before) { err(id, `(that came from make, try ${i + 1}: “${flat(q.q).slice(0, 70)}”)`); return; } }
    if (luck > 3) look(id, `In ${luck} of 60 tries a listed slip gives the right answer, so it can be right for the wrong reason. Change the ranges.`);
    if (seen.size < 5) look(id, `make() gives only ${seen.size} different questions.`);
  });
});
function cardCheck(id, q, nid, first) {
  if (!q.q) err(id, 'The question has no text (q).'); wording(id, q.q); [q.why, ...(q.options || []).flatMap(o => [o.t, o.why]), ...Object.values(typeof q.wrong === 'object' ? q.wrong : {})].forEach(s => { if (s) { sums(id, s); if (first) wording(id, s); } });
  if (q.num != null) num(id, q, nid, !nid); else if (q.options) { const a = [arranged, longest]; options(id, q, { card: true }); if (!first) [arranged, longest] = a; } else if (!q.points) err(id, 'The card needs options, num or points.'); if (q.points && !q.model) err(id, 'A written card needs a model answer.'); if (!first) all.pop();
}

/* every string in the lessons */
const SKIP = new Set(['id', 'move', 'card', 'cards', 'probe', 'kind', 'needs', 'seed', 'roads', 'links', 'hot', 'bad', 'dim', 'path', 'mark', 'k', 'svg', 'mount', 'G', 'at', 'code', 'name_', 'cls']);
function strings(x, where, f, depth = 0, key = '') { if (x == null || depth > 14 || isNode(x) || typeof x === 'function') return; if (typeof x === 'string') { if (REAL.test(x) || /[=]/.test(x)) f(x, key); return; } if (Array.isArray(x)) return x.forEach(y => strings(y, where, f, depth + 1, key)); if (typeof x === 'object') for (const k in x) if (!SKIP.has(k)) strings(x[k], where, f, depth + 1, k); }
G.lessons.forEach(L => {
  L.steps.forEach((s, i) => { const id = `${L.id}-${i + 1}`; strings({ title: s.title, text: s.text, show: s.show?.o || s.show?.s || s.show?.rows || s.show?.parts, ask: s.ask?.o || s.ask?.s || s.ask?.parts }, id, x => { wording(id, x); sums(id, x); }); });
  strings({ why: L.why, can: L.can, terms: L.terms, recall: L.recall, notes: L.notes, keep: L.keep }, L.id, x => { wording(L.id, x); sums(L.id, x); });
});
strings(G.exam, 'exam', x => { wording('exam', x); sums('exam', x); }); strings({ a: G.about, n: G.notes }, 'guide.js', x => { wording('guide.js', x); sums('guide.js', x); });

/* definitions */
const defs = {}; G.lessons.forEach(L => { for (const t in L.terms) defs[t.toLowerCase()] = L; }); const usedT = new Set();
const spoken = (x, f, d = 0) => { if (x == null || d > 14 || isNode(x)) return; if (typeof x === 'string' || typeof x === 'function') return f(String(x)); if (typeof x === 'object') for (const k in x) if (k !== 'G' && k !== 'mount') spoken(x[k], f, d + 1); };
G.lessons.forEach(L => { let s = ''; spoken([L.steps, L.cards, L.recall, L.notes, L.can], x => { s += '\n' + x; }); for (const m of s.matchAll(/\[\[([A-Za-zÀ-ž][^\]|"',]*)(?:\|[^\]]+)?\]\]/g)) { const k = m[1].toLowerCase(); usedT.add(k); if (!defs[k]) err(L.id, `[[${m[1]}]] has no definition in terms.`); } });
for (const t in defs) if (!usedT.has(t)) look(defs[t].id, `“${t}” is defined but never shown. Put [[${t}]] in the text where it first comes up.`);

/* exam */
if (G.exam) { const Q = G.exam.questions || []; if (Q.length < 2) look('exam', 'Fewer than two exam questions.'); const seen = new Set(); Q.forEach((q, i) => { const w = `exam ${q.id || i + 1}`; if (!q.id || seen.has(q.id)) err(w, 'Every exam question needs its own id.'); seen.add(q.id); if (!q.q || !q.model) err(w, 'Needs q and model.'); if (!q.points?.length || q.points.some(p => !Array.isArray(p) || !(p[1] > 0))) err(w, 'points has to be a list of [text, marks].'); if (q.lesson && !names.has(q.lesson)) err(w, `lesson: '${q.lesson}' doesn’t exist.`); if (!q.lesson) look(w, 'No lesson to go back to.'); }); }
else if (G.lessons.length > 1) err('guide.js', 'No exam questions. Add exam: {questions: [...]}, written like the course’s own.');

/* the whole set */
if (arranged >= 8 && longest / arranged > .4) err('questions', `The right option is the longest in ${longest} of ${arranged} questions, so length gives it away. Shorten right ones or give the wrong ones real detail until it’s under 40%.`);
if (places.length >= 8) [0, 1, 2].forEach(p => { const n = places.filter(x => x === p).length; if (n / places.length > .55) err('questions', `In ${n} of ${places.length} short questions the right answer is number ${p + 1}. Move some.`); });
if (asked / steps < .75) err('steps', `Only ${asked} of ${steps} steps ask for something. Aim for almost all of them.`);
/* words that are asked but never taught */
const stem = w => w.toLowerCase().replace(/(ization|isation|ing|ed|es|s|ly)$/, ''), COMMON = new Set('about above after again against almost along already also always among another answer around arrive because become before begin behind being below between both bring build called cannot change choose comes compare could different doing done during each either else enough even every exactly example first follow found from given gives goes going happen happens hasn have having here instead into isn just keep know large last later least leave left less like likely little long look make makes many mean means might more most much must need needs never next none nothing number often once only order other others over place point question quite rather reach really result right same second should show since small some something start still stop such sure take takes tell than that their them then there these they thing think third this those three through time times together true turn under until used uses using usually value very want wants wasn were what when where which while whole will with without word words work works would write wrong your'.split(' ').map(stem));
G.lessons.forEach((L, n) => { const taught = new Set(); G.lessons.slice(0, n + 1).forEach(M => strings([M.steps, M.terms, M.recall, M.title], '', x => (flat(x).match(/[A-Za-zÀ-ž]{5,}/g) || []).forEach(w => taught.add(stem(w))))); const miss = new Set(); for (const k in L.cards) { const c = L.cards[k]; let q = c; try { if (c.make) q = c.make(rng('x')); } catch { continue; } const src = [q.q, ...(q.options || []).filter(o => o.ok).map(o => o.t), ...(q.points || [])].map(flat).join(' '); (src.match(/[A-Za-zÀ-ž]{5,}/g) || []).forEach(w => { if (!taught.has(stem(w)) && !COMMON.has(stem(w))) miss.add(w); }); } if (miss.size) out.untaught[L.id] = [...miss]; });

out.stats = { lessons: G.lessons.length, steps, asked, cards: Object.keys(CARDS).length, questions: all.length, exam: G.exam?.questions?.length || 0, minutes: G.lessons.reduce((a, l) => a + l.minutes, 0), wordsPerStep: Math.round(stepWords / steps), longest: arranged ? Math.round(longest / arranged * 100) : 0, ids: G.lessons.map(l => l.id), stepIds: G.lessons.flatMap(l => l.steps.map((s, i) => `${l.id}-${i + 1}`)), cardIds: Object.keys(CARDS), title: G.title, id: G.id };
done();
