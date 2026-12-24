#!/usr/bin/env python3
"""Join the kit and a guide's content into one self-contained page. check.py does this too, so you rarely need it alone.
   build.py WORK                       WORK holds guide.js and lessons/*.js; writes WORK/page.html
   build.py --recover page.html WORK   gets the lessons, plan and proof back out of a published page"""
import base64, html, io, json, pathlib, re, shutil, subprocess, sys, tempfile
KIT = pathlib.Path(__file__).resolve().parent.parent / 'kit'
PRELUDE = '''const { lesson, guide, pick, number, cards, write, pairs, html, stack, el } = Study;
const { cells, tree, flow, ring, sequence, plot, code, codes, gantt, bars, table, timeline, image, picture } = Draw;
const { play, sort, order, fill, solve, spot, tune } = Practice;'''
SEARCH = 'const { graph, steps, onPaper, map, peek, sumBars, duo, panel, trace, traceTable, paper, spotTrace, tuneGuess } = Search;'

def content(work):
    shared = [work / 'shared.js'] if (work / 'shared.js').exists() else []
    lessons = sorted((work / 'lessons').glob('*.js'))
    if not lessons: sys.exit(f'No lessons in {work / "lessons"}')
    if not (work / 'guide.js').exists(): (work / 'guide.js').write_text("guide({ id: 'draft', title: 'Draft', notes: { list: [] } }); // DRAFT: written by build.py so you can check lessons before the guide file exists\n", encoding='utf-8')
    return shared + lessons + [work / 'guide.js']

def pictures(work, text):
    """figures used with image('name.png') go into the page itself, made smaller where they can be"""
    got = {}
    for name in sorted(set(re.findall(r"\bimage\(\s*['\"]([^'\"]+)['\"]", text))):
        f = work / 'images' / name
        if not f.exists(): sys.exit(f'image(\'{name}\') is used, but {f} does not exist.')
        data, kind = f.read_bytes(), {'.jpg': 'jpeg', '.jpeg': 'jpeg', '.webp': 'webp', '.gif': 'gif', '.svg': 'svg+xml'}.get(f.suffix.lower(), 'png')
        if kind in ('png', 'jpeg', 'webp') and len(data) > 60_000:
            try:
                from PIL import Image
                i = Image.open(f).convert('RGB'); i.thumbnail((1100, 1600)); b = io.BytesIO(); i.save(b, 'WEBP', quality=84, method=6)
                if b.tell() < len(data): data, kind = b.getvalue(), 'webp'
            except ImportError: pass
        got[name] = f'data:image/{kind};base64,{base64.b64encode(data).decode()}'
    return got

def build(work, out=None):
    work = pathlib.Path(work); files = content(work); node = shutil.which('node')
    for f in files:  # point at the right file and line when a content file has a slip
        if node:
            t = pathlib.Path(tempfile.gettempdir()) / f'_{f.name}'; t.write_text('{' + f.read_text(encoding='utf-8') + '\n}', encoding='utf-8')
            r = subprocess.run([node, '--check', str(t)], capture_output=True, text=True)
            if r.returncode: sys.exit(f'{f.name} does not parse:\n' + '\n'.join(r.stderr.replace(str(t), f.name).splitlines()[:6]))
    text = '\n'.join(f.read_text(encoding='utf-8') for f in files)
    uses_search = bool(re.search(r'\b(graph|peek|duo|trace|paper|onPaper|sumBars|spotTrace|tuneGuess)\(|Search\.', text))
    uses_code = bool(re.search(r'\bcodes?\(|code: ?true|code: ?`|`[^`\n]*<code>|(?<!\\)\\`', text)) or bool(re.search(r"'[^'\n]*`[^`\n]+`", text))
    parts = ['core.js', 'pages.js', 'draw.js', 'practice.js'] + (['search.js'] if uses_search else [])
    js = [(KIT / p).read_text(encoding='utf-8') for p in parts] + [PRELUDE] + ([SEARCH] if uses_search else [])
    pics = pictures(work, text)
    if pics: js.append(f'Object.assign(Draw.files, {json.dumps(pics)});')
    # each lesson gets its own block, so names can repeat; shared.js is open to all of them
    js += [f'/* ---- {f.name} ---- */\n' + (t if f.name == 'shared.js' else f'{{\n{t}\n}}') for f in files for t in [f.read_text(encoding='utf-8').strip()]] + ['Study.start();']
    code = '\n'.join(js)
    if '</script' in code.lower(): sys.exit('A content file contains "</script". Split that string.')
    g = (work / 'guide.js').read_text(encoding='utf-8')
    def field(k, d=''):
        m = re.search(rf"\b{k}:\s*(['\"`])(.*?)(?<!\\)\1", g, re.S); return m.group(2).replace("\\'", "'") if m else d
    title = re.sub(r'<[^>]+>', '', field('page') or field('title', 'Study guide')); about = field('search') or f'An interactive study guide on {title}, with short lessons, practice questions, an exam page and a cram sheet.'
    fonts = 'https://fonts.googleapis.com/css2?family=Instrument+Sans:wght@400..700&family=Literata:opsz,wght@7..72,400..700' + ('&family=JetBrains+Mono:wght@400..700' if uses_code else '') + '&display=swap'
    # the plan and the proof travel with the page, so it can be changed later from another chat
    made = {n: (work / n).read_text(encoding='utf-8') for n in ('plan.json', 'proof.py') if (work / n).exists()}
    page = f'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>{html.escape(title)}</title>
<meta name="claude:search" content="{html.escape(about, quote=True)}">
<meta name="viewport" content="width=device-width,initial-scale=1">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="{html.escape(fonts)}" media="print" onload="this.media='all'"><noscript><link rel="stylesheet" href="{html.escape(fonts)}"></noscript>
<style>
{(KIT / 'kit.css').read_text(encoding='utf-8').strip()}
</style>
</head>
<body>
<noscript>This guide needs JavaScript to run.</noscript>
<script type="application/json" id="made-from">{json.dumps(made, ensure_ascii=False).replace('</', '<\\/')}</script>
<script>
{code}
</script>
</body>
</html>
'''
    out = pathlib.Path(out or work / 'page.html'); out.write_text(page, encoding='utf-8'); return out

def recover(page, work):
    t = pathlib.Path(page).read_text(encoding='utf-8'); work = pathlib.Path(work); (work / 'lessons').mkdir(parents=True, exist_ok=True); done = []
    for m in re.finditer(r'(?s)/\* ---- ([\w.-]+\.js) ---- \*/\n(.*?)\n(?=/\* ---- [\w.-]+\.js ---- \*/|Study\.start\(\);)', t):
        name, body = m.groups(); body = body if name == 'shared.js' else re.sub(r'(?s)^\{\n(.*)\n\}\s*$', r'\1', body)
        f = work / name if name in ('shared.js', 'guide.js') else work / 'lessons' / name; f.write_text(body + '\n', encoding='utf-8'); done.append(name)
    m = re.search(r'(?s)<script type="application/json" id="made-from">(.*?)</script>', t)
    for n, body in (json.loads(m.group(1)) if m else {}).items(): (work / n).write_text(body, encoding='utf-8'); done.append(n)
    pics = re.search(r'Object\.assign\(Draw\.files, (\{.*?\})\);\n', t)
    for n, d in (json.loads(pics.group(1)) if pics else {}).items(): (work / 'images').mkdir(exist_ok=True); (work / 'images' / n).write_bytes(base64.b64decode(d.split(',', 1)[1])); done.append('images/' + n)
    if not done: sys.exit('This page was not made with this skill, so there is nothing to get back.')
    print('Recovered: ' + ', '.join(done))

if __name__ == '__main__':
    if sys.argv[1:2] == ['--recover'] and len(sys.argv) == 4: recover(*sys.argv[2:4]); sys.exit()
    if len(sys.argv) < 2: sys.exit(__doc__)
    o = build(*sys.argv[1:3]); print(o, f'{o.stat().st_size // 1024} KB')
