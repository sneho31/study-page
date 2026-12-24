# Contributing

Thanks for helping. Small fixes can go straight to a pull request. For anything bigger, open an issue first so we can agree on the direction.

## Set up

```
git clone https://github.com/sneho31/study-page
cd study-page
python -m pip install -r requirements.txt
```

You also need Node.js, and Chrome or Edge. Without either browser, run `python -m playwright install chromium`.

## Check your change

```
python tools/check_samples.py --fast     # content and numbers, a few seconds
python tools/check_samples.py            # everything, in a browser
```

The full check has to pass before a pull request is merged. It also runs on GitHub for every pull request.

To see a sample in your browser, copy it out of the repo first, because the build writes into its folder:

```
cp -r skills/study-page/sample/scheduling work
python skills/study-page/scripts/build.py work
```

Then open `work/page.html`.

## Where things go

- **How the skill works or teaches:** `SKILL.md` and `guides/`. Keep `SKILL.md` short and put details in a guide.
- **A new exercise or picture:** `kit/`, plus an entry with a working example in `guides/kit.md`. If it brings a new kind of data, teach `scripts/lint.js`, `scripts/read.js` and `scripts/drive.js` about it too.
- **A new sample:** `sample/<subject>/`, in the shape of `sample/scheduling/`.

The line "never edit `kit/`" in `SKILL.md` is for the skill while it writes a guide. Contributors can change the kit.

## Course material

Only add notes, slides or past papers that you wrote yourself or are allowed to share. A short outline in your own words is enough for a sample.

## Reporting a bug

Say what you gave it, what you expected and what happened. Add the output of `check.py` if you have it, and a screenshot if something looks wrong. Don't attach course material that isn't yours to share.
