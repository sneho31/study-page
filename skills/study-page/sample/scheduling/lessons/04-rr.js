/* Sample: a big lesson with every move. Copy this one for a procedure or a calculation your exam asks for. */
const JOBS = { P1: [0, 7], P2: [0, 3], P3: [0, 5] }, RUN = schedule(JOBS, 'rr', 3), FIRST = schedule(JOBS, 'fcfs');
const EXAM = { P1: [0, 6], P2: [1, 4], P3: [3, 2] };

/* the run, one turn at a time: the chart so far, the queue, and who is next */
const why = (n, turn) => turn.before.indexOf(n) > 0 ? `${turn.before[0]} is at the front of the queue. Look at the queue, not at who needs least.` : `${n} isn’t in the queue any more.`;
const frames = RUN.log.map((turn, i) => {
  const next = RUN.log[i + 1], said = turn.left ? `${turn.p} has used its 3 and still needs ${turn.left}, so it goes to the back.` : `${turn.p} is finished at ${turn.to}, so it leaves.`;
  return { set: { upto: turn.to, items: turn.after }, say: said, ask: next && next.before.length > 1 ? { q: 'Who runs next?', options: Object.keys(JOBS).map(n => ({ t: n, ok: n === next.p, why: n === next.p ? '' : why(n, next) })) } : null };
});

/* one exam question from any set of jobs */
const question = (jobs, q) => {
  const R = schedule(jobs, 'rr', q), names = Object.keys(jobs), w = names.map(n => R.wait[n]);
  return { q: `Quantum ${q}. ` + names.map(n => `${n} arrives at ${jobs[n][0]} and needs ${jobs[n][1]}.`).join(' '), steps: [
    ...names.map(n => ({ name: `${n} ends`, q: `When does ${n} end?`, work: `at ${R.end[n]}`, num: R.end[n], wrong: { [jobs[n][0] + jobs[n][1]]: 'Only if nobody else got a turn.', [R.wait[n]]: 'That’s how long it waits.' }, else: 'Write the queue after every turn. A new arrival joins before the process that just ran.' })),
    { name: 'Average wait', work: `(${w.join(' + ')}) ÷ ${w.length} = ${R.average}`, num: R.average, dec: true, near: .04, wrong: { [w.reduce((a, b) => a + b)]: `That’s the total. Divide it by ${w.length}.` }, else: `The waits are ${names.map((n, i) => `${w[i]} for ${n}`).join(', ')}.` }] };
};

lesson({
  id: 'rr', title: 'Round robin', minutes: 14, needs: ['fcfs'], probe: 'back',
  why: 'Used by almost every system you touch, and a favourite in exams.',
  can: 'Run round robin with a queue and find the waits.',
  terms: { quantum: 'The quantum, or time slice, is the longest a process may run before it has to let the next one in.', 'context switch': 'A context switch saves one process and loads another. The CPU does nothing useful while it happens.' },
  steps: [
    { move: 'try', group: 'Understand it', title: 'You type while a video exports',
      text: 'The export needs 60 seconds of CPU and started first. Your letter needs almost none. When should your letter appear?',
      ask: pick({ prompt: 'Which rule would you give the CPU?', options: [
        { t: 'Finish what came first', head: 'Then your letter takes a minute.', why: 'The export would keep the CPU for all 60 seconds. Nobody would use that computer. Short turns for everyone fix it.' },
        { t: 'Give everyone a short turn', ok: true, head: 'Yes, that’s round robin.', why: 'The export loses the CPU after a tiny turn, your letter gets one, and the export carries on. Neither has to wait for the other to finish.' },
        { t: 'Always run the shortest', head: 'Nice for the letter, bad for the export.', why: 'It needs to know every length in advance. And if you keep typing, the export might never run.' }] }) },

    { move: 'problem', title: 'Waiting for a first turn is what you feel',
      text: 'Here first come, first served runs three processes that arrived together.',
      show: gantt({ spans: FIRST.spans, to: 15 }),
      ask: number({ q: 'How long until P3 does anything at all?', num: FIRST.first.P3, card: 'back', wrong: { 5: 'That’s its burst.', 15: 'That’s when it ends.', 7: 'P2 is in front of it too.' },
        why: 'P3 sits there for 10, because P1 and P2 run to the end first. With turns of 3, it would start at 6.' }) },

    { move: 'idea', title: 'Run a little, then go to the back',
      text: 'Everyone stands in one queue. The process at the front runs for at most one [[quantum]]. If it isn’t finished by then, it goes to the back.',
      show: cells({ kind: 'queue', items: ['P1 (7)', 'P2 (3)', 'P3 (5)'], mark: { 0: 'on' }, note: 'The quantum is 3.' }),
      ask: pick({ card: 'back', prompt: 'P1 runs for 3 and still needs 4. What does the queue look like now?', set: { items: ['P2 (3)', 'P3 (5)', 'P1 (4)'], mark: { 2: 'new' }, note: 'P1 is at the back, with 4 left.' }, options: [
        { t: 'P2, P3, P1', ok: true, head: 'Yes, P1 goes to the back.', why: 'It keeps the 4 it still needs and waits for its next turn.' },
        { t: 'P1, P2, P3', head: 'That would give P1 another turn.', why: 'Then nobody else would ever get in. After its turn it goes to the back: P2, P3, P1.' },
        { t: 'P2, P1, P3', head: 'P1 can’t jump ahead of P3.', why: 'The queue isn’t sorted by anything. P1 goes to the very end: P2, P3, P1.' }] }) },

    { move: 'work', title: 'Run it yourself',
      text: 'P1 needs 7, P2 needs 3 and P3 needs 5. The quantum is 3.',
      show: stack(gantt({ spans: RUN.spans, to: 15, upto: 0 }), cells({ kind: 'queue', items: ['P1', 'P2', 'P3'], note: 'The queue' })),
      ask: play({ card: 'back', begin: 'P1 is first, so it runs until 3.', frames, end: 'P2 finished first although P1 was ahead of it. And P1, the longest, came last.' }) },

    { move: 'words', group: 'Practise for the exam', title: 'The same thing in exam words',
      show: pairs([
        ['a turn', 'time quantum, or time slice'],
        ['taking the CPU away after a turn', 'preemption'],
        ['saving one process, loading the next', 'context switch'],
        ['the line', 'ready queue, a FIFO queue'],
        ['time until the first turn', 'response time']], { cover: 'Cover the exam words and test yourself' }),
      ask: write({ card: 'say', prompt: 'Your turn, in exam words.', q: 'What is round robin scheduling, and what is it good for?', source: 'Slide 10 defines it only by its share of the CPU.',
        model: 'Round robin gives each process in the ready queue the CPU for at most one time quantum. If it isn’t finished, it’s preempted and goes to the back of the queue. Every process runs soon after it arrives, so response time is short, and that suits interactive systems.',
        points: ['Each process gets at most one time quantum per turn.', 'An unfinished process is preempted and goes to the back of the ready queue.', 'It gives a short response time, so it suits interactive systems.'] }) },

    { move: 'solved', title: 'From the chart to the average',
      text: 'Your chart, and the table your exam wants. P1 is done: it ends at 15 and needed 7, so it waited 8.',
      show: gantt({ spans: RUN.spans, to: 15 }),
      ask: fill({ card: 'waits', head: ['', 'Arrives', 'Burst', 'Ends', 'Waits'], rows: [
        ['P1', 0, 7, RUN.end.P1, RUN.wait.P1],
        ['P2', 0, 3, { num: RUN.end.P2, q: 'When does P2 end?', wrong: { 3: 'That’s when its box starts.' } }, { num: RUN.wait.P2, wrong: { 6: 'That’s when it ends. Take away the 3 it ran for.', 0: 'It had to wait for P1’s first turn.' }, why: '6 − 0 − 3 = 3.' }],
        ['P3', 0, 5, { num: RUN.end.P3, q: 'When does P3 end?', wrong: { 9: 'That’s the end of its first turn. It has another box.', 12: 'That’s when its last box starts.' } }, { num: RUN.wait.P3, wrong: { 6: 'That’s only the wait before its first turn. It waits again from 9 to 12.', 14: 'That’s when it ends. Take away the 5 it ran for.' }, why: '14 − 0 − 5 = 9.' }],
        ['Average', '', '', '', { num: RUN.average, q: 'What is the average, to two decimals?', near: .04, wrong: { 20: 'That’s the total. Divide it by 3.' }, why: '(8 + 3 + 9) ÷ 3 = 6.67.' }]],
        end: `First come, first served would average ${FIRST.average} here, which is better. Round robin wins on the first turn, not on the average.` }) },

    { move: 'alone', title: 'Now with different arrivals',
      text: 'One rule is new. If a process arrives just as a turn ends, it joins the queue first, and the one that ran goes behind it. Write the queue on paper.',
      ask: solve({ card: 'waits', ...question(EXAM, 3),
        make: r => question({ P1: [0, 5 + Math.floor(r() * 4)], P2: [1, 3 + Math.floor(r() * 4)], P3: [2 + Math.floor(r() * 3), 1 + Math.floor(r() * 4)] }, 2 + Math.floor(r() * 2)) }) },

    { move: 'mistake', title: 'Find what went wrong here',
      text: 'A student worked out the waits from the chart you just used.',
      show: gantt({ spans: RUN.spans, to: 15 }),
      ask: spot({ card: 'waits', lines: ['P2 runs once, from 3 to 6, so it waits 3.', 'P1 starts at 0, so it waits 0.', 'P3 ends at 14 and needs 5, so it waits 9.'], wrong: 1,
        head: 'P1 waits 8, not 0.', why: 'It starts at 0, but it’s stopped twice and waits again. “Start minus arrival” works only when a process runs in one piece. End − arrival − burst always works: 15 − 0 − 7 = 8.',
        check: { 0: 'P2 has one box and starts at 3, so that’s right.', 2: '14 − 0 − 5 = 9, and that’s right.' } }) },

    { move: 'when', title: 'How long should a turn be?',
      text: 'The slide says a large quantum turns round robin into first come, first served. Find out where that happens for these three.',
      show: gantt({ spans: RUN.spans, to: 15 }),
      ask: tune({ card: 'size', prompt: 'Raise the quantum until everyone runs in one piece.', vars: [{ k: 'q', name: 'Quantum', from: 3, min: 1, max: 8, step: 1 }],
        see: v => { const R = schedule(JOBS, 'rr', v.q), n = R.spans.filter((s, i) => i && s.t !== R.spans[i - 1].t).length; return { set: { spans: R.spans }, rows: [['Average wait', R.average], ['Last first turn', Math.max(...Object.values(R.first))], ['Switches', n]], hit: v.q >= 7, text: v.q >= 7 ? 'Same chart as first come, first served.' : v.q < 3 ? 'Everyone starts soon, but look at the switches.' : '' }; },
        head: 'At 7, nobody is ever stopped.', why: ['P1 is the longest and needs 7. From there on a turn is always long enough, so nothing is left of round robin.', 'Going the other way, every extra switch costs time, because each one is a [[context switch]]. So the quantum should be a little longer than most bursts.'],
        after: '<b>Use round robin</b> when people are waiting for a response. <b>Use shortest job first</b> when only the average counts and you can guess the bursts.' }) },

    { move: 'check', title: 'Quick check', text: 'Choose, then say how sure you are. Anything you miss comes back on a later day.', ask: cards(['back', 'size', 'waits']) }
  ],

  cards: {
    back: { point: 'After its quantum, an unfinished process goes to the back of the queue',
      make: r => { const q = 2 + Math.floor(r() * 3), b = q + 1 + Math.floor(r() * 5); return {
        q: `The quantum is ${q}. The queue is P1, P2, P3, and P1 needs ${b}. What’s the queue after P1’s turn?`,
        options: [
          { t: 'P2, P3, P1', ok: true, why: `P1 ran for ${q} and still needs ${b - q}, so it goes to the back.` },
          { t: 'P2, P3', why: `P1 isn’t finished: it still needs ${b} − ${q} = ${b - q}. So it stays in the queue, at the back.` },
          { t: 'P1, P2, P3', why: 'P1 has had its turn, so it can’t stay at the front. It goes behind P3.' }] }; } },
    waits: { point: 'With turns, waiting is end − arrival − burst, never start − arrival',
      make: r => { const a = Math.floor(r() * 4), b = 4 + Math.floor(r() * 5), s = a + 1 + Math.floor(r() * 4), w = s - a + 3 + Math.floor(r() * 6), e = a + b + w; return {
        q: `Under round robin a process arrives at ${a}, first runs at ${s}, needs ${b} in total and ends at ${e}. How long did it wait?`, num: w,
        wrong: { [s - a]: 'That’s only the wait before its first turn. It waited between turns as well.', [e - a]: `That’s the whole stay. It was running for ${b} of it.` }, why: `${e} − ${a} − ${b} = ${w}.` }; } },
    size: { point: 'A large quantum gives first come, first served; a tiny one wastes time on switches',
      q: 'The quantum is longer than every burst. What does round robin turn into?',
      options: [
        { t: 'First come, first served', ok: true, why: 'Everyone finishes within one turn, so nobody is stopped and nobody goes back to the queue.' },
        { t: 'Shortest job first', why: 'The queue is never sorted by length. With nobody being stopped, arrival order is all that’s left.' },
        { t: 'It stays the same, just slower', why: 'It does change: the turns never run out, so it becomes first come, first served.' }] },
    say: { point: 'Round robin in exam words: quantum, preemption, back of the queue, response time',
      q: 'What is round robin best at?',
      options: [
        { t: 'A short response time', ok: true, why: 'Every process gets its first turn after at most one round of the queue.' },
        { t: 'The lowest average waiting time', why: 'That’s shortest job first. Round robin’s average is often worse, because long processes keep coming back.' },
        { t: 'The fewest context switches', why: 'It makes the most of them. First come, first served switches only when a process ends.' }] }
  },

  recall: [
    ['Round robin', 'One queue. Run the front process for at most one quantum. If it isn’t finished, it goes to the back.'],
    ['An arrival and the end of a turn at the same moment', 'The new process joins first, then the one that just ran.'],
    ['Waiting time when a process runs in pieces', 'End − arrival − burst. Never start − arrival.'],
    ['Quantum too large, quantum too small', 'Too large: it turns into first come, first served. Too small: the time goes into context switches.']],

  notes: [
    ['Added: the queue', 'slides 10 and 11', 'The slides show the chart but not the queue that produces it. Step 4 builds both together.'],
    ['Added: a rule for two things at once', 'not in the slides', 'If a process arrives just as a turn ends, one of them has to join the queue first. This page lets the new one go first. Courses differ on this and it changes the chart, so ask which rule yours uses.'],
    ['Explained: the 1/n rule', 'slide 10', 'With n processes, each gets about 1/n of the CPU. In step 4 that’s three processes taking turns.'],
    ['Turned into something you can try: the quantum', 'slide 12', 'Step 9 lets you raise it until round robin becomes first come, first served.'],
    ['Kept: the example with q = 3', 'slide 11', 'Same processes and same chart.']]
});
