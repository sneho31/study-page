# Publishing and handing over

Publish `WORK/page.html`, one self-contained file, only when `check.py WORK` ended with READY. It starts private to the user.

## A new guide

Use whatever artifact tool the session has. Two things matter: the file is served as `index.html`, and the page may use `db`, `user` and `sample`. `db` and `user` keep the student's answers with the page, so phone and laptop match. `sample` lets the button “Check it with Claude” work. Without them the page still works and keeps answers in the browser only.

With tools named `mcp__claude-artifacts__…`:

1. `publish_files` with `files: [{ "as": "index.html", "path": "<absolute path>/page.html" }]`, `title` (the subject, like “CPU scheduling study guide”), `icon: "book"`, `capabilities: { "db": {}, "user": {} }`.
2. `declare_capabilities` with the slug, the version from step 1 as `base_version`, and `{ "db": {}, "user": {}, "sample": {} }`.

With a built-in `Artifact` tool: publish the file and declare the same three, the way the tool's description says. If a name is refused, leave that one out and go on.

If the session has no artifact tool, send `page.html` as a file. Say that it opens in any browser, and that answers are then saved in that browser only.

Don't publish the work folder, the slides or the past papers. They may not be the user's to share.

## Changing a guide

Publish to the same artifact, with its slug and current version, so the link and the saved answers stay. Keep `guide.id`, the lesson ids and the card names: answers are stored under them. Adding steps at the end of a lesson is safe. Inserting one moves the progress marks after it by one, which is harmless.

The work folder is gone in a new chat? Read the page back with the artifact tool, save it as a file, then `python scripts/build.py --recover page.html WORK` returns the lessons, the plan and the proof. Ask for the slides again only if you need to re-check them.

When the user reports a problem, fix the cause: wording in the lesson file, a wrong fact in the lesson, the plan and the proof. Then run the checks on the whole guide again before publishing.

## What to say

A few lines, not a report:

- what the guide covers: lessons and minutes, and what comes first
- what was wrong or missing in the notes, with slide numbers, the most important one first
- anything only the user or the teacher can answer: an unreadable slide, a doubt you couldn't prove, a convention that differs between courses
- anything that wasn't checked, and why

Don't list features. Don't praise the guide. If the exam date is known, tell them to set it on the first page, because reviews are planned from it. Offer one next step at most, like sending past papers so the exam page can copy their format.
