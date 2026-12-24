guide({
  id: 'os-scheduling-sample', title: 'CPU scheduling', page: 'CPU scheduling study guide', source: 'slides',
  about: 'Who gets the CPU next, and what that does to everyone who’s waiting.',

  exam: {
    about: 'Written like the questions on your slides, with marks for each point. Do them on paper first.',
    questions: [
      { id: 'rr', name: 'Round robin with arrivals', from: 'Like slide 11, with arrival times', lesson: 'rr',
        q: 'P1 arrives at 0 with burst 5, P2 at 2 with burst 4, P3 at 4 with burst 3. The quantum is 2. Draw the chart and find the average waiting time.',
        model: () => el('div', { class: 'ask' }, (() => { const h = el('div'), R = schedule({ P1: [0, 5], P2: [2, 4], P3: [4, 3] }, 'rr', 2); gantt({ spans: R.spans, to: 12 }).mount(h, { on() {} }); return h; })(), el('p', { class: 'p' }, 'P1 ends at 11, P2 at 10 and P3 at 12. The waits are 11 − 0 − 5 = 6, 10 − 2 − 4 = 4 and 12 − 4 − 3 = 5. The average is 15 ÷ 3 = 5.')),
        points: [['The chart: P1 0–2, P2 2–4, P1 4–6, P3 6–8, P2 8–10, P1 10–11, P3 11–12', 4], ['P2 and P3 arrive just as a turn ends, so each joins the queue before the process that ran', 1], ['Waits of 6, 4 and 5', 3], ['Average 5', 2]] },
      { id: 'compare', name: 'Two orders, one average', from: 'Like slides 5 and 8', lesson: 'sjf',
        q: 'Four processes arrive together with bursts 6, 3, 8 and 4. Find the average waiting time for first come, first served and for shortest job first, and say why they differ.',
        model: 'First come, first served: the waits are 0, 6, 9 and 17, so the average is 32 ÷ 4 = 8. Shortest job first runs 3, 4, 6, 8: the waits are 0, 3, 7 and 13, so the average is 23 ÷ 4 = 5.75. The bursts at the front are added to everyone behind them, so putting the short ones first adds less.',
        points: [['First come, first served: waits 0, 6, 9 and 17, average 8', 3], ['Shortest job first: order 3, 4, 6, 8, average 5.75', 3], ['Reason: whatever runs first is added to every wait behind it', 2]] },
      { id: 'starve', name: 'Starvation and aging', from: 'From slide 13', lesson: 'priority',
        q: 'What is starvation? Name two schedulers where it can happen and one way to prevent it.',
        model: 'Starvation means a ready process may wait forever because others are always chosen first. It can happen under priority scheduling and under shortest job first. Aging prevents it: the longer a process waits, the higher its priority gets.',
        points: [['A ready process may never get the CPU', 2], ['Priority scheduling and shortest job first', 2], ['Aging: priority improves with waiting time', 2]] },
      { id: 'quantum', name: 'Choosing the quantum', from: 'From slide 12', lesson: 'rr',
        q: 'What goes wrong if the time quantum is very large, and what if it is very small?',
        model: 'If it’s larger than every burst, no process is ever stopped, and round robin becomes first come, first served. Response times get long. If it’s very small, the CPU spends much of its time on context switches.',
        points: [['Very large: it becomes first come, first served', 2], ['Very small: too many context switches', 2], ['The effect on response time', 1]] }]
  },

  notes: {
    lead: 'Every fix and addition, with its slide. One number on your slides is wrong, and it’s the first thing listed under Shortest job first.',
    list: [
      ['Left out: titles and questions', 'slides 1 and 14', 'There’s nothing to learn on them.'],
      ['Moved: the CPU burst cycle', 'slide 2', 'Only two words from it are needed later, burst and ready queue. They’re explained in the first lesson.']],
    sources: 'The added explanations follow <i>Operating System Concepts</i> by Silberschatz, Galvin and Gagne, 10th edition, chapter 5. <a href="https://www.cs.uic.edu/~jbell/CourseNotes/OperatingSystems/5_CPU_Scheduling.html" target="_blank" rel="noopener">These course notes</a> cover the same chapter for free.'
  }
});
