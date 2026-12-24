/* Sample: a small lesson. Two runs of the same jobs, side by side, carry the whole idea. */
const SLOW = schedule({ P1: [0, 12], P2: [0, 3], P3: [0, 3] }, 'fcfs'), FAST = schedule({ P2: [0, 3], P3: [0, 3], P1: [0, 12] }, 'fcfs');
const both = (a, b) => [...a.spans.map(s => ({ ...s, row: 0 })), ...b.spans.map(s => ({ ...s, row: 1, kind: s.t === 'P1' ? '' : 'on' }))];

lesson({
  id: 'fcfs', title: 'First come, first served', minutes: 6, needs: ['times'], probe: 'order',
  can: 'Spot a convoy, and say why one long job slows everyone.',
  steps: [
    { move: 'try', title: 'Does the order matter?',
      text: 'Three processes arrive together: P1 needs 12, P2 needs 3 and P3 needs 3. Whatever the order, the CPU finishes at 18.',
      show: gantt({ rows: ['A', 'B'], spans: both(SLOW, FAST), to: 18, every: 3 }),
      ask: pick({ prompt: 'Which order gives the shorter average wait?', options: [
        { t: 'A', head: 'A makes two processes wait for P1.', why: 'The waits are 0, 12 and 15, which is 9 on average. In B they’re 6, 0 and 3, only 3 on average.' },
        { t: 'B', ok: true, head: 'Yes, B is three times better.', why: 'In B the waits are 6, 0 and 3, which is 3 on average. In A they’re 0, 12 and 15, which is 9.' },
        { t: 'The same', head: 'The end is the same, the waiting isn’t.', why: 'A averages 9 and B averages 3. In A, two processes sit behind the long one.' }] }) },

    { move: 'idea', title: 'It serves the queue in arrival order',
      text: 'First come, first served gives the CPU to whoever arrived first and lets it run to the end. If that one is long, everyone behind it waits.',
      show: cells({ kind: 'queue', items: ['P1 (12)', 'P2 (3)', 'P3 (3)'], mark: { 0: 'on' } }),
      ask: solve({ card: 'order', q: 'Work out the average waiting time for this queue.', given: 1, steps: [
        { name: 'P1 waits', work: '0', note: 'It’s first, so it starts straight away.' },
        { name: 'P2 waits', work: '12', num: 12, wrong: { 3: 'That’s how long it runs. It has to wait for all of P1.', 0: 'P1 is in front of it.' } },
        { name: 'P3 waits', work: '12 + 3 = 15', num: 15, wrong: { 12: 'P2 is in front of it too.', 3: 'P1 is in front of it too.', 18: 'That’s when it ends.' } },
        { name: 'Average', work: '(0 + 12 + 15) ÷ 3 = 9', num: 9, wrong: { 27: 'That’s the total. Divide it by 3.', 13.5: 'P1 counts too, with a wait of 0. Divide by 3.' } }],
        end: 'All the waiting comes from one place: two processes stuck behind P1.' }) },

    { move: 'words', title: 'Exams call it the convoy effect',
      text: 'Short processes stuck behind a long one are a convoy, like cars behind a slow truck on a road with no overtaking.',
      ask: sort({ card: 'convoy', prompt: 'Is this a convoy?', bins: ['Convoy', 'No convoy'], items: [
        { t: 'A 30-second export starts, then five 1-second jobs arrive.', bin: 'Convoy', why: 'All five short jobs wait behind the long one.', not: { 'No convoy': 'The export came first, so the five short jobs have to wait for all of it.' } },
        { t: 'Five 1-second jobs arrive, then a 30-second export.', bin: 'No convoy', why: 'The export waits 5 seconds, which is little next to its own 30. No short job is stuck.', not: { Convoy: 'Here the long job is at the back. Nobody short is stuck behind it.' } },
        { t: 'Six jobs arrive together, and each needs 4 seconds.', bin: 'No convoy', why: 'They do wait for each other, but there’s no long job holding up short ones. Another order wouldn’t help.', not: { Convoy: 'There’s waiting here, but every job is the same length. Changing the order would change nothing.' } }],
        end: 'A convoy needs a long process in front and short ones behind it.' }) },

    { move: 'check', title: 'Quick check',
      text: 'Choose, then say how sure you are.',
      ask: cards(['order', 'convoy', 'nonpre']) }
  ],

  cards: {
    order: { point: 'First come, first served: each process waits for everyone in front of it',
      make: r => { const a = 3 + Math.floor(r() * 7), b = 2 + Math.floor(r() * 5), c = 1 + Math.floor(r() * 5); return {
        q: `P1 needs ${a}, P2 needs ${b} and P3 needs ${c}. They arrive together, in that order. How long does P3 wait under first come, first served?`, num: a + b,
        wrong: { [a]: 'P2 is in front of it too.', [b]: 'P1 is in front of it too.', [a + b + c]: 'That’s when P3 ends. It starts earlier, and waits only until then.' }, why: `It waits for P1 and P2: ${a} + ${b} = ${a + b}.` }; } },
    convoy: { point: 'The convoy effect: short processes stuck behind a long one',
      q: 'Why can first come, first served have a long average waiting time?',
      options: [
        { t: 'One long process can hold up many short ones', ok: true, why: 'That’s the convoy effect. The long one’s burst is added to the wait of every process behind it.' },
        { t: 'It has to look through the whole queue each time', why: 'It just takes the process at the front, so choosing costs almost nothing. The waiting comes from what’s in front.' },
        { t: 'It keeps stopping processes before they finish', why: 'It never stops one. Each process runs its whole burst, and that’s why a long one blocks the rest.' }] },
    nonpre: { point: 'First come, first served is nonpreemptive',
      q: 'A short process arrives while a long one is running. What does first come, first served do?',
      options: [
        { t: 'Lets the long one finish first', ok: true, why: 'It’s nonpreemptive: once a process has the CPU, it keeps it until its burst is over.' },
        { t: 'Stops the long one and runs the short one', why: 'That would be preemptive. First come, first served never takes the CPU away.' },
        { t: 'Runs the short one next, ahead of the others in the queue', why: 'The new one goes to the back. Only arrival order counts, not length.' }] }
  },

  recall: [
    ['First come, first served', 'Runs processes in arrival order, each to the end of its burst. Nonpreemptive.'],
    ['Convoy effect', 'Short processes wait behind one long process, so the average wait grows.']],

  notes: [
    ['Explained: the convoy effect', 'slide 6', 'The slide names it without saying what it is. Here you see both orders side by side, then decide which queues are convoys.'],
    ['Kept: both charts', 'slides 5 and 6', 'Same numbers as your slides. The averages, 9 and 3, were worked out again and are right.'],
    ['Moved: preemptive and nonpreemptive', 'slide 4', 'The slide defines both words before there’s anything to use them on. Nonpreemptive is taught here, and preemptive in the next lesson.']]
});
