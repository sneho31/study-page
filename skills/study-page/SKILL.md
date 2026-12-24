---
name: "study-page"
description: Turns lecture notes, slides, PDFs, chapters, photos of notes or past papers into an interactive study guide (an artifact) that re-teaches the material properly instead of summarising it. Short lessons with a guess first, pictures the student works with, solved exam questions, mixed practice, reviews planned from the exam date and a cram sheet. It finds and repairs gaps and mistakes in the notes. Use it whenever the user sends course material and wants to learn from it, understand it, revise or prepare for an exam, even if they only say "make a study page", "make an artifact from these slides", "help me study this" or "explain this chapter". Not for a quick summary in chat or for a question about one slide.
---

# Study page

Lecture notes in, a study guide out. The notes say **what** has to be learned. How it's explained is your job, because the notes are often thin, out of order or wrong in places.

What makes a guide good, in this order:

1. **It's true.** Every fact comes from the notes or a source, every number was worked out twice.
2. **It teaches.** Someone who missed the lecture can do the exam questions afterwards.
3. **The student does something on almost every step:** predicts, orders, works out, finds the mistake, writes.
4. **It's calm and clear to look at.** The kit takes care of that.

The kit in `kit/` owns the look, the quizzes, the saved progress, the reviews and all the pages around the lessons. You write only content, as data. Never write CSS or quiz code, and never edit `kit/`. The scripts check what you wrote and tell you what to fix. So your effort goes into two things: understanding the material, and explaining it well.

Below, `S` is this skill's folder and `WORK` is a new folder for this guide, outside the skill, named after the subject (`./scheduling-guide`).

The scripts need Python 3, Node.js and these packages. If one is missing, install it: `python -m pip install pypdf python-pptx pillow playwright`. The browser check uses Chrome or Edge, or run `python -m playwright install chromium`. `pdftoppm` (Poppler) and LibreOffice are optional: they make pictures of the pages, and Word files need LibreOffice or pandoc.

## 1. Read the notes

```
python S/scripts/read_notes.py WORK notes.pdf slides.pptx …
python S/scripts/read_notes.py WORK --exam past-paper.pdf …      # only if there are any
```

Read all of `WORK/slides.md`. Then open every page picture the script lists, because diagrams, charts and code screenshots hold what the text leaves out. Write what you see into `slides.md` under its slide.

If the user named a chapter or a range, use only that, but all of it. More than about 70 slides: do the first half as one guide and say so, or split by chapter.

Start without asking. Ask only if you can't tell which part they want, or if nothing readable came out of a file.

## 2. Plan

Read `guides/notes.md`. Then write `WORK/plan.json`:

- `ideas`: every idea in the notes with its slides and a label (`clear`, `thin`, `missing`, `muddled`, `suspect`)
- `skipped`: the slides with nothing to learn, and why
- `lessons`: one sheet per lesson, in the order that makes sense for learning

Look up what's missing or suspect now, before you write. This is the step where weak notes turn into a good guide. Don't rush it.

## 3. Learn the format

Read these once, completely, before you write anything. It's the fastest way: the samples and examples all work, so you can copy their shape instead of trying things out.

- `guides/teaching.md`: the ten moves and how to write
- `guides/questions.md`: wrong options, reasons, cards, exam questions
- `guides/kit.md`: every exercise and picture, with something to copy
- `sample/scheduling/lessons/04-rr.js` for a big lesson, and `01-times.js` (a calculation) or `05-priority.js` (theory) for a small one

For a lesson on A*, also read `sample/astar/lessons/01-astar.js`. You shouldn't need to open anything in `kit/` or `scripts/`.

These samples are the bar. Yours should read as well as they do.

## 4. Write one lesson at a time

Finish and check one before you start the next. What the check finds in the first lesson, you won't repeat in the others. For each lesson:

1. Write `WORK/lessons/NN-id.js` from its sheet. Take the solved example from the notes if it has one.
2. Add its numbers to `WORK/proof.py`: a dictionary `ANSWERS` that works out every asked number in another way, from the question's own data. See `sample/scheduling/proof.py`. The check lists the names it needs.
3. Fill in `at` for its ideas in `plan.json`.
4. Run the check, fix what it says, run it again until nothing is left to fix:

```
python S/scripts/check.py WORK --fast       # content, plan and numbers, a few seconds (guide.js can be a stub at first)
python S/scripts/check.py WORK rr           # presses every answer of this lesson, right and wrong, at four screen sizes
```

5. Look at the pictures in `WORK/shots/` yourself: `phone-*.png` and `phone-after-*.png`. Is the picture clear? Is the question on the first screen? Then go on to the next lesson.

“fix” means fix. “look” means decide: change it, or know why it's fine. When the same step fails three times, make it simpler instead of forcing it.

If a run has more than two or three states, let a function produce the frames and the answers (`guides/kit.md`, “Let code work it out”). Typing out a long run by hand is where mistakes come from.

## 5. Write the pages around the lessons

`WORK/guide.js`: `id` (never changes later), `title`, `page` (the browser title), `source` (“slides”, “notes” or “chapter”), `about` in one sentence, `exam` with three to eight questions in the course's own style, and `notes` with a `lead`, a `list` for things that belong to no single lesson, and `sources` as links. `sample/scheduling/guide.js` shows all of it.

## 6. Check the whole guide

```
python S/scripts/check.py WORK
```

It has to end with READY. Look at all pictures in `WORK/shots/`: phone, after answering, laptop.

## 7. Cold read

```
python S/scripts/check.py WORK --read
```

Read it from the top as a student who missed the lecture. For every question and every card ask: could I answer this from what came before on this page? Does each reason fit the mistake it answers? Is any sentence there only to fill space? Is anything claimed that neither the notes nor a source says? Fix it, and run the full check again.

Scripts can't judge this, and it's where most of the remaining problems are. Don't skip it because the check says READY.

## 8. Publish and hand over

Read `guides/publishing.md`, publish `WORK/page.html`, and tell the user in a few lines what's in it, what was wrong or missing in their notes, and what they should ask their teacher.

## Working well

- **The student's exam decides.** If past papers ask for a table by hand, the lesson ends with that table by hand.
- **Use the notes' own examples** where they're good, so the student recognises them. Mark your own as yours in `notes`.
- **Follow the course's conventions** (symbols, tie-breaking, the direction of priorities) even if a book does it differently, and say so where it matters.
- **The language of the page** is the language of the notes, unless the user asks for another. The buttons are in English.
- **Cut off halfway?** Everything is saved in `WORK`. Run the check: it says which lessons are still to write. Go on from there, don't start again.
- **No browser here?** The script says so. Finish with the other checks and tell the user that the page wasn't tested in a browser.
- **A bug in the kit?** Work around it in the lesson and mention it. Don't patch `kit/`.
- Tell the user early if something big turns up: a slide that's wrong, a file that can't be read, half a chapter missing.
