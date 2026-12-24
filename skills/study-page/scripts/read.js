/* Prints a guide the way a student meets it, for the cold read: node read.js page.html [lesson ...] */
const { Study } = require('./load.js')(process.argv[2]), { G, rng } = Study, only = process.argv.slice(3), L_ = [];
const flat = s => String(s ?? '').replace(/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g, (m, a, b) => `${b || a}*`).replace(/<sup>/g, '^').replace(/<sub>/g, '_').replace(/<li\b[^>]*>/g, ' - ').replace(/<\/(p|div|tr)>|<br>/g, ' / ').replace(/<[^>]+>/g, '').replace(/[\s\u00a0]+/g, ' ').trim(), say = (s = '') => L_.push(s), list = a => [].concat(a || []).map(flat).join(' ');
const ask = (q, pad = '     ') => {
  if (q.num != null) { say(`${pad}ASK  ${flat(q.q || q.name)}`); say(`${pad}     answer ${q.num}${q.unit ? ' ' + q.unit : ''}. ${list(q.why)}`); if (q.wrong && typeof q.wrong === 'object') for (const k in q.wrong) say(`${pad}     ${k}: ${flat(q.wrong[k])}`); if (q.else) say(`${pad}     anything else: ${flat(q.else)}`); return; }
  say(`${pad}ASK  ${flat(q.prompt || q.q)}`); (q.options || []).forEach(o => say(`${pad}     ${o.ok ? '✓' : '·'} ${flat(o.t)}  ->  ${o.head ? flat(o.head) + ' ' : ''}${list(o.why)}`));
};
const picture = s => { if (!s) return ''; const o = s.o || {}; if (s.kind === 'stack') return s.parts.map(picture).join(' + '); if (s.kind === 'pairs') return 'words: ' + s.rows.map(r => r.map(flat).join(' = ')).join('; '); if (s.kind === 'html') return typeof s.s === 'function' ? 'html' : flat(s.s); const d = JSON.stringify(o, (k, v) => typeof v === 'function' ? '…' : v) || ''; return `${s.kind} ${d.length > 330 ? d.slice(0, 330) + '…' : d}`; };
function exercise(a, pad = '     ') {
  const o = a?.o || {}; if (!a) return;
  switch (a.kind) {
    case 'pick': ask(o, pad); if (typeof o.after === 'string') say(`${pad}THEN ${flat(o.after)}`); break;
    case 'number': ask(o, pad); break;
    case 'stack': a.parts.forEach(p => exercise(p, pad)); break;
    case 'html': say(pad + picture(a)); break;
    case 'play': if (o.begin) say(`${pad}${flat(o.begin)}`); o.frames.forEach((f, i) => { say(`${pad}${i + 1}. ${flat(f.say)}`); if (f.ask) ask(f.ask, pad + '   '); }); say(`${pad}END  ${list(o.end)}`); break;
    case 'sort': say(`${pad}SORT ${flat(o.prompt)} [${o.bins.join(' | ')}]`); o.items.forEach(i => say(`${pad}     ${flat(i.t)} -> ${i.bin}. ${flat(i.why)}${i.not ? ' ' + Object.entries(i.not).map(([k, v]) => `(${k}: ${flat(v)})`).join(' ') : ''}`)); if (o.end) say(`${pad}END  ${list(o.end)}`); break;
    case 'order': say(`${pad}ORDER ${flat(o.prompt)}`); o.items.forEach((i, k) => say(`${pad}     ${k + 1}. ${flat(i.t)}   (too early: ${flat(i.why)})`)); (o.extra || []).forEach(i => say(`${pad}     doesn’t belong: ${flat(i.t)}   (${flat(i.why)})`)); say(`${pad}END  ${list(o.end)}`); break;
    case 'fill': if (o.prompt) say(`${pad}${flat(o.prompt)}`); say(`${pad}TABLE ${o.head.map(flat).join(' | ')}`); o.rows.forEach(r => { say(`${pad}     ${r.map(c => c && typeof c === 'object' ? (c.num != null ? `[${c.num}]` : `[${flat(c.options.find(x => x.ok).t)}]`) : flat(c)).join(' | ')}`); r.forEach(c => { if (c && typeof c === 'object' && (c.wrong || c.why)) say(`${pad}        ${flat(c.q)} ${typeof c.wrong === 'object' ? Object.entries(c.wrong).map(([k, v]) => `${k}: ${flat(v)}`).join(' ') : ''} ${list(c.why)}`); }); }); say(`${pad}END  ${flat(o.headline || '')} ${list(o.end)}`); break;
    case 'solve': say(`${pad}SOLVE ${flat(o.q)}`); (o.steps || []).forEach((s, i) => { if (i < (o.given || 0) || (s.num == null && !s.options)) say(`${pad}     shown: ${flat(s.name)}: ${flat(s.work)} ${flat(s.note || s.why)}`); else { ask({ ...s, q: s.q || s.name + '?' }, pad); say(`${pad}     line: ${flat(s.work)}`); } }); say(`${pad}END  ${list(o.end)}${o.make ? ' (another one with new numbers)' : ''}`); break;
    case 'spot': say(`${pad}FIND THE MISTAKE ${flat(o.prompt || '')}`); o.lines.forEach((l, i) => say(`${pad}     ${i === o.wrong ? '✗' : ' '} ${flat(l)}${o.check?.[i] ? `   (fine: ${flat(o.check[i])})` : ''}`)); say(`${pad}END  ${flat(o.head)} ${list(o.why)}`); break;
    case 'tune': say(`${pad}TRY  ${flat(o.prompt)} (${o.vars.map(v => `${v.name} ${v.min} to ${v.max}`).join(', ')})`); say(`${pad}END  ${flat(o.head)} ${list(o.why)} ${typeof o.after === 'string' ? flat(o.after) : ''}`); break;
    case 'write': say(`${pad}WRITE ${flat(o.q)}`); say(`${pad}     model: ${typeof o.model === 'string' ? flat(o.model) : '(own layout)'}`); o.points.forEach(p => say(`${pad}     [ ] ${flat(p)}`)); break;
    case 'cards': say(`${pad}CHECK ${a.ids.join(', ')}`); break;
    default: say(`${pad}${a.kind}: ${flat(o.prompt || o.begin || '')} ${flat(o.end || '')} ${flat(o.head || '')} ${list(o.why)}`);
  }
}
G.lessons.filter(L => !only.length || only.includes(L.id)).forEach(L => {
  say(`\n######## ${L.title} (${L.id}, ${L.minutes} min)${L.needs.length ? `, after ${L.needs.join(', ')}` : ''}`); if (L.why) say(flat(L.why));
  L.steps.forEach((s, i) => { say(`\n${L.id}-${i + 1}  ${s.move.toUpperCase()}  ${flat(s.title)}`); if (s.text) say('     ' + list(s.text)); if (s.show) say('     PICTURE ' + picture(s.show)); exercise(s.ask); });
  if (Object.keys(L.terms).length) { say('\nDefinitions (open when * is tapped)'); for (const t in L.terms) say(`     ${t}: ${flat(L.terms[t])}`); }
  say('\nCards'); for (const k in L.cards) { let c = L.cards[k]; const p = c.point; if (c.make) c = c.make(rng('read')); say(`  ${L.id}.${k}: ${flat(p)}`); if (c.part) say('     (a whole exercise with new numbers)'); else if (c.points) exercise({ kind: 'write', o: c }); else ask(c); }
  say('\nCram sheet'); L.recall.forEach(r => say(`     ${flat(r[0])}  ->  ${flat(r[1])}`)); say('\nWhat I changed'); L.notes.forEach(r => say(`     ${r.map(flat).join(' | ')}`));
});
if (!only.length && G.exam) { say('\n######## Exam practice'); G.exam.questions.forEach(q => { say(`\n${q.id} (${flat(q.from || '')}, ${q.points.reduce((a, p) => a + p[1], 0)} marks)  ${flat(q.q)}`); say(`     model: ${typeof q.model === 'string' ? flat(q.model) : '(own layout)'}`); q.points.forEach(p => say(`     [${p[1]}] ${flat(p[0])}`)); }); }
if (!only.length) { say('\n######## Start page and notes'); say(flat(G.about)); say(flat(G.notes?.lead)); (G.notes?.list || []).forEach(r => say(`     ${r.map(flat).join(' | ')}`)); say(flat(G.notes?.sources)); }
console.log(L_.join('\n'));
