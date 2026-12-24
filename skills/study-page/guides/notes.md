# From weak notes to a plan

The notes are the syllabus, not the script. Everything in them gets covered. Nothing gets copied just because a slide said it. Most lecture notes are thin: they were made to be talked over, and the talk is missing.

## Read everything

`read_notes.py` gives you the text and the pictures. Read `slides.md` from start to end, then open the page pictures it lists. Diagrams, charts, code screenshots and handwriting often hold what the text leaves out. Add what you see to `slides.md` under that slide, like `[chart] P1 0-3, P2 3-6`, so later steps can work from the text alone.

Something illegible or cut off: write down what you can read and put it on the list for the user. Don't guess.

The numbers in `slides.md` are slides or pages. A text without pages gets numbered parts, which the student can't see, so name the heading instead: “Notes, Paging”.

If there are past papers, read them with `--exam` before you plan. They show what is asked, in which words and for how many marks, and that decides which lessons are big.

## List every idea

Fill `ideas` in `plan.json`. One idea is one thing a student could be asked. A slide can hold three, and one idea can run over five slides.

```json
{"idea": "Preemptive shortest job first", "slides": [9], "label": "suspect",
 "why": "The average on the slide doesn't match its own sum", "at": ["sjf-5", "sjf-7", "sjf.left"],
 "proof": "(9 + 1 + 0 + 1) / 4 = 2.75, and proof.py gets the same waits"}
```

`at` stays empty until the lessons exist. Slides without an idea (titles, “Questions?”) go into `skipped` with a reason. The check stops you if a slide is in neither.

## Give each idea a label

| Label | It means | You do |
|---|---|---|
| `clear` | Explained well enough to learn from | Say it in simpler words |
| `thin` | Named or shown, not explained | Teach it from a better source, and write the source down |
| `missing` | Needed to understand the rest, but not there | Add it, and mark it as added |
| `muddled` | Out of order, or two ideas mixed up | Split it or move it |
| `suspect` | Looks wrong, or two slides disagree | Prove it before you change anything |

Be honest with `clear`. Ask: could someone who missed the lecture learn it from this slide? If not, it's `thin`. In a normal deck more than half are.

For each idea ask what's usually missing: Why does anyone need this? What does each symbol stand for? What's the smallest example? When does it fail? What is it confused with? How is it asked in an exam? The gaps you find are what makes this guide better than the notes.

## Where better explanations come from

1. The course's own book, if the notes name one.
2. Standard textbooks, official documentation, standards (RFCs, language references).
3. Course pages and lecture notes of universities.
4. Papers, for recent topics.
5. Blogs and Q&A sites only to find a lead, never as the source.

Look things up when an idea is `missing` or `suspect`, or `thin` in a way you can't fill with certainty. Two or three searches per topic are enough, not per slide. Take the facts, then write the explanation yourself. Copying sentences from a source isn't allowed and usually isn't clear either.

If you can't search here, use what you know for settled facts, say so in `source`, and leave out what you aren't sure of.

## Prove a mistake before you call it one

Models often “find” mistakes that aren't there. In one test, an expert confirmed fewer than two thirds of the errors an AI reported in a textbook. So `suspect` needs one of these in `proof`:

- the number worked out again by code or by hand, or the code actually run, or
- two good sources that agree with each other and not with the slide.

Then teach the right version, and name the slide's version once, where the student meets it: “The slide says 3.25. Its own sum comes to 2.75.” If the exam may expect the slide's wording, give both and say which one is the slide's.

No proof: keep the slide's version and put the doubt into `notes` as a question for the teacher. A different convention isn't a mistake. Say that courses differ, and which one the page uses.

## Cut it into lessons

- **A big lesson** (8 to 11 steps, 10 to 15 minutes): something you do. A procedure, a calculation, a design decision, or an idea people often get wrong. Whatever past papers ask for most.
- **A small lesson** (4 to 7 steps, 5 to 8 minutes): one definition, one comparison, one cause and effect.
- **Only a card**: a name, a date, a unit, a single fact. Put it in the lesson it belongs to.

One lesson holds one main idea, plus the two or three small ones that belong to it. If its sentence needs an “and”, look for two lessons. Count ideas, not slides: 12 thin slides can hold as much as 40 full ones. Most decks make 3 to 7 lessons, 30 to 70 minutes in total. More than 8 lessons: split the guide into two pages, or ask the user which part comes first.

Order them by what needs what, not by slide number. `needs` draws the map, so every lesson except the first should need one.

## One sheet per lesson

Fill `lessons` in `plan.json` before writing any lesson. It's short, and it's where the thinking happens.

```json
{"id": "rr", "size": "big",
 "knows":   "A queue, and that a long job in front blocks everyone",
 "problem": "You type a letter while a one-minute export has the CPU",
 "idea":    "Run the front process for at most one quantum, then send it to the back of the queue.",
 "mistake": "Working out the wait as start minus arrival, although the process runs in several pieces",
 "exam":    "time quantum, preemption, ready queue, context switch, response time",
 "picture": "The chart and the queue side by side",
 "does":    "Predicts who runs next, finds the waits, then changes the quantum"}
```

`problem` is a concrete situation, not “students need to understand X”. `mistake` is what a real student writes down, with the reason it's wrong. If you can't name one, look at what the wrong formula, the wrong order or the neighbouring idea would give.

## The page “What I changed”

Every lesson's `notes` lists what you did to the slides: `Fixed`, `Added`, `Explained`, `Moved`, `Kept`, `Left out`, `Mine, not your teacher's`. With the slide number, and one or two plain sentences. This page is how the student can trust the rest, so it has to be complete and true. Your own examples are yours: say so.
