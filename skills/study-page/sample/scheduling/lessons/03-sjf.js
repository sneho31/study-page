/* Sample: a big lesson with a proof idea, two versions of one algorithm and a slide that is wrong. */
const FOUR = { P1: [0, 5], P2: [0, 7], P3: [0, 2], P4: [0, 4] }, SJF = schedule(FOUR, 'sjf'), FIFO = schedule(FOUR, 'fcfs');
const LATE = { P1: [0, 8], P2: [1, 3], P3: [2, 1], P4: [4, 5] }, SRTF = schedule(LATE, 'srtf');
const marks = [{ x: 0, t: 'P1' }, { x: 1, t: 'P2' }, { x: 2, t: 'P3' }, { x: 4, t: 'P4' }];
/* one exam question from any set of jobs: the text, every answer and the usual slips */
const question = jobs => {
  const R = schedule(jobs, 'srtf'), names = Object.keys(jobs), w = names.map(n => R.wait[n]);
  return { q: names.map(n => `${n} arrives at ${jobs[n][0]} and needs ${jobs[n][1]}.`).join(' '), steps: [
    ...names.slice().reverse().map(n => ({ name: `${n} ends`, q: `When does ${n} end?`, work: `at ${R.end[n]}`, num: R.end[n], wrong: { [jobs[n][0] + jobs[n][1]]: 'Only if nobody interrupts it.', [R.wait[n]]: 'That’s how long it waits.' }, else: 'Draw the chart up to its last box. At every arrival, compare the time left.' })),
    { name: 'Average wait', work: `(${w.join(' + ')}) ÷ ${w.length} = ${R.average}`, num: R.average, dec: true, near: .04, wrong: { [w.reduce((a, b) => a + b)]: `That’s the total. Divide it by ${w.length}.` }, else: `The waits are ${names.map((n, i) => `${w[i]} for ${n}`).join(', ')}.` }] };
};

lesson({
  id: 'sjf', title: 'Shortest job first', minutes: 12, needs: ['fcfs'], probe: 'next',
  why: 'The average of this one is a standard exam question.',
  can: 'Draw both versions of shortest job first and find the average wait.',
  terms: { preemptive: 'A preemptive scheduler can take the CPU away from a process before it’s finished.', 'time left': 'The part of the burst that hasn’t run yet. In books: remaining time.' },
  steps: [
    { move: 'try', group: 'Understand it', title: 'Who should go first?',
      text: 'Four processes are waiting, and you want the average wait as low as possible.',
      show: bars({ rows: [{ n: 'P1', v: 5 }, { n: 'P2', v: 7 }, { n: 'P3', v: 2 }, { n: 'P4', v: 4 }] }),
      ask: pick({ prompt: 'Take a guess. It isn’t scored.', options: [
        { t: 'P2', head: 'Then three processes wait 7.', why: 'Whoever goes first makes the other three wait for its whole burst. P2 costs them 7 each, and P3 would cost them only 2 each.' },
        { t: 'P3', ok: true, head: 'Yes, it costs the others the least.', why: 'Whoever goes first makes the other three wait for its whole burst. P3 costs them only 2 each.' },
        { t: 'P1', head: 'It came first, but look what it costs.', why: 'Whoever goes first makes the other three wait for its whole burst. P1 costs them 5 each, and P3 would cost them only 2 each.' }] }) },

    { move: 'idea', title: 'Swap two neighbours and see',
      text: 'Put a short job in front of a long one. The short one saves the whole long burst. The long one loses only the short burst. So every such swap lowers the total.',
      show: gantt({ rows: ['Long first', 'Short first'], spans: [{ t: '7', from: 0, to: 7 }, { t: '2', from: 7, to: 9, kind: 'on' }, { t: '2', from: 0, to: 2, kind: 'on', row: 1 }, { t: '7', from: 2, to: 9, row: 1 }], to: 9 }),
      ask: number({ q: 'How much total waiting does this swap save?', num: 5, card: 'why',
        wrong: { 7: 'The short job saves 7, but now the long one waits 2.', 2: 'That’s what the long job loses. The short one saves 7.', 9: 'Don’t add them. One job saves 7 and the other loses 2.' },
        why: 'The short job saves 7 and the long one loses 2, so 7 − 2 = 5. Keep swapping until nothing longer is in front of anything shorter, and you have shortest job first.' }) },

    { move: 'work', title: 'Put all four in order',
      show: gantt({ spans: [], to: 18, every: 2, marks: [] }),
      ask: order({ card: 'next', prompt: 'Tap them in the order shortest job first runs them.',
        items: [{ t: 'P3, burst 2', why: 'x' }, { t: 'P4, burst 4', why: 'P3 is shorter than P4, so it goes first.' }, { t: 'P1, burst 5', why: 'Something shorter than P1 is still waiting.' }, { t: 'P2, burst 7', why: 'P2 is the longest, so it goes last.' }],
        set: { spans: SJF.spans }, end: `The waits are 0, 2, 6 and 11, so the average is 19 ÷ 4 = ${SJF.average}. In arrival order it would be ${FIFO.average}.` }) },

    { move: 'problem', name: 'when jobs arrive late', title: 'Now they don’t arrive together',
      text: 'P1 is running and has 7 left. At time 1, P2 arrives and needs only 3. Shortest job first has two versions, and here they differ.',
      show: gantt({ spans: [{ t: 'P1', from: 0, to: 1 }, { t: 'P1 or P2?', from: 1, to: 8, kind: 'off' }], to: 10, marks: [{ x: 1, t: 'P2 arrives, needs 3' }] }),
      ask: pick({ prompt: 'You’re the version that may take the CPU away. What do you do?', options: [
        { t: 'Let P1 finish its last 7', head: 'That’s the version that never interrupts.', why: 'Letting P1 finish makes P2 wait 7. Switching makes P1 wait 3. The [[preemptive]] version switches.' },
        { t: 'Stop P1 and run P2', ok: true, head: 'Yes, 3 is less than 7.', why: 'Letting P1 finish would make P2 wait 7. Switching makes P1 wait only 3. That’s the same swap as before, done in the middle of a run.' }] }) },

    { move: 'work', name: 'run the preemptive one', title: 'Always the least time left',
      text: 'Whenever a process arrives, compare its burst with the [[time left]] of the one that’s running.',
      show: gantt({ spans: SRTF.spans, to: 17, upto: 1, marks }),
      ask: play({ card: 'left', frames: [
        { set: { upto: 1 }, say: 'P1 has run for 1, so it has 7 left. P2 arrives and needs 3, so P2 takes the CPU.', ask: { q: 'At 2, P3 arrives and needs 1. Who runs now?', options: [
          { t: 'P1', why: 'P1 has 7 left, the most of all.' }, { t: 'P2', why: 'P2 has 2 left. P3 needs only 1.' }, { t: 'P3', ok: true, why: 'P3 needs 1, and P2 still has 2 left.' }] } },
        { set: { upto: 3 }, say: 'P3 is done at 3.', ask: { q: 'P1 has 7 left and P2 has 2 left. Who’s next?', options: [
          { t: 'P1', why: 'P1 has waited longest, but only the time left counts here.' }, { t: 'P2', ok: true, why: 'P2 has the least time left.' }] } },
        { set: { upto: 4 }, say: 'At 4, P4 arrives and needs 5. P2 has 1 left, so it keeps the CPU.', ask: { q: 'P2 ends at 5. Who’s next?', options: [
          { t: 'P1', why: 'P1 has 7 left, and P4 needs 5.' }, { t: 'P4', ok: true, why: 'P4 needs 5, and P1 still has 7 left.' }] } },
        { set: { upto: 17 }, say: 'P4 runs from 5 to 10, and P1 gets the CPU back for its last 7.' }],
        end: 'P1 arrived first and ended last. It was stopped at 1 and waited until 10.' }) },

    { move: 'words', group: 'Practise for the exam', title: 'The names in your exam',
      show: pairs([
        ['the version that never interrupts', 'nonpreemptive SJF'],
        ['the version that may interrupt', 'preemptive SJF, or SRTF'],
        ['SRTF', 'shortest remaining time first'],
        ['the [[time left]]', 'remaining time']], { cover: 'Cover the exam words and test yourself' }),
      ask: sort({ card: 'left', prompt: 'Preemptive or not?', bins: ['Preemptive', 'Nonpreemptive'], items: [
        { t: 'First come, first served', bin: 'Nonpreemptive', why: 'Whoever has the CPU keeps it until the end of its burst.', not: { Preemptive: 'It never takes the CPU away. That’s why convoys form.' } },
        { t: 'Shortest remaining time first', bin: 'Preemptive', why: 'A new process with less time left takes the CPU at once.', not: { Nonpreemptive: 'In the run you just did, P2 took the CPU from P1 in the middle.' } },
        { t: 'The example on slide 8, where all four arrive at 0', bin: 'Nonpreemptive', why: 'Nobody arrives later, so nothing can interrupt. Both versions would give the same chart here.', not: { Preemptive: 'Look at when they arrive: all at 0. Nobody new can come and interrupt.' } }] }) },

    { move: 'solved', title: 'Find the average, and check the slide',
      text: 'This is the example on slide 9. The slide gives 3.25 as the average waiting time.',
      show: gantt({ spans: SRTF.spans, to: 17, marks }),
      ask: fill({ card: 'left', head: ['', 'Arrives', 'Burst', 'Ends', 'Waits'], rows: [
        ['P1', 0, 8, 17, 9],
        ['P2', 1, 3, 5, { num: SRTF.wait.P2, wrong: { 4: 'That’s its whole stay, 5 − 1. Take the burst away too.', 2: 'It arrived at 1, so take that away as well.', 0: 'It started as soon as it arrived, but P3 interrupted it.' }, why: '5 − 1 − 3 = 1. It started at once, but P3 interrupted it.' }],
        ['P3', 2, 1, 3, { num: SRTF.wait.P3, wrong: { 1: 'That’s its burst. 3 − 2 − 1 is what’s left for waiting.' }, why: '3 − 2 − 1 = 0.' }],
        ['P4', 4, 5, 10, { num: SRTF.wait.P4, wrong: { 6: 'That’s its whole stay, 10 − 4. Take the burst away too.', 5: 'It arrived at 4, so take that away as well.' }, why: '10 − 4 − 5 = 1.' }],
        ['Average', '', '', '', { num: SRTF.average, q: 'What is the average?', wrong: { 3.25: 'That’s the slide’s number. Add the four waits yourself, then divide by 4.', 11: 'That’s the total. Divide it by 4.' }, why: '(9 + 1 + 0 + 1) ÷ 4 = 11 ÷ 4 = 2.75.' }]],
        headline: 'It’s 2.75, not 3.25.', end: 'The slide’s own sum, (9 + 1 + 0 + 1) ÷ 4, comes to 2.75. Only its last number is wrong, so use the method and not that result.' }) },

    { move: 'alone', title: 'Now one on your own',
      text: 'The preemptive version again. Draw the chart on paper first, then answer.',
      ask: solve({ card: 'left', ...question({ P1: [0, 7], P2: [2, 4], P3: [4, 1] }),
        make: r => { const a = 7 + Math.floor(r() * 4), b = 4 + Math.floor(r() * (a - 6)); return question({ P1: [0, a], P2: [2, b], P3: [4, 1 + Math.floor(r() * (b - 3))] }); } }) }, // never a tie

    { move: 'mistake', title: 'This student compared the wrong number',
      text: 'P1 needs 8 and started at 0. At time 6, P2 arrives and needs 3. The scheduler is preemptive.',
      ask: spot({ card: 'left', lines: ['P2 arrives at 6 and needs 3.', 'P1 needs 8, and 3 is less than 8.', 'So P2 takes the CPU at 6.'], wrong: 1,
        head: 'P1 has only 2 left, not 8.', why: 'It has already run for 6 of its 8. Compare 3 with the 2 that are left, and P1 keeps the CPU.',
        check: { 0: 'That’s given in the question.', 2: 'That follows from the line before it. If 3 really had been smaller, P2 would run.' } }) },

    { move: 'when', title: 'If it’s the best, why not always use it?',
      text: 'No other order gives a lower average wait, and that’s what “optimal” means on slide 7. But two things stop real systems from using it as it is.',
      show: table({ head: ['', 'Why it hurts'], rows: [['Nobody knows the next burst', 'The system can only guess it from earlier bursts.'], ['Long jobs may never run', 'If short ones keep arriving, a long one stays at the back.']] }),
      ask: pick({ card: 'why', prompt: 'You’re writing the scheduler for a phone. Short tasks arrive all the time. What happens to a long one?', options: [
        { t: 'It runs in small turns', why: 'That’s round robin, the next lesson. Shortest job first gives no turns: the least time left always wins.' },
        { t: 'It may wait forever', ok: true, head: 'Yes, it can starve.', why: 'There’s always something shorter. Exams call this starvation, and it comes back in the lesson on priority.' },
        { t: 'It runs as soon as it arrives', why: 'Only if nothing shorter is there. On a busy phone something shorter always is.' }] }) },

    { move: 'check', title: 'Quick check', text: 'Choose, then say how sure you are.', ask: cards(['next', 'left', 'why']) }
  ],

  cards: {
    next: { point: 'Shortest job first runs the smallest burst next',
      q: 'Bursts: P1 = 6, P2 = 3, P3 = 8, P4 = 4, all waiting. In which order does shortest job first run them?',
      options: [
        { t: 'P2, P4, P1, P3', ok: true, why: 'The bursts go 3, 4, 6, 8.' },
        { t: 'P1, P2, P3, P4', why: 'That’s the order of the names, which is first come, first served if they arrived that way. Here only the burst counts.' },
        { t: 'P3, P1, P4, P2', why: 'That’s longest first, which makes everyone wait the most.' }] },
    left: { point: 'The preemptive version compares a new burst with the time left',
      make: r => { const b = 7 + Math.floor(r() * 5), ran = 2 + Math.floor(r() * 3), left = b - ran, small = r() < .5, n = small ? left - 1 - Math.floor(r() * 2) : left + 1; return {
        q: `P1 needs ${b} and has run for ${ran}. P2 arrives and needs ${n}. What does preemptive shortest job first do?`,
        options: [
          { t: 'P2 takes the CPU', ok: n < left, why: n < left ? `P1 has ${b} − ${ran} = ${left} left, and ${n} is less.` : `P1 has only ${b} − ${ran} = ${left} left, and ${n} is more. P1 keeps the CPU.` },
          { t: 'P1 keeps the CPU', ok: n > left, why: n > left ? `P1 has ${b} − ${ran} = ${left} left, and ${n} is more.` : `P1 still has ${b} − ${ran} = ${left} left, and ${n} is less. P2 takes over.` },
          { t: 'They take turns', why: `That’s round robin. Here the least time left wins: ${Math.min(n, left)}.` }] }; } },
    why: { point: 'Shortest job first gives the lowest average wait, but long jobs can starve',
      q: '“SJF is optimal.” What exactly is it best at?',
      options: [
        { t: 'The lowest average waiting time', ok: true, why: 'Moving a short job in front of a long one always saves more waiting than it costs.' },
        { t: 'The lowest waiting time for every process', why: 'The long ones wait more than they would otherwise, and may even starve. Only the average is as low as possible.' },
        { t: 'The shortest total time on the CPU', why: 'The total is the same in any order, because every burst has to run anyway.' }] }
  },

  recall: [
    ['Shortest job first', 'Runs the smallest burst next. It gives the lowest average waiting time.'],
    ['Its preemptive version (SRTF)', 'When a process arrives, compare its burst with the time left of the running one. The smaller one gets the CPU.'],
    ['Two problems with it', 'The next burst isn’t known in advance, and long processes can starve.']],

  notes: [
    ['Fixed: the average on the preemptive slide', 'slide 9', 'The slide says 3.25. Its own sum, (9 + 1 + 0 + 1) ÷ 4, comes to 2.75, and the chart gives the same waits. Two separate programs agree.'],
    ['Added: why it’s optimal', 'slide 7', 'The slide says “SJF is optimal” and stops. Step 2 shows the swap that proves it, and says what it’s optimal at.'],
    ['Added: what stops real systems from using it', 'not in the slides', 'Unknown bursts and starvation. Starvation is on slide 13, but only for priority scheduling.'],
    ['Kept: both examples', 'slides 8 and 9', 'Same processes and same charts.']]
});
