# Questions and feedback

Questions are where the learning happens, so spend your effort here. Feedback that explains is worth far more than “right” or “wrong”.

## Write them in this order

1. The one thing the question tests, as a statement. That's `point`. If you can't write it in one sentence, it's two questions.
2. The right answer with its reason. Work it out first, then write the wrong ones.
3. The wrong options. Each one is what a student gets by making a real slip.
4. The reason for each wrong option: what they probably did, then what's right.

## Wrong options come from real slips

Good places to look:

- a neighbouring idea: what greedy search would pick, what the median would be
- a step left out: forgot to subtract the arrival, forgot to divide
- the right rule on the wrong thing: compared with the whole burst instead of what's left
- a word taken literally: “optimal” means best for everyone
- the slide read too quickly

Not good: jokes, nonsense, “all of these”, two options that mean the same, something nobody would believe. Three options are enough. Two good ones beat four with fillers.

Keep all options about the same length and equally detailed. The right one tends to grow, because you want it to be exact. Cut it, or give the wrong ones the same amount of detail. The page shuffles them, so never write “option B” or “the last one”.

## Reasons that teach

| Weak | Good |
|---|---|
| “Wrong. The correct answer is 9.” | “That's the whole stay, 15 − 4. It was running for 2 of those.” |
| “P2 is not correct because P3 is the shortest.” | “Whoever goes first makes everyone else wait for its whole burst. P2 costs them 7 each, P3 only 2.” |
| “Correct! Well done!” | “It arrived at 2 and got the CPU at 6. Waiting starts when the process arrives, not when the chart does.” |

One to three short sentences. The reason has to help someone who picked it in good faith. The right option gets a reason too, because people guess.

For numbers, list the slips you expect: `wrong: { 11: 'That’s the whole stay…', 13: '…' }`. Work each of them out: what comes out if you forget the arrival? If you use the wrong row? `else` covers the rest: say what to check, not the answer.

## Cards that come back

A card returns days later, in mixed practice and in reviews, without its lesson. So it has to stand on its own: no “in the chart above”.

- One card per thing worth remembering, three to five in a big lesson, two or three in a small one.
- At least one asks to **use** the idea in a new case, not to repeat its definition.
- Calculations use `make`, with ranges where the numbers stay friendly and no slip gives the right answer by luck.
- Avoid ties, zeros and special cases unless they're the point.

## The exam page

`exam.questions` in `guide.js`: three to eight questions written the way this course asks them, from past papers if there are any, otherwise from the slides. Every kind of question the course uses should appear.

```
exam: { about: 'Written like your mid-terms, with marks for each point.', questions: [
  { id: 'quantum', name: 'Choosing the quantum', from: 'From slide 12', lesson: 'rr',
    q: 'What goes wrong if the quantum is very large, and what if it is very small?',
    model: 'If it’s larger than every burst, nobody is stopped, and round robin becomes first come, first served. …',
    points: [['Very large: it becomes first come, first served', 2], ['Very small: too many context switches', 2], ['The effect on response time', 1]] } ] }
```

`from` tells the truth: “Fall 2023, question 2”, or “Like slide 11, with other numbers”. `points` are what a marker would tick, with marks that add up to what the question is worth. The model answer is what a good student would write, in full sentences or with the whole table. `show: map(G, …)` or any other picture goes above the question, for a graph or a chart that's part of it. `model` can also be a function that returns a drawing, see `sample/scheduling/guide.js`.

## The cram sheet

`recall` rows are said out loud the night before: a short question, an answer under 30 words. Take the definitions, the formulas, the rule for choosing, and the trap. Three or four per big lesson. `keep: '…'` adds one line above them, for a formula or a table worth copying.
