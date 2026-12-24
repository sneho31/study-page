# The kit: what a lesson is written in

You write data. The kit draws it, asks it, saves it and brings it back. Never write CSS, buttons, quiz code or colours yourself: that's what makes every guide look and work the same.

Contents: [files](#files) · [a lesson](#a-lesson) · [text](#text) · [cards](#cards) · [exercises](#exercises) · [pictures](#pictures) · [graph search](#graph-search) · [which one for which idea](#which-one-for-which-idea) · [let code work it out](#let-code-work-it-out) · [your own drawing](#your-own-drawing-or-exercise)

## Files

```
WORK/
  slides.md      the notes as text (read_notes.py makes it)
  plan.json      every idea and where it's taught, one sheet per lesson
  shared.js      optional: functions several lessons use
  lessons/01-id.js, 02-id.js, …
  guide.js       title, exam questions, notes page
  proof.py       every asked number worked out a second time
  images/        optional: figures from the notes that have to be seen
```

Lesson files are plain JavaScript without imports. Everything below is already there: `lesson guide pick number write cards pairs html stack el` · `play fill solve order sort spot tune` · `cells tree flow ring sequence plot code codes gantt bars table timeline image picture`, and for graph search `graph steps map paper onPaper …`. Each lesson file has its own scope, so names can repeat. Only `shared.js` is seen by all.

## A lesson

```
lesson({
  id: 'rr',                    // one short lowercase word. Never change it later: saved answers hang on it
  title: 'Round robin',        // under 40 characters
  minutes: 14, needs: ['fcfs'],// earlier lessons it builds on; they draw the lines on the map
  why: 'A favourite in exams.',// optional, one line above the first step
  can: 'Run round robin with a queue and find the waits.',  // starts with a verb
  probe: 'back',               // the card that shows whether this lesson can be skipped
  terms: { quantum: 'The longest a process may run before the next one gets in.' },
  steps: [ { move, title, text, show, ask }, … ],
  cards: { back: {…}, waits: {…} },
  recall: [['Round robin', 'One queue. Run the front one for a quantum, then send it to the back.'], …],
  notes: [['Added: the queue', 'slide 11', 'The slide shows the chart but not the queue behind it.'], …]
});
```

A step: `move` is one of `try problem idea work words solved alone mistake when check`. `title` is a short sentence. `text` is under 45 words. `show` is a picture, `ask` is an exercise. Exam questions in `guide.js` take a `show` as well. Optional: `group: 'Practise for the exam'` starts a new part of the contents, `name: 'run it yourself'` changes the label on the Next button.

On a phone the order is title, text, picture, exercise. On a laptop the picture sits beside the rest and stays in view.

## Text

`[[term]]` opens the definition from `terms`; `[[time left|remaining time]]` shows other words. `->` becomes an arrow. `` `code` `` is code. `<b>` and `<i>` work.

Maths goes in double braces, written plainly: `{{x_1 = (a+b)/2}}`, `{{sqrt(b^2 - 4a c)}}`, `{{sum_(i=1)^n x_i}}`, `{{P(A|B)}}`, `{{alpha <= 0.05}}`, `{{3 xx 4}}` (times), `{{bar(x)}}`, `{{[[1,2],[3,4]]}}` (matrix), `{{"waiting time"/3}}`, `{{O(b^m)}}`, `{{O(n log n)}}`, `{{O(b^(C*/epsilon))}}`. A formula of its own: `html('<p class="formula">{{F = m a}}</p>')`. Plain sums need no braces: `(9 + 1) ÷ 2 = 5`. Every sum you write is worked out again by the check.

Write ’ and “ ”, not ' and ", inside texts.

## Cards

A card tests one point and can come back on its own days later, so it has to make sense without the lesson around it.

```
cards: {
  back: { point: 'After its quantum, a process goes to the back of the queue',
    q: 'The queue is P1, P2, P3. P1’s turn ends and it isn’t finished. What’s the queue now?',
    options: [ { t: 'P2, P3, P1', ok: true, why: '…' }, { t: 'P1, P2, P3', why: '…' }, { t: 'P2, P3', why: '…' } ] },

  waits: { point: 'Waiting is end − arrival − burst',          // new numbers every time
    make: r => { const a = 1 + Math.floor(r() * 4), b = 2 + Math.floor(r() * 5), w = 3 + Math.floor(r() * 6), e = a + b + w; return {
      q: `A process arrives at ${a}, needs ${b} and ends at ${e}. How long did it wait?`, num: w,
      wrong: { [e - a]: `That’s the whole stay. It was running for ${b} of it.` }, why: `${e} − ${a} − ${b} = ${w}.` }; } },

  say: { point: '…', q: 'What is starvation?', model: 'A full answer.', points: ['First marking point', 'Second one'] }
}
```

`r()` gives a random number from 0 to 1. Use it, never `Math.random()`. A card can also have `code: 'x = 1\nprint(x)'` or a picture in `show`.

Put `card: 'waits'` on the exercise that teaches it. A miss there makes the card come back, and `ask: cards(['back', 'waits', 'say'])` is the check at the end.

## Exercises

Every wrong answer needs its own reason. Look at the examples: the reason says what the student probably did, then what's right.

**pick**: one tap, answered straight away. `head` is an optional first line.

```js step
{ move: 'try', title: 'Who should go first?', text: 'Four jobs are waiting. You want the average wait as low as possible.',
  show: bars({ rows: [{ n: 'P1', v: 5 }, { n: 'P2', v: 7 }, { n: 'P3', v: 2 }] }),
  ask: pick({ prompt: 'Take a guess. It isn’t scored.', options: [
    { t: 'P2', head: 'Then the others wait 7.', why: 'Whoever goes first makes everyone else wait for its whole burst.' },
    { t: 'P3', ok: true, head: 'Yes, it costs the others the least.', why: 'The others wait only 2.' },
    { t: 'P1', why: 'That makes the others wait 5. P3 would cost them only 2.' }] }) }
```

**number**: one value to work out. `unit`, `near: .01` (tolerance), `else` (reason for any other wrong number) and `set` (changes the picture afterwards) are optional.

```js step
{ move: 'idea', title: 'A stay is waiting plus running', text: 'Take the running time away from the whole stay, and what’s left is waiting.',
  show: html('<p class="formula">waiting = end − arrival − burst</p>'),
  ask: number({ q: 'It arrives at 4, needs 2 and ends at 15. How long did it wait?', num: 9, unit: 'ms',
    wrong: { 11: 'That’s the whole stay. It was running for 2 of it.', 13: 'It wasn’t there before 4. Take the arrival away too.' }, why: '15 − 4 − 2 = 9.' }) }
```

**play**: a run on the picture, where the student says what comes next before it happens. Each frame's `set` changes the picture in `show`. Without `ask`, a frame gets a “Go on” button.

```js step
{ move: 'work', title: 'Find 23 in a sorted list', show: cells({ items: [2, 5, 8, 12, 16, 23, 38], point: { low: 0, mid: 3, high: 6 }, mark: { 3: 'on' } }),
  ask: play({ frames: [
    { say: 'The middle one is 12.', ask: { q: 'Which half is left?', options: [{ t: 'Left', why: 'Everything on the left is smaller than 12, so 23 can’t be there.' }, { t: 'Right', ok: true, why: '23 is bigger than 12.' }] } },
    { set: { point: { low: 4, mid: 5, high: 6 }, mark: { 0: 'off', 1: 'off', 2: 'off', 3: 'off', 5: 'on' } }, say: 'Low moves to 4.', ask: { q: 'What is mid now?', num: 5, wrong: { 4: 'That’s low. Mid is halfway: (4 + 6) ÷ 2.' } } },
    { set: { point: { mid: 5 }, mark: { 5: 'done' } }, say: 'It’s 23. Found, after 2 looks.' }], end: 'Going from the left would have taken 6.' }) }
```

**fill**: a table with gaps, asked one at a time. Fill the first row yourself, as the model. A gap is `{ num, … }` or `{ options, … }`, with its own `q`, `why`, `card` and `set` if needed. In a table with more than four rows, the rows after the current one appear as they're reached, unless they hold numbers the student needs. `whole: true` shows everything from the start.

```js step
{ move: 'solved', title: 'Fill in the exam table', text: 'P1 is done for you.',
  show: gantt({ spans: [{ t: 'P1', from: 0, to: 5 }, { t: 'P2', from: 5, to: 8 }], to: 9 }),
  ask: fill({ head: ['', 'Arrives', 'Burst', 'Ends', 'Waits'], rows: [
    ['P1', 0, 5, 5, 0],
    ['P2', 1, 3, { num: 8, q: 'When does P2 end?', wrong: { 5: 'That’s when it starts.' } }, { num: 4, wrong: { 7: 'That’s its whole stay. Take the burst away too.' }, why: '8 − 1 − 3 = 4.' }]], end: 'The marks are in the rows.' }) }
```

**solve**: a worked solution whose later lines are the student's. `given: 1` shows the first line. `make` gives another one with new numbers. It may return `set` (or `graph` for a map) too, so the picture changes with it.

```js step
{ move: 'solved', title: 'How strongly do buyers react?',
  ask: solve({ q: 'The price rises from 10 to 12 taka and sales fall from 100 to 80. Find the price elasticity of demand.', given: 1, steps: [
    { name: 'Percent change in quantity', work: '−20 ÷ 100 = −20%' },
    { name: 'Percent change in price', work: '2 ÷ 10 = 20%', q: 'What’s the percent change in price?', num: 20, unit: '%', wrong: { 2: 'That’s the change in taka. Divide it by the old price, 10.' } },
    { name: 'Divide', work: '−20 ÷ 20 = −1', num: -1, wrong: { 1: 'Keep the sign: the quantity fell.' }, why: 'The minus says they move in opposite directions.' }],
    end: 'Quantity changes exactly as fast as the price.',
    make: r => { const p = 10 * (1 + Math.floor(r() * 4)), k = 1 + Math.floor(r() * 4); return { q: `The price rises by ${p}% and sales fall by ${p * k}%. What’s the elasticity?`, steps: [{ name: 'Divide', work: `−${p * k} ÷ ${p} = −${k}`, num: -k, wrong: { [k]: 'Keep the sign: the quantity fell.' } }] }; } }) }
```

**order**: lines to tap in the right order. `why` is said when the line is tapped too early. `extra` are lines that don't belong. `code: true` for code. `set` changes the picture at the end.

```js step
{ move: 'work', title: 'Put the loop back together',
  ask: order({ code: true, prompt: 'Tap the lines in order.', items: [
    { t: 'low = 0', why: '-' }, { t: 'while low <= high:', why: 'Low has to exist before the loop can test it.' }, { t: '    mid = (low + high) // 2', why: 'That line belongs inside the loop.' }],
    extra: [{ t: 'low = len(a)', why: 'Low is the left end, so it starts at 0.' }], end: 'Each round halves what’s left.' }) }
```

**sort**: real cases into groups. The best exercise for theory. `not` says why each other group is wrong.

```js step
{ move: 'when', title: 'Stack or queue?',
  ask: sort({ prompt: 'Which one does it need?', bins: ['Stack', 'Queue'], items: [
    { t: 'Undo in a text editor', bin: 'Stack', why: 'The last change is undone first.', not: { Queue: 'A queue would undo your oldest change first.' } },
    { t: 'Jobs waiting for a printer', bin: 'Queue', why: 'First sent, first printed.', not: { Stack: 'Then the newest job would always jump ahead.' } },
    { t: 'A browser’s Back button', bin: 'Stack', why: 'Back goes to the page you just left.', not: { Queue: 'That would take you to the first page you ever opened.' } }], end: 'Ask which one leaves first.' }) }
```

**spot**: one line is wrong. `wrong` counts from 0. `check` says why each other line is fine.

```js step
{ move: 'mistake', title: 'This loop reads past the end',
  ask: spot({ code: true, lines: ['int low = 0, high = n;', 'while (low <= high) {', '  int mid = (low + high) / 2;'], wrong: 0,
    head: 'High starts one too far.', why: 'The last index is n − 1.', check: { 1: 'Low and high can meet, and that item still needs checking.', 2: 'That’s the middle, rounded down.' } }) }
```

**tune**: change a value until something happens. `see` returns the rows to show, what to change in the picture, and `hit` when the goal is reached.

```js step
{ move: 'when', title: 'How high can the price go?',
  show: plot({ h: 200, x: { to: 100, name: 'Quantity' }, y: { to: 20, name: 'Price' }, curves: [{ name: 'Demand', pts: [[0, 20], [100, 0]] }] }),
  ask: tune({ prompt: 'Find a price where you take in 500.', vars: [{ k: 'p', name: 'Price', from: 4, min: 2, max: 18, step: 2, unit: 'taka' }],
    see: v => { const q = 100 - 5 * v.p; return { rows: [['Sold', q], ['Taken in', q * v.p]], set: { dots: [{ x: q, y: v.p, guide: true }] }, hit: q * v.p >= 500 }; },
    head: '10 taka is the top.', why: 'Above it, fewer sales cost more than the higher price brings in.' }) }
```

**write**: an answer in words, compared with marking points. Claude can mark it on the page if the student asks.

```js step
{ move: 'alone', title: 'Write it as an exam answer',
  ask: write({ q: 'What is starvation, and how does aging solve it?', source: 'From slide 13.', model: 'A ready process with a low priority may never run, because others are always chosen first. Aging raises its priority the longer it waits, so in the end it runs.',
    points: ['A ready process may wait forever.', 'Others are always chosen first.', 'Aging raises the priority while it waits.'] }) }
```

**pairs** goes in `show` for exam words: `pairs([['the line', 'ready queue'], …], { cover: 'Cover the exam words and test yourself' })`.
**stack(a, b)** puts two pictures or exercises in one step.

## Pictures

They lay themselves out for the space they get. Change them from an exercise with `set: {…}`: the keys you send replace the old ones. Marks everywhere: `'on'` now, `'done'`, `'off'` faded, `'bad'` a mistake, `'new'` just added.

```js pictures
cells({ rows: { arr: [3, 7, 1, 9] }, point: { arr: { i: 0, j: 2 } }, mark: { arr: { 2: 'on' } } })   // arrays, memory; several rows
cells({ kind: 'stack', items: ['main()', 'area()'], mark: { 1: 'on' } })                              // 'stack' or 'queue'
tree({ root: ['8', ['3', ['1'], ['6']], ['10', null, ['14']]], path: ['8', '3', '6'], mark: { 6: 'on' } })   // null keeps an empty side
tree({ root: ['a=3', ['b=3', ['b1=3'], ['b2=12']], ['c=2', ['c1=2'], ['c2=8']]], levels: ['MAX', 'MIN'], cut: ['c2'], edge: { b: 'left', c: 'right' } })   // id=label when labels repeat
flow({ nodes: { a: 'Design', b: 'Build|small steps', c: 'Test' }, links: ['a>b', 'b>c', 'c>b: fails'], mark: { c: 'on' }, hot: ['c>b'] })   // processes, states, classes
ring({ nodes: ['Plan', 'Build', 'Review', 'Improve'], center: '2 weeks', mark: { 0: 'on' } })        // cycles
sequence({ who: ['Client', 'Server'], msgs: [{ from: 0, to: 1, t: 'SYN' }, { at: 1, t: 'waits' }, { from: 1, to: 0, t: 'SYN-ACK', lost: true }], now: 0 })   // upto: 1 hides later ones
plot({ x: { to: 100, name: 'Quantity' }, y: { to: 20, name: 'Price' }, curves: [{ name: 'Demand', pts: [[0, 20], [100, 0]] }, { name: 'Supply', pts: [[0, 2], [100, 18]], kind: 'soft' }], dots: [{ x: 50, y: 10, t: 'balance', guide: true }] })
plot({ x: { from: -2, to: 4, name: 'x' }, y: { from: -1, to: 9, name: 'f(x)' }, curves: [{ name: 'x²', of: x => x * x }], areas: [{ pts: [[0, 0], [1, 1], [1, 0]], t: '' }] })
code({ text: 'for (int i = 0; i < n; i++) {\n  sum += a[i];\n}', mark: { 2: 'on' } })              // lines count from 1, under 38 characters
codes({ Before: 'price = base * 0.9;', After: 'price = base * rate(type);' })                        // a switch between versions
gantt({ rows: ['CPU'], spans: [{ t: 'P1', from: 0, to: 4 }, { t: 'P2', from: 4, to: 7, kind: 'on' }], to: 8, marks: [{ x: 2, t: 'P2 arrives' }] })   // upto: 4 shows the first part
bars({ rows: [{ n: 'Linear', v: 1000 }, { n: 'Binary', v: 10, kind: 'on' }], unit: 'looks' })
table({ head: ['', 'Stack', 'Queue'], rows: [['Removes', 'the newest', 'the oldest']], mark: { '0:1': 'on' } })
timeline({ events: [['1969', 'Four computers are linked', 'ARPANET'], ['1983', 'TCP/IP becomes the rule']], mark: { 1: 'on' } })
```

`image('slide-12.png', { alt: '…', pins: [[40, 25, 'ALU']], note: 'Slide 12' })` shows a figure from the notes that can't be redrawn: a photo, a screenshot, a microscope image. Copy it from `pages/` to `images/`, cropped. Redraw everything else, because slide figures are usually too small for a phone.

## Graph search

Graphs have their own set. It runs the search, asks for each step and writes the reason for every wrong answer. `by` is `'bfs'`, `'dfs'`, `'ucs'`, `'greedy'` or `'astar'`. It opens each node once; `{ tree: true }` keeps every route instead. Ties go alphabetically. Say both on the page, because courses differ.

Put the graph at the top of the file. `>` is one-way, `-` goes both ways, the number is the cost, `left` is the heuristic (leave it out if there's none):

`const G1 = graph({ start: 'S', goal: 'G', size: [350, 210], at: { S: [40, 105], A: [140, 40], B: [140, 170], C: [230, 40], G: [310, 105] }, roads: 'S>A 1, S>B 4, A>C 2, B>G 1, C>G 5', left: { S: 4, A: 5, B: 1, C: 3, G: 0 } });`

Watch it run, with the queue, stack (`kind: 'stack'`) or fringe (`cells({ index: false, items: ['S 0'] })`) under the map:

```js step
{ move: 'work', title: 'Breadth-first, one node at a time', show: stack(map(G1, { left: false }), cells({ kind: 'queue', items: ['S'] })),
  ask: play({ frames: steps(G1, 'bfs').frames, end: 'It reaches every place in the order of how many roads away it is.' }) }
```

The exam's table, half done:

```js step
{ move: 'solved', title: 'The table your exam wants', text: 'The first row is done. Ties go in alphabetical order.', show: map(G1, { left: false }),
  ask: fill({ ...steps(G1, 'ucs').table({ given: 1 }), end: 'Write the order, the path and the cost under your table.' }) }
```

A whole question on paper, checked here, with new graphs after it:

```js step
{ move: 'alone', title: 'Now one on your own', text: 'Do the whole table on paper first. Open each node once, and break ties alphabetically.', show: map(G1, { words: 'exam', left: false }),
  ask: paper(G1, { by: 'ucs', more: true }) }
```

As a card that comes back with a new graph: `cards: { paper: onPaper('ucs') }`, with `card: 'paper'` on the step above. `steps(G, by)` also gives `order`, `path` and `cost` to use in your own questions. `map` takes `{ left: false }` to hide the heuristic, `{ words: 'exam' }` to write `h=4`, and `{ view: { open: ['S'], list: ['A', 'B'], path: ['S', 'A'] } }` for a state in the middle; `set: { open, list, path, roads: ['A>B'], tags: { A: '3' } }` changes it.

`trace`, `spotTrace`, `tuneGuess`, `sumBars`, `peek` and `duo` are for lessons about A* only: see `sample/astar`.

## Which one for which idea

| The idea is | Picture | The student |
|---|---|---|
| an algorithm on data | the array, tree or graph itself | predicts the next step: `play` |
| a schedule, a pipeline | `gantt` (with a queue) | `play`, then `fill` for the times |
| a protocol, who does what | `sequence` | `play`: what happens if this one is lost? |
| code, OOP, refactoring | `codes` before and after | `order` the lines, `spot` the bug |
| a formula or a calculation | the formula beside a drawing or `plot` | `solve`, half given, then a new one |
| something that depends on a value | `plot` or `gantt` that moves | `tune` until it happens |
| states, a process, a life cycle | `flow` or `ring` | `play` through it, or `order` the stages |
| two or three things to tell apart | `table` with 3 to 5 rows | `sort` real cases |
| a definition | the smallest example of it | `pick` an example, then `write` it |
| a rule with a reason | what goes wrong without it | predicts the damage |
| dates and events | `timeline` | `order` them, then says why one led to the next |
| proofs, derivations | the lines, one at a time | `order`, or `spot` the wrong step |

## Let code work it out

If a run has more than two or three states, write a small function that produces the frames, and use its results for the answers. One source means the chart, the question and the reason can't disagree. `sample/scheduling/shared.js` and `lessons/04-rr.js` show how. Then `proof.py` works out the same numbers in another way.

```
const frames = run.map((s, i) => ({ set: { items: s.queue }, say: `${s.p} runs until ${s.to}.`,
  ask: run[i + 1] ? { q: 'Who runs next?', options: names.map(n => ({ t: n, ok: n === run[i + 1].p, why: '…' })) } : null }));
```

## Your own drawing or exercise

`` picture(`<path class="ln" d="M20 40H120"/><rect class="bx on" x="120" y="20" width="80" height="40" rx="8"/><text class="tx b in" x="160" y="45" text-anchor="middle">4 Ω</text>`, { h: 80, alt: 'A resistor' }) `` is an SVG 350 wide. Classes: `ln`, `ln hot`, `ln bad` for lines, `bx`, `bx on`, `bx bad` for boxes, `tx`, `tx b` (bold), `tx in` (inside a box), `tx soft` for text, `tip` for arrow heads. Draw circuits, free-body diagrams, gates and geometry this way: real things from the topic, never decoration. Keep text at least 14 units high.

Only if nothing above fits: `{ kind: 'own', mount(host, ctx) { …; ctx.done(); } }`. Call `ctx.done()` when it's finished and `ctx.emit('set', {…})` to change the picture. The check can't press it, so press every path yourself.
