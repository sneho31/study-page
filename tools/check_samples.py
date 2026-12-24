#!/usr/bin/env python3
"""Run the skill's own check on every sample guide, all at the same time.

   python tools/check_samples.py --fast     content and numbers only, a few seconds
   python tools/check_samples.py            everything, with a browser
   python tools/check_samples.py astar      only this sample, if memory is tight

Works on copies, so nothing is written into sample/."""
import os, pathlib, shutil, subprocess, sys, tempfile

SKILL = pathlib.Path(__file__).resolve().parent.parent / 'skills' / 'study-page'


def main():
    fast = '--fast' in sys.argv[1:]
    samples = sorted(p for p in (SKILL / 'sample').iterdir() if p.is_dir())
    only = {a for a in sys.argv[1:] if a != '--fast'}
    unknown = only - {p.name for p in samples}
    if unknown:
        sys.exit(f'No such sample: {", ".join(sorted(unknown))}')
    failed = []
    with tempfile.TemporaryDirectory() as top:
        runs = []
        for sample in [p for p in samples if not only or p.name in only]:
            work = pathlib.Path(top) / sample.name
            shutil.copytree(sample, work)
            # build.py uses fixed temp file names, so every run needs a temp folder of its own
            temp = pathlib.Path(top) / f'{sample.name}-temp'
            temp.mkdir()
            env = {**os.environ, 'TMPDIR': str(temp), 'TEMP': str(temp), 'TMP': str(temp), 'PYTHONIOENCODING': 'utf-8'}
            log = open(pathlib.Path(top) / f'{sample.name}.log', 'w+', encoding='utf-8')
            cmd = [sys.executable, str(SKILL / 'scripts' / 'check.py'), str(work)] + (['--fast'] if fast else [])
            runs.append((sample.name, log, subprocess.Popen(cmd, stdout=log, stderr=subprocess.STDOUT, env=env)))
        for name, log, process in runs:
            code = process.wait()
            log.seek(0)
            text = log.read()
            log.close()
            print(f'===== {name} =====\n{text}')
            # without a browser check.py still exits with 0, so a full run also has to say READY
            if code or not (fast or 'READY to publish' in text):
                failed.append(name)
    print('FAILED: ' + ', '.join(failed) if failed else 'All samples passed.')
    sys.exit(1 if failed else 0)


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    main()
