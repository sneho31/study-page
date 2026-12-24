# study-page

Lecture notes are often thin, out of order or wrong in places. This skill for Claude Code turns them into an interactive study guide that **teaches the material, and finds and fixes what is missing or wrong in your notes**.

![The start page of a guide on CPU scheduling, with five lessons and what you can do by the end](docs/start.png)

**[Try an example guide](https://sneho31.github.io/study-page/)** on CPU scheduling. It opens in your browser, with nothing to install.

## Install

In a terminal:

```
claude plugin marketplace add sneho31/study-page
claude plugin install study-page@study-page
```

Or copy the folder `skills/study-page` into `~/.claude/skills/`.

## Use

Attach your notes, or give their path, and ask:

> Make a study page from week5-scheduling.pdf. My exam is on 14 March.

"Help me study this" and "explain this chapter" work too.

## What makes it different

**It checks your notes.** Every idea is marked as clear, thin, missing, muddled or suspect. Gaps are filled from named sources, and the guide lists every change with its slide number.

![A list of what was changed in the slides, including a wrong average](docs/fixes.png)

**It works out the answers twice.** When a question asks for a number, a second program calculates it again. If the two disagree, the guide doesn't pass.

**You do something on almost every step.** Guess first, then run the algorithm, fill in the table, or find the mistake. Every wrong answer gets its own explanation.

![Filling in a table of waiting times from a chart](docs/table.png)

![Finding the wrong line in a student's solution](docs/mistake.png)

**It gets you to the exam.** Exam questions with marks, mixed practice, reviews planned from your exam date, and a cram sheet for the last evening.

## The research behind it

| What studies found | What the guide does |
|---|---|
| Testing yourself and spreading out practice were the two most effective of ten common techniques. Summarising was among the least effective. ([Donoghue & Hattie, 2021](https://doi.org/10.3389/feduc.2021.581216)) | It asks something on almost every step and brings questions back on later days, instead of giving you a summary. |
| The best gap before a review depends on how far away the test is: about 20 to 40% of the wait for a test in a week, and 5 to 10% for a test in a year. ([Cepeda et al., 2008](https://doi.org/10.1111/j.1467-9280.2008.02209.x)) | Enter your exam date, and the first review comes after about a quarter of the time left, but never later than 14 days. |
| Guessing before you learn helps, but mostly for the exact thing you were asked. ([St. Hilaire et al., 2023](https://doi.org/10.3758/s13423-023-02353-8)) | A lesson opens with a guess about its main idea, never about a side detail. |
| Feedback that explains (effect size 0.49) beats showing the right answer (0.32) or only saying right or wrong (0.05). ([Van der Kleij et al., 2015](https://doi.org/10.3102/0034654314564881)) | Every wrong option has its own reason, written for the slip behind it. |
| Mixing similar topics helps you tell them apart (0.42 overall, 0.34 for maths). ([Brunmair & Richter, 2019](https://doi.org/10.1037/bul0000209)) | The practice page mixes questions from all lessons. |
| Solved examples help in maths (0.48). ([Barbieri et al., 2023](https://doi.org/10.1007/s10648-023-09745-1)) | You finish a half-solved question before you do one alone. |
| Interesting extras that don't teach make people learn less. ([Sundararajan & Adesope, 2020](https://doi.org/10.1007/s10648-020-09522-4)) | No mascots, icons or decoration. Every picture shows the thing being taught. |

**What this doesn't prove.** These studies tested the techniques, not this skill. Many of them measured facts, not deep understanding. Mixing topics didn't clearly help with plain reading texts. And wrong examples, like the ones in our "find the mistake" step, helped only a little across 42 papers ([Alemdag et al., 2025](https://doi.org/10.3102/00346543251390901)). [Why the guides are built this way](docs/why.md) goes through each choice, and what we aren't sure about.

## Tried on a real course

Ten guides were made from the slides of one university AI course: 38 lessons in all. Of the 165 ideas in those slides, 65 needed work: 36 were thin, 11 missing, 11 suspect and 7 muddled. All 302 number answers were worked out a second time.

That is one course in one subject. If you try it on another, please tell us how it went.

## What it needs

- Python 3 and Node.js
- The Python packages in `requirements.txt`: `python -m pip install -r requirements.txt`
- Chrome or Edge, or `python -m playwright install chromium`, for testing the page in a browser
- Optional: `pdftoppm` (from Poppler) for pictures of PDF pages, and LibreOffice for Word files and pictures of PowerPoint slides

## What's inside

| Path | What it is |
|---|---|
| `skills/study-page/SKILL.md` | The steps the skill follows |
| `skills/study-page/guides/` | How to teach, write questions, use the kit and publish |
| `skills/study-page/kit/` | The look, the exercises, the pictures and the saved progress |
| `skills/study-page/scripts/` | Reads notes, builds the page and checks it |
| `skills/study-page/sample/` | Two worked samples: CPU scheduling and A* search |
| `tools/check_samples.py` | Runs all checks on the samples |
| `docs/` | The pictures on this page |

## Contributing

Bug reports, new exercise types, samples from other subjects and better explanations are all welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE). The fonts in `skills/study-page/scripts/fonts/` have their own license, the [SIL Open Font License](skills/study-page/scripts/fonts/OFL.txt).
