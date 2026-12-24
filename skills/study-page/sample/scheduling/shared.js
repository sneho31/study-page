/* Shared by every lesson: runs a schedule, so the charts, the answers and the wrong-answer reasons all come from the same place.
   jobs: {P1:[arrives, burst, priority]}. by: 'fcfs', 'sjf', 'srtf', 'rr' (with q), 'priority' */
function schedule(jobs, by, q = 3) {
  const names = Object.keys(jobs), left = {}, first = {}, end = {}, spans = [], log = []; names.forEach(n => { left[n] = jobs[n][1]; });
  const byArrival = names.slice().sort((a, b) => jobs[a][0] - jobs[b][0]), queue = []; let t = 0;
  const arrive = (from, to) => byArrival.forEach(n => { if (jobs[n][0] > from && jobs[n][0] <= to) queue.push(n); });
  arrive(-1, 0);
  while (Object.keys(end).length < names.length) {
    if (!queue.length) { arrive(t, t + 1); t++; continue; }
    const key = { sjf: n => jobs[n][1], srtf: n => left[n], priority: n => jobs[n][2] }[by], before = queue.slice();
    const p = key ? queue.reduce((a, b) => key(b) < key(a) ? b : a) : queue[0]; queue.splice(queue.indexOf(p), 1);
    const run = by === 'rr' ? Math.min(q, left[p]) : by === 'srtf' ? 1 : left[p], from = t; first[p] ??= t; t += run; left[p] -= run;
    arrive(from, t); if (!left[p]) end[p] = t; else if (by === 'srtf') queue.unshift(p); else queue.push(p); // in round robin, whoever arrives during a turn joins before the process that just ran
    const last = spans.at(-1); if (last && last.t === p && last.to === from && by !== 'rr') last.to = t; else spans.push({ t: p, from, to: t });
    log.push({ p, from, to: t, before, after: queue.slice(), left: left[p] });
  }
  const wait = Object.fromEntries(names.map(n => [n, end[n] - jobs[n][0] - jobs[n][1]])), avg = o => +(names.reduce((a, n) => a + o[n], 0) / names.length).toFixed(2);
  return { spans, log, first, end, wait, turn: Object.fromEntries(names.map(n => [n, end[n] - jobs[n][0]])), average: avg(wait), total: t };
}
