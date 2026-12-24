/* Sample: a big lesson about an algorithm (A* search). Content only: the kit does the layout, the traces and the feedback. */

/* made for this lesson: greedy, uniform-cost and A* each choose something different */
const MAP = graph({ start: 'S', goal: 'G', size: [350, 264], hideLeft: ['S'],
  at: { S: [175, 25], B: [66, 116], C: [175, 116], D: [290, 116], E: [242, 194], G: [140, 238] },
  roads: 'S>B 6, S>C 3, S>D 2, B>G 4, C>E 4, D>E 6, E>G 1',
  left: { S: 5, B: 1, C: 3, D: 7, E: 1, G: 0 } });
/* slide 16, asked again in Spring 2019 and Fall 2025 */
const SLIDE16 = graph({ start: 'S', goal: 'G', size: [350, 250],
  at: { S: [175, 25], A: [72, 84], C: [278, 84], B: [72, 172], D: [278, 172], G: [175, 225] },
  roads: 'S>A 2, S>C 2, A>B 1, C>B 2, C>D 2, B>G 3, D>G 3',
  left: { S: 6, A: 4, B: 1, C: 3, D: 1, G: 0 } });
/* Fall 2019, question 1 */
const FALL19 = graph({ start: 'S', goal: 'G', size: [350, 268],
  at: { S: [27, 134], A: [96, 40], D: [96, 228], B: [175, 134], C: [254, 40], E: [254, 228], G: [323, 134] },
  roads: 'S>A 3, S>D 2, A>B 5, A>C 10, B>C 2, D>B 1, B>E 1, D>E 4, C>G 4, E>G 3',
  left: { S: 7, A: 9, B: 4, C: 2, D: 5, E: 3, G: 0 } });
/* slide 18 */
const SLIDE18 = graph({ start: 'S', goal: 'G', size: [350, 150], hideLeft: ['S'],
  at: { S: [36, 118], A: [175, 30], G: [314, 118] },
  roads: 'S>A 1, A>G 3, S>G 5', left: { S: 7, A: 2, G: 0 } });
const BIG = { w: 20, h: 16, from: [5, 4], to: [16, 11], walls: [[9,8],[10,4],[10,8],[11,4],[11,8],[12,4],[12,5],[12,6],[12,7],[12,8],[13,9],[13,10],[13,11],[13,12]] };

lesson({
  id: 'astar', title: 'A* search', minutes: 15, probe: 'next',
  why: 'Asked in 22 of 25 past mid-terms. About 15 minutes.',
  can: 'Run A* by hand on a graph and give the path and cost.',
  terms: {
    'tree search': 'Tree search keeps every route on the list, even two routes to the same place. Graph search expands each place only once.',
    admissible: 'A heuristic is admissible if h(n) is never more than the real cost from n to the goal.'
  },
  steps: [
    { move: 'try', group: 'Understand it',
      title: 'Which place would you open next?',
      text: 'You want the cheapest route from S to the goal. For each place you know what you’ve paid, and you have a guess of what’s left. Opening a place shows its roads.',
      show: peek(MAP),
      ask: pick({ prompt: 'Take a guess. It isn’t scored.', options: [
        { t: 'B', head: 'B is what greedy search would open.', why: 'B looks closest to the goal, with only 1 left. But you paid 6 to reach it, so the whole route comes to about 7. Through C it comes to about 6.' },
        { t: 'C', ok: true, head: 'C is what A* opens too.', why: 'You’ve paid 3 and about 3 is left, so the whole route comes to about 6. Through B it’s about 7, and through D about 9.' },
        { t: 'D', head: 'D is what uniform-cost search would open.', why: 'D was the cheapest to reach, at 2. But about 7 is still left, so the whole route comes to about 9. Through C it comes to about 6.' }] }) },

    { move: 'problem', name: 'two searches, two problems',
      title: 'Each search you know ignores something',
      text: 'Greedy search follows the guess of what’s left. Uniform-cost search follows what’s been paid. Here’s one big map for both. Every square costs 1 to cross.',
      show: duo(BIG, [['h', 'Greedy'], ['g', 'Uniform-cost']]),
      ask: pick({ prompt: 'Before you run them: which one is sure to find the cheapest route?', options: [
        { t: 'Greedy', head: 'Greedy was quick, but it missed.', why: 'It opened only 33 squares, and came back with a route costing 28. Uniform-cost found one costing 20, but it had to open 280 squares.' },
        { t: 'Uniform-cost', ok: true, head: 'Yes, but look how hard it works.', why: 'It found the cheapest route, 20, by opening 280 squares. Greedy opened only 33, and came back with a route costing 28.' }],
        after: () => Study.el('p', { class: 'p', style: 'margin-top:14px' }, 'Greedy never looks at what it has paid. Uniform-cost never looks at what’s left. You want one search that looks at both.') }) },

    { move: 'idea',
      title: 'A* adds the two numbers',
      text: 'What you’ve paid, plus the guess of what’s left, is about what the whole route will cost. A* always opens the place with the smallest total.',
      show: sumBars([{ n: 'B', g: 6, h: 1 }, { n: 'C', g: 3, h: 3 }, { n: 'D', g: 2, h: 7 }], { zeroOnAnswer: true }),
      ask: pick({ card: 'special', glance: true, prompt: 'Tap each search to see what it reads. Then: if every guess were 0, what would A* turn into?', options: [
        { t: 'Greedy', head: 'It turns into uniform-cost.', why: 'Greedy compares only the guesses, and now they’re all 0, so it has nothing to compare. The total is just what you’ve paid, and that’s what uniform-cost reads.' },
        { t: 'Uniform-cost', ok: true, head: 'Yes, uniform-cost.', why: 'With every guess at 0, the total is just what you’ve paid, and that’s all uniform-cost compares. Your mid-terms ask this one, so it comes back in two steps.' }],
        after: (x, ctx, again) => { const p = panel(BIG, 'f', 'A* on the big map', { side: true, text: 'The cheapest route again, with far less searching than uniform-cost.' }); setTimeout(() => p.play(again), 500); p.node.style.marginTop = '20px'; return p.node; } }) },

    { move: 'work', name: 'run it yourself', pin: true,
      title: 'Run A* to the goal',
      show: map(MAP),
      ask: trace(MAP, { look: 'list', from: 2, sums: x => x.n === 'E', askStop: true, cards: { sum: 'sum', pick: 'next', stop: 'stop' },
        begin: 'A* has opened S, then C. C leads to E, so E joins the list of places waiting to be opened.',
        end: 'B’s guess was too low: it said 1, and the road cost 4. That cost A* one extra step, but it still got the right answer.' }) },

    { move: 'words', group: 'Practise for the exam',
      title: 'The same idea in exam words',
      text: 'Your slides and mid-terms use these names for what you just did.',
      show: pairs([
        ['what you’ve paid', 'g(n), path cost (backward cost)'],
        ['the guess of what’s left', 'h(n), heuristic (forward cost)'],
        ['the total', 'f(n) = g(n) + h(n)'],
        ['the list', 'fringe, a priority queue on f'],
        ['open a place', 'expand, pop or dequeue a node'],
        ['stop when the goal is opened', 'stop when a goal is dequeued, not when it’s enqueued']],
        { cover: 'Cover the exam words and test yourself' }),
      ask: write({ card: 'special', prompt: 'Your turn, in exam words.',
        q: 'Explain: “Uniform-cost search is a special case of A*.”',
        source: 'Asked in Fall 2018, Fall 2020 (makeup), Fall 2021 and Summer 2023.',
        model: 'A* orders the fringe by f(n) = g(n) + h(n). If h(n) = 0 for every node, then f(n) = g(n), which is what uniform-cost orders by. So uniform-cost is A* with the zero heuristic.',
        points: ['Uniform-cost orders the fringe by g(n) alone.', 'With h(n) = 0 for every node, f(n) = g(n).', 'So both expand nodes in the same order.'] }) },

    { move: 'solved', name: 'a half-solved question', pin: true,
      title: 'A mid-term question, half solved',
      text: 'This graph is on slide 16, and it came back in Spring 2019 and Fall 2025. For A* [[tree search]] the answer is a table, and every row is the same three moves.',
      show: map(SLIDE16, { words: 'exam' }),
      ask: stack(
        html('<ol class="moves"><li>Expand the node with the smallest f. Break ties alphabetically.</li><li>If it’s the goal, stop.</li><li>If not, add its neighbours, each with <span class="rt">g + h = f</span>.</li></ol>'),
        trace(SLIDE16, { look: 'table', from: 3, explain: true, sums: (x, row) => row > 2, cards: { sum: 'sum', pick: 'next' }, begin: 'Three rows are done for you. Finish the table.' })) },

    { move: 'alone', pin: true,
      title: 'Now one on your own',
      text: 'Fall 2019, question 1(a): give the solution path and cost for A* tree search. Break ties alphabetically. Do the whole table on paper first, then tap your answer in here.',
      show: map(FALL19, { words: 'exam' }),
      ask: paper(FALL19, { card: 'paper', more: true }) },

    { move: 'mistake', pin: true,
      title: 'This answer is wrong. Find out why.',
      text: 'A student ran A* on the first map and got S -> D -> E -> G for 9. You know there’s a route for 8. One number in the working is wrong.',
      show: map(MAP),
      ask: spotTrace({ card: 'sum', prompt: 'Tap the wrong number.', wrong: '1:0',
        rows: [['S', [['B', 6, 1], ['C', 3, 3], ['D', 2, 7]]], ['C', [['E', 10, 1]]], ['B', [['G', 10, 0]]], ['D', [['E', 8, 1]]], ['E', [['G', 9, 0]]], ['G', []]],
        result: 'Answer: S -> D -> E -> G, cost 9.',
        check: { '2:0': 'Through B you pay 6 + 4 = 10, and nothing is left at the goal.', '3:0': 'Through D you pay 2 + 6 = 8, and E’s guess is 1.', '4:0': 'Through D and E you pay 8 + 1 = 9, and nothing is left at the goal.' },
        head: 'That’s it. E should be 7 + 1 = 8.',
        why: ['The student took C’s total, 6, and added the road, 4. But 3 of that 6 was only C’s guess. Once you leave C, its guess no longer counts. What you’ve really paid is 3 + 4 = 7.', 'Build every total from what you’ve paid, never from the last total.'] }) },

    { move: 'when', name: 'when to trust it',
      title: 'When can you trust the answer?',
      text: 'A* believes the guesses. The cheapest route here goes through A and costs 4. Raise A’s guess until A* returns the wrong one.',
      show: map(SLIDE18, { left: false }),
      ask: tuneGuess(SLIDE18, 'A', { from: 2, max: 7, card: 'toobig', prompt: 'Find the first guess that breaks it.',
        head: 'A guess of 5 breaks it.',
        why: ['Now A’s total is 6 and the direct road’s is 5. A* opens G first, stops, and pays 5 instead of 4.',
          'The real cost from A is 3. A guess of 3 or less can never do this. At 4 the totals tied, and only alphabetical order saved it.',
          '<b>A* is sure to return the cheapest route if no guess is ever more than the real cost left.</b> A heuristic like that is called [[admissible]].'],
        after: () => Study.el('div', { style: 'margin-top:20px' }, Study.el('h3', { style: 'margin-bottom:8px' }, 'Which search, when'), Study.el('ul', { class: 'when' }, [['You have a guess that’s never too high', 'A*'], ['You have no guess', 'Uniform-cost'], ['You need any route, fast', 'Greedy']].map(([a, b]) => Study.el('li', {}, Study.el('span', {}, a), Study.el('b', {}, b)))), Study.el('p', { class: 'note', style: 'margin-top:10px' }, 'The rule in bold is for tree search, which is what you’ve been running. Graph search needs a stricter one, and that’s the next lesson.')) }) },

    { move: 'check',
      title: 'Quick check',
      text: 'Three questions. Choose, then say how sure you are. Anything you miss comes back on a later day.',
      ask: cards(['next', 'stop', 'constant']) }
  ],

  /* each card tests one point and can come back on its own */
  cards: {
    next: Search.nextCard, sum: Search.sumCard, stop: Search.stopCard, paper: Search.paperCard,
    constant: { point: 'Giving every node the same h doesn’t change the order',
      q: 'Summer 2022: “A* with h(n) = c, the same constant c > 0 for every node, is guaranteed to be optimal.”',
      options: [
        { t: 'True, because every f goes up by the same c', ok: true, why: 'A* then expands nodes in uniform-cost’s order, and uniform-cost is optimal. So an admissible h is enough for the best answer, but it isn’t the only way to get it.' },
        { t: 'False, because h has to be 0 at the goal node', why: 'An admissible h does need that, and this one isn’t admissible. But adding the same c to every f doesn’t change which is smallest. A* expands in uniform-cost’s order and still returns the cheapest route.' },
        { t: 'False, because A* then behaves like greedy search', why: 'Greedy compares h alone. Here every h is the same, so h decides nothing and g decides everything. That’s uniform-cost, and it’s optimal.' }] },
    special: { point: 'Uniform-cost is A* with h(n) = 0',
      q: 'If h(n) = 0 for every node, A* behaves exactly like which search?',
      options: [
        { t: 'Uniform-cost search', ok: true, why: 'f(n) = g(n) + 0 = g(n), and uniform-cost orders the fringe by g(n).' },
        { t: 'Greedy best-first search', why: 'Greedy orders by h(n). With every h at 0, all that’s left in f(n) is g(n), and that’s what uniform-cost orders by.' },
        { t: 'Breadth-first search', why: 'Only if every road costs the same. In general f(n) = g(n), the path cost, and that’s uniform-cost’s order.' }] },
    toobig: { point: 'A guess above the real cost can give a wrong answer',
      q: 'At one node h(n) = 6, but the real cost left is 4. What can go wrong with A* tree search?',
      options: [
        { t: 'It may return a route that isn’t the cheapest', ok: true, why: 'The node on the best route can look too expensive, so A* may expand a worse goal first and stop there.' },
        { t: 'It may keep expanding nodes and never reach a goal', why: 'A guess that’s too high doesn’t trap the search. The danger is that A* expands a worse goal first and stops there.' },
        { t: 'Nothing, because h only changes how fast A* runs', why: 'That’s true only while no h is above the real cost. At 6, this node can look too expensive, and A* may stop at a worse goal.' }] }
  },

  recall: [
    ['Which node does A* expand next?', 'The one on the fringe with the smallest f(n) = g(n) + h(n).'],
    ['When does A* stop?', 'When it expands (dequeues) a goal. Adding a goal to the fringe isn’t enough.'],
    ['When is A* tree search sure to be optimal?', 'When h is admissible: h(n) is never more than the real cost from n to the goal.'],
    ['Why is uniform-cost a special case of A*?', 'With h(n) = 0 for every node, f(n) = g(n), and that’s uniform-cost’s order.']],

  notes: [
    ['Fixed: “less than” should be “at most”', 'slide 18', 'The slide says estimates must be less than actual costs. Equal is fine too: at the goal the guess is 0, and so is the cost left. The rule in step 9 says “never more than”.'],
    ['Added: why the two numbers are added', 'slides 13 to 15', 'Steps 1 to 3 show what goes wrong when a search reads only one of them.'],
    ['Turned into a decision: when to stop', 'slide 17', 'In step 4 the goal joins the list early, and you decide whether A* is finished.'],
    ['Kept: the exam graph', 'slide 16', 'Step 6 solves the first three rows and you finish the rest.'],
    ['Kept: the guess that’s too high', 'slide 18', 'Step 9 uses the same graph, and you find the point where it breaks.'],
    ['Fixed: a quiz question from the old guide', 'chapter 6 quiz', 'In the X, Y, Z question, greedy and A* picked the same node, so you could be right for the wrong reason. In the new version each search picks a different one.'],
    ['Mine, not your teacher’s', 'steps 1 to 4, 8', 'The first map, the big grid and the student’s mistake were made for this lesson. Every trace was worked out by code and checked a second time by a separate program.']]
});
