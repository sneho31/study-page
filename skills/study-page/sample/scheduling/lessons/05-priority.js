/* Sample: a small theory lesson. A real situation, one thing to try, cases to sort and an answer to write. */
lesson({
  id: 'priority', title: 'Priority and starvation', minutes: 8, needs: ['sjf'], probe: 'aging',
  can: 'Explain starvation and aging in an exam answer.',
  terms: { priority: 'A number that says how important a process is. On your slides, a smaller number is more important.' },
  steps: [
    { move: 'try', title: 'What happens to the low one?',
      text: 'The CPU always goes to the most important process that’s waiting. A backup has the lowest [[priority]], and important work keeps coming in.',
      show: cells({ kind: 'queue', items: ['urgent', 'urgent', 'normal', 'backup'], mark: { 3: 'on' }, note: 'New urgent work joins in front.' }),
      ask: pick({ prompt: 'When does the backup run?', options: [
        { t: 'After the three in front of it', head: 'Only if nothing new arrives.', why: 'New urgent work keeps joining ahead of it. On a busy system there’s always something more important, so the backup may never run.' },
        { t: 'Maybe never', ok: true, head: 'Yes, it can wait forever.', why: 'There’s always something more important in front of it. The rule only looks at importance, never at how long someone has waited.' },
        { t: 'When it has waited longest', head: 'The rule doesn’t look at waiting.', why: 'It only looks at importance. So on a busy system the backup may never run.' }] }) },

    { move: 'idea', title: 'The fix: waiting makes you important',
      text: 'Let the priority of a waiting process get better as time passes. Then even the lowest one reaches the front in the end.',
      show: plot({ h: 190, x: { to: 60, name: 'Minutes waited', step: 15 }, y: { to: 12, name: 'Priority number (0 is the front)', step: 3 }, curves: [{ name: 'backup', pts: [[0, 12], [60, 12]] }], dots: [] }),
      ask: tune({ card: 'aging', prompt: 'New urgent work has priority 2. Make the backup reach 2 within an hour.', vars: [{ k: 'a', name: 'Improve by 1 every', from: 30, min: 5, max: 30, step: 5, unit: 'min' }],
        see: v => { const at = m => Math.max(0, 12 - m / v.a), need = 10 * v.a; return { set: { curves: [{ name: 'backup', pts: [[0, 12], [60, at(60)]] }, { name: 'urgent work', pts: [[0, 2], [60, 2]], kind: 'soft' }], dots: need <= 60 ? [{ x: need, y: 2, t: `after ${need} min`, guide: true }] : [] }, rows: [['After an hour it’s at', +at(60).toFixed(1)], ['It reaches 2 after', need >= 60 ? `${+(need / 60).toFixed(1)} h` : `${need} min`]], hit: need <= 60, text: need <= 60 ? 'Now it gets its turn.' : 'Still behind the urgent work.', bad: need > 60 }; },
        head: 'One step every 5 minutes does it.', why: 'It has 10 steps to climb, from 12 to 2, and 10 × 5 = 50 minutes. Even a slow rate works in the end. It only decides how long the wait can get.' }) },

    { move: 'words', title: 'Two words to keep apart',
      text: 'The problem is called <b>starvation</b>: a ready process waits forever, because others are always chosen first. The fix is called <b>aging</b>.',
      ask: sort({ card: 'starve', prompt: 'What is this?', bins: ['Starvation', 'Aging', 'Neither'], items: [
        { t: 'A long job never runs under shortest job first, because short ones keep arriving.', bin: 'Starvation', why: 'It’s ready, and others are chosen first every time. That can happen here too, not only with priorities.', not: { Aging: 'Aging is the fix. Nothing here helps the long job.', Neither: 'It’s ready and never chosen, and that’s starvation.' } },
        { t: 'A print job moves up one place for every minute it waits.', bin: 'Aging', why: 'Waiting makes it more important, so it gets printed in the end.', not: { Starvation: 'It would starve without the rule. With it, it keeps moving up.', Neither: 'Its priority improves while it waits. That’s aging.' } },
        { t: 'A process waits 40 seconds for a file from the disk.', bin: 'Neither', why: 'It isn’t ready, because it’s waiting for the disk. Starvation is about ready processes that never get the CPU.', not: { Starvation: 'It couldn’t use the CPU even if it got it. It’s waiting for the disk.', Aging: 'Nobody changed its priority. It’s waiting for the disk.' } },
        { t: 'A process under round robin waits for 20 others to have their turn.', bin: 'Neither', why: 'The wait can be long, but it ends: after one round it’s at the front.', not: { Starvation: 'Its turn is sure to come after one round. Starvation means there’s no such guarantee.', Aging: 'No priority changes here. It moves up because the queue moves.' } }] }) },

    { move: 'alone', title: 'Write it as an exam answer',
      ask: write({ card: 'aging', prompt: 'Two or three sentences are enough.', q: 'What is starvation in priority scheduling, and how does aging solve it?',
        model: 'Starvation means that a ready process with a low priority may never get the CPU, because processes with a higher priority keep arriving. Aging solves it by raising the priority of a process the longer it waits. In the end it has the highest priority, so it’s sure to run.',
        points: ['A ready low-priority process may wait forever.', 'The reason: higher-priority processes keep arriving and are chosen first.', 'Aging raises a process’s priority while it waits, so it runs in the end.'] }) },

    { move: 'check', title: 'Quick check', text: 'Choose, then say how sure you are.', ask: cards(['starve', 'aging', 'number']) }
  ],

  cards: {
    aging: { point: 'Aging raises the priority of a process while it waits',
      q: 'Why does aging prevent starvation?',
      options: [
        { t: 'A waiting process ends up with the highest priority', ok: true, why: 'Its priority keeps improving while it waits, so sooner or later nothing is ahead of it.' },
        { t: 'It limits how many important processes can arrive', why: 'Aging doesn’t touch the arrivals. It changes the priority of the ones that wait.' },
        { t: 'It gives every process the same amount of CPU time', why: 'That’s closer to round robin. With aging there are still priorities, and they change with waiting.' }] },
    starve: { point: 'Starvation: a ready process that may never be chosen',
      q: 'Which of these schedulers can never starve a process?',
      options: [
        { t: 'Round robin', ok: true, why: 'Each process reaches the front after at most one round of the queue.' },
        { t: 'Shortest job first', why: 'If short jobs keep arriving, a long one stays behind them forever.' },
        { t: 'Priority scheduling without aging', why: 'If important processes keep arriving, a low one is never chosen.' }] },
    number: { point: 'On these slides, a smaller number means a higher priority',
      q: 'On your slides, P1 has priority 3, P2 has 1 and P3 has 4. Who gets the CPU?',
      options: [
        { t: 'P2', ok: true, why: 'The smallest integer is the highest priority on your slides, and 1 is the smallest.' },
        { t: 'P3', why: 'Some systems do it that way round. Your slides say the smallest integer is the highest priority.' },
        { t: 'P1', why: 'It isn’t first come, first served. P2 has the smallest number, so it goes first.' }] }
  },

  recall: [
    ['Priority scheduling', 'The CPU goes to the ready process with the highest priority. On your slides that’s the smallest integer.'],
    ['Starvation', 'A ready process waits forever, because others are always chosen first.'],
    ['Aging', 'Raise a process’s priority the longer it waits, so it’s sure to run in the end.']],

  notes: [
    ['Explained: starvation and aging', 'slide 13', 'The slide gives the two words. Here you see why the process never runs, and set the rate that fixes it.'],
    ['Mine, not your teacher’s', 'steps 1 to 3', 'The backup, the rates and the four cases.']]
});
