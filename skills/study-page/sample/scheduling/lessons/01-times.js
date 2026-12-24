/* Sample: a small lesson. The idea is one definition that is really a calculation. */
const JOBS = { P1: [0, 5], P2: [1, 3], P3: [3, 1] }, RUN = schedule(JOBS, 'fcfs');

lesson({
  id: 'times', title: 'Waiting and turnaround time', minutes: 6, probe: 'wait',
  why: 'Every scheduling question ends with these two numbers.',
  can: 'Work out waiting and turnaround time from a chart.',
  terms: {
    burst: 'A burst is how long the process needs the CPU for.',
    'ready queue': 'The ready queue is the line of processes that could run now but don’t have the CPU.'
  },
  steps: [
    { move: 'try', title: 'How long did P2 wait?',
      text: 'There’s one CPU, and P1 is using it. P2 arrives at 2 and needs the CPU for 3.',
      show: gantt({ spans: [{ t: 'P1', from: 0, to: 6 }, { t: 'P2', from: 6, to: 9, kind: 'on' }], to: 10, marks: [{ x: 2, t: 'P2 arrives' }] }),
      ask: pick({ prompt: 'Take a guess. It isn’t scored.', options: [
        { t: '4', ok: true, head: 'Yes, from 2 to 6.', why: 'It arrived at 2 and got the CPU at 6. Waiting starts when the process arrives, not when the chart does.' },
        { t: '6', head: 'It wasn’t there yet.', why: 'P2 got the CPU at 6, but it only arrived at 2. So it waited from 2 to 6, which is 4.' },
        { t: '7', head: 'That’s its whole stay.', why: 'From 2 to 9 is 7, but P2 was running for 3 of that. It waited for the other 4.' }] }) },

    { move: 'idea', title: 'A stay is waiting plus running',
      text: 'From arriving to finishing, a process is either waiting or running. Take the running time away from the whole stay, and what’s left is waiting.',
      show: stack(
        gantt({ rows: ['P2'], spans: [{ t: 'waits 4', from: 2, to: 6, kind: 'off' }, { t: 'runs 3', from: 6, to: 9, kind: 'on' }], to: 10, marks: [{ x: 2, t: 'arrives' }, { x: 9, t: 'ends' }] }),
        html('<p class="formula">waiting = end − arrival − burst</p>')),
      ask: number({ q: 'P3 arrives at 4, needs the CPU for 2 and ends at 15. How long did it wait?', num: 9, card: 'wait',
        wrong: { 11: 'That’s the whole stay, 15 − 4. It was running for 2 of those.', 13: 'P3 wasn’t there before 4. Take the arrival away too.', 2: 'That’s how long it ran.' },
        why: '15 − 4 − 2 = 9. You don’t need to know when it ran, or how often it was stopped.' }) },

    { move: 'words', title: 'The names your exam uses',
      text: 'Your slides list these without saying how to work them out. Each one is a subtraction.',
      show: pairs([
        ['how long it needs the CPU', '[[burst]] time'],
        ['the whole stay', 'turnaround time = end − arrival'],
        ['time in the [[ready queue]]', 'waiting time = turnaround − burst'],
        ['time until it first runs', 'response time = first run − arrival']], { cover: 'Cover the exam words and test yourself' }),
      ask: number({ q: 'P1 arrives at 1, runs from 3 to 5, runs again from 9 to 10, and ends. What is its response time?', num: 2, card: 'response',
        wrong: { 3: 'It first runs at 3, but it arrived at 1. Take the arrival away.', 9: 'That’s the whole stay, which is the turnaround time.', 6: 'That’s its waiting time: 9 in total, minus 3 running.' },
        why: 'It first ran at 3 and arrived at 1, so 3 − 1 = 2. What happens later doesn’t count.' }) },

    { move: 'solved', title: 'Fill in the exam table',
      text: 'P1 is done for you: it ends at 5, arrived at 0 and needed 5, so it never waited.',
      show: gantt({ spans: RUN.spans, to: 10, marks: [{ x: 0, t: 'P1' }, { x: 1, t: 'P2' }, { x: 3, t: 'P3' }] }),
      ask: fill({ card: 'wait', head: ['', 'Arrives', 'Burst', 'Ends', 'Waits'],
        rows: [['P1', 0, 5, 5, 0],
          ['P2', 1, 3, { num: RUN.end.P2, q: 'When does P2 end?', wrong: { 5: 'That’s when it starts.' }, why: 'Its box ends at 8.' }, { num: RUN.wait.P2, wrong: { 7: 'That’s its whole stay, 8 − 1. Take the burst away too.', 5: 'It arrived at 1, so take that away as well.' }, why: '8 − 1 − 3 = 4.' }],
          ['P3', 3, 1, { num: RUN.end.P3, q: 'When does P3 end?', wrong: { 8: 'That’s when it starts.' } }, { num: RUN.wait.P3, wrong: { 6: 'That’s its whole stay, 9 − 3. Take the burst away too.', 8: 'It arrived at 3, so take that away as well.' }, why: '9 − 3 − 1 = 5.' }],
          ['Average', '', '', '', { num: RUN.average, q: 'What is the average waiting time?', wrong: { 9: 'That’s the total. Divide it by 3 processes.', 4.5: 'P1 counts too, even though it waited 0. Divide by 3.' }, why: '(0 + 4 + 5) ÷ 3 = 3.' }]],
        end: 'Write the table in the exam even if it asks only for the average. The marks are in the rows.' }) },

    { move: 'check', title: 'Quick check',
      text: 'Choose, then say how sure you are. Anything you miss comes back on a later day.',
      ask: cards(['wait', 'which']) }
  ],

  cards: {
    wait: { point: 'Waiting time is end − arrival − burst',
      make: r => { const a = 1 + Math.floor(r() * 5), b = 2 + Math.floor(r() * 5), w = 2 + Math.floor(r() * 8), e = a + b + w; return {
        q: `A process arrives at ${a}, needs the CPU for ${b} and ends at ${e}. How long did it wait?`, num: w,
        wrong: { [e - a]: `That’s the whole stay, ${e} − ${a}. It was running for ${b} of those.`, [e - b]: `It wasn’t there before ${a}. Take the arrival away too.`, [b]: 'That’s how long it ran.' },
        why: `${e} − ${a} − ${b} = ${w}.` }; } },
    which: { point: 'Turnaround counts the whole stay, waiting leaves out the running',
      q: 'A process is stopped halfway and has to queue again. What happens to its times?',
      options: [
        { t: 'Its waiting and turnaround times both grow', ok: true, why: 'The extra time in the queue counts as waiting, and it makes the whole stay longer too.' },
        { t: 'Only its waiting time grows, because it’s in the queue', why: 'The whole stay gets longer as well, because the process ends later. So turnaround grows with it.' },
        { t: 'Only its response time grows, because it starts again', why: 'Response time is fixed the first time the process runs. Nothing that happens later changes it.' }] },
    response: { point: 'Response time is the first run minus the arrival',
      make: r => { const a = 1 + Math.floor(r() * 4), g = 2 + Math.floor(r() * 6), e = a + g + 9; return {
        q: `A process arrives at ${a}, first runs at ${a + g}, is stopped, and ends at ${e}. What is its response time?`, num: g,
        wrong: { [a + g]: `It arrived at ${a}. Take that away.`, [e - a]: 'That’s the turnaround time, the whole stay.' }, why: `${a + g} − ${a} = ${g}.` }; } }
  },

  recall: [
    ['Turnaround time', 'End − arrival. The whole stay.'],
    ['Waiting time', 'End − arrival − burst. The stay without the running.'],
    ['Response time', 'First run − arrival.']],

  notes: [
    ['Added: how to work out each time', 'slide 3', 'The slide only names them. The three subtractions were missing, and every later slide needs them.'],
    ['Left as names: CPU utilization and throughput', 'slide 3', 'They aren’t calculated anywhere in this chapter. Utilization is how busy the CPU is, and throughput is how many processes finish per unit of time.'],
    ['Mine, not your teacher’s', 'steps 1 to 4', 'The small examples. Every number was worked out by code and checked by a second program.']]
});
