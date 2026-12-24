#!/usr/bin/env python3
"""Build the page and check everything a script can check.

   check.py WORK                 all checks, about 1 to 4 minutes
   check.py WORK --fast          content, notes and numbers only, a few seconds
   check.py WORK rr sjf          press and look at these lessons only
   check.py WORK --read          print the guide as a student meets it, for the cold read (add lesson ids for a part)

READY means it can be published. Anything marked "fix" has to be fixed. Anything marked "look" is for you to judge."""
import ast, asyncio, json, pathlib, re, shutil, subprocess, sys, time
sys.dont_write_bytecode = True
HERE = pathlib.Path(__file__).resolve().parent; sys.path.insert(0, str(HERE))
import build as builder
LABELS = {'clear', 'thin', 'missing', 'muddled', 'suspect'}
FONTS = {'lit': 'literata.woff2', 'ins': 'instrument-sans.woff2', 'jet': 'jetbrains-mono.woff2'}
FONT_CSS = ''.join(f"@font-face{{font-family:'{n}';font-weight:{w};src:url(https://fonts.gstatic.com/{k}.woff2)}}" for n, w, k in (('Literata', '200 900', 'lit'), ('Instrument Sans', '400 700', 'ins'), ('JetBrains Mono', '100 800', 'jet')))
fix, look = [], []

def show(title, lines, limit=40):
    print(f'\n{title}')
    for l in lines[:limit]: print('  ' + l)
    if len(lines) > limit: print(f'  … and {len(lines) - limit} more')

# ---------- content ----------
def lint(page):
    node = shutil.which('node')
    if not node: sys.exit('Node.js is needed for the content checks. Install it, or run this where it is installed.')
    r = subprocess.run([node, str(HERE / 'lint.js'), str(page)], capture_output=True, text=True, encoding='utf-8')
    if not r.stdout.strip(): sys.exit('The content checker stopped:\n' + r.stderr[-1500:])
    return json.loads(r.stdout)

# ---------- every slide and every idea is accounted for, every lesson has its sheet ----------
SHEET = {'knows': 'what the student already knows that it builds on', 'problem': 'the situation that needs the idea', 'idea': 'the idea in one plain sentence', 'mistake': 'the slip students make and why it is wrong', 'exam': 'the exam’s own words for it', 'picture': 'the main picture', 'does': 'what the student does with it'}
def plan(work, L):
    out, warn = [], []; f, s = work / 'plan.json', work / 'slides.md'
    if not f.exists(): return ['plan.json is missing: every idea in the notes with its label and place, and one sheet per lesson.'], warn, '', []
    try: d = json.loads(f.read_text(encoding='utf-8'))
    except ValueError as e: return [f'plan.json is not valid JSON: {e}'], warn, '', []
    places = set(L['stats'].get('stepIds', [])) | set(L['stats'].get('cardIds', [])) | {'cram', 'exam'} | {f'{i}' for i in L['stats'].get('ids', [])}
    to_write = [x.get('id') for x in d.get('lessons', []) if x.get('id') not in L['stats'].get('ids', [])]; open_ = []
    covered = {str(k) for k in d.get('skipped', {})}; ideas = d.get('ideas', [])
    if not ideas: out.append('plan.json lists no ideas.')
    for i, x in enumerate(ideas):
        n = x.get('idea') or f'idea {i + 1}'; covered |= {str(k) for k in x.get('slides', [])}
        if x.get('label') not in LABELS: out.append(f'“{n}”: label has to be one of {", ".join(sorted(LABELS))}.')
        at = x.get('at'); at = [at] if isinstance(at, str) else at or []
        if not at: (open_ if to_write else out).append(f'“{n}” is not taught anywhere: fill in "at", like "rr-3" or "rr.waits".')
        for a in at:
            if a not in places and re.split(r'[-.]', a)[0] not in to_write: out.append(f'“{n}”: "{a}" is not a step or a card.')
        if x.get('label') == 'suspect' and not x.get('proof'): out.append(f'“{n}” is marked suspect but has no proof. Prove it first, or ask the teacher.')
        if x.get('label') in ('missing', 'thin') and not x.get('source'): warn.append(f'“{n}” is {x["label"]}: which source does the teaching come from? Fill in "source".')
        if x.get('label') != 'missing' and not x.get('slides'): out.append(f'“{n}” has no slide numbers.')
    size = {i: sum(1 for x in L['stats'].get('stepIds', []) if x.rsplit('-', 1)[0] == i) for i in L['stats'].get('ids', [])}; sheet = {x.get('id'): x for x in d.get('lessons', [])}
    for i, n in size.items():
        x = sheet.get(i)
        if not x: out.append(f'No sheet for the lesson “{i}” in plan.json. Fill in "lessons": id, size, {", ".join(SHEET)}.'); continue
        for k, what in SHEET.items():
            if len(str(x.get(k) or '').split()) < 2: out.append(f'Sheet for “{i}”: "{k}" is empty. Write {what}.')
        if x.get('size') not in ('big', 'small'): out.append(f'Sheet for “{i}”: size has to be big or small.')
        elif (x['size'] == 'big') != (n >= 8): out.append(f'“{i}” is planned as {x["size"]} but has {n} steps. Big lessons have 8 to 11, small ones 4 to 7.')
        if len(str(x.get('idea') or '').split()) > 32: warn.append(f'Sheet for “{i}”: the idea takes {len(x["idea"].split())} words. If one sentence won’t hold it, it may be two lessons.')
    note = f'{len(ideas)} ideas' + (f', {len(open_)} without a place yet' if open_ else '')
    if to_write: note = f'still to write: {", ".join(map(str, to_write))}. ' + note
    if s.exists():
        have = re.findall(r'(?m)^## +([a-z]?\d+)\b', s.read_text(encoding='utf-8')); gone = [h for h in have if h not in covered]
        if not have: warn.append('slides.md has no "## 1" headings, so the slides can’t be counted.')
        if gone: out.append(f'Slides nobody has dealt with: {", ".join(gone)}. Put each in an idea, or in "skipped" with a reason.')
        note += f', {len(have) - len(gone)} of {len(have)} slides accounted for'
        ghost = sorted({k for k in covered if re.fullmatch(r'[a-z]?\d+', k)} - set(have))
        if have and ghost: out.append(f'plan.json names slides that don’t exist: {", ".join(ghost[:8])}')
    else: warn.append('slides.md is missing, so nobody can check that every slide was used.')
    return out, warn, note, to_write

# ---------- every asked number is worked out a second time ----------
def proof(work, L):
    need = L['numbers']; f = work / 'proof.py'
    if not need: return [], [], 'no typed-in numbers to prove'
    if not f.exists(): return [f'proof.py is missing. {len(need)} answers are numbers, and each has to be worked out again there.'] + [f"'{n['id']}': …,   # {n['asks'][:60]}" for n in need[:50]], [], ''
    out, warn, src = [], [], f.read_text(encoding='utf-8')
    r = subprocess.run([sys.executable, '-c', 'import runpy,json,sys; d=runpy.run_path(sys.argv[1]); print("@@"+json.dumps(d["ANSWERS"]))', str(f)], capture_output=True, text=True, encoding='utf-8', cwd=str(work))
    m = re.search(r'@@(\{.*\})', r.stdout, re.S)
    if not m: return ['proof.py stops with an error: ' + (r.stderr.strip().splitlines() or ['no ANSWERS'])[-1]], [], ''
    got = json.loads(m.group(1)); typed = set()
    for n in ast.walk(ast.parse(src)):
        if isinstance(n, ast.Assign) and any(getattr(t, 'id', '') == 'ANSWERS' for t in n.targets) and isinstance(n.value, ast.Dict):
            typed |= {k.value for k, v in zip(n.value.keys, n.value.values) if isinstance(k, ast.Constant) and isinstance(v if not isinstance(v, ast.UnaryOp) else v.operand, ast.Constant)}
    ok = 0
    for n in need:
        if n['id'] not in got: out.append(f"No second answer for '{n['id']}' ({n['asks'][:50]})."); continue
        v = got[n['id']]
        if not isinstance(v, (int, float)) or abs(v - n['num']) > n['near'] * 1.001 + 1e-9: out.append(f"'{n['id']}': the lesson says {n['num']}, proof.py says {v}. One of them is wrong."); continue
        if n['id'] in typed: out.append(f"'{n['id']}' is typed in, not worked out. Calculate it from the question's own numbers."); continue
        ok += 1
    extra = set(got) - {n['id'] for n in need}
    if extra: warn.append(f'proof.py has answers no question asks for: {", ".join(sorted(extra)[:6])}')
    return out, warn, f'{ok} of {len(need)} answers worked out again'

# ---------- the browser ----------
async def launch(p):
    for how in ({'channel': 'chrome'}, {'executable_path': '/usr/bin/google-chrome'}, {}, {'channel': 'msedge'}):
        if how.get('executable_path') and not pathlib.Path(how['executable_path']).exists(): continue
        try: return await p.chromium.launch(args=['--no-sandbox'], **how)
        except Exception as e: last = e
    raise last

async def open_page(b, page, w, h, touch, scale=1):
    c = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=scale, has_touch=touch, is_mobile=touch, reduced_motion='reduce')
    async def css(r): await r.fulfill(content_type='text/css', body=FONT_CSS, headers={'access-control-allow-origin': '*'})
    async def font(r):
        k = next((k for k in FONTS if f'/{k}.' in r.request.url), None)
        await (r.fulfill(content_type='font/woff2', body=(HERE / 'fonts' / FONTS[k]).read_bytes(), headers={'access-control-allow-origin': '*'}) if k else r.abort())
    await c.route('https://fonts.googleapis.com/**', css); await c.route('https://fonts.gstatic.com/**', font)
    pg = await c.new_page(); pg.errors = []; pg.on('pageerror', lambda e: pg.errors.append(str(e).splitlines()[0])); pg.on('console', lambda m: pg.errors.append(m.text[:200]) if m.type == 'error' and 'Failed to load resource' not in m.text else None)
    await pg.goto(page.resolve().as_uri()); await pg.evaluate('document.fonts.ready'); await pg.evaluate((HERE / 'drive.js').read_text(encoding='utf-8')); await pg.wait_for_timeout(150); return pg

async def browser(page, L, only, shots):
    from playwright.async_api import async_playwright
    st = L['stats']; steps = [s for s in st['stepIds'] if not only or s.rsplit('-', 1)[0] in only]; cards = [c for c in st['cardIds'] if not only or c.split('.')[0] in only]; bad, warn, n = {}, {}, 0
    def add(where, r, w, pg):
        for m in r['bad'] + [f'The page reports an error: {e}' for e in pg.errors]: bad.setdefault((where, m), set()).add(w)
        for m in r['look']: warn.setdefault((where, m), set()).add(w)
        pg.errors.clear()
    async def job(pg, w, items):
        nonlocal n
        for kind, v, run in items:
            try: r = await asyncio.wait_for(pg.evaluate(f"([k,v,r,w])=>k==='page'?__check.page(v,w):__check[k](v,r,w)", [kind, v, run, w]), 90)
            except Exception as e: r = {'bad': ['Pressing through it stopped: ' + str(e).splitlines()[0][:160]], 'look': []}
            n += 1; add(v, r, w, pg)
    pages = [] if only else [('page', v, 0) for v in (['start'] if len(st['ids']) > 1 else []) + ['practice', 'cram', 'notes', 'all'] + (['check'] if len(st['ids']) > 2 else []) + (['exam'] if st['exam'] else []) + [f'{i}-end' for i in st['ids']]]
    async with async_playwright() as p:
        b = await launch(p); t = time.time()
        phone = [('step', s, r) for s in steps for r in (0, 1, 2)] + [('card', c, r) for c in cards for r in (0, 1, 2)]; half = len(phone) // 2
        async def run(w, h, touch, items):
            if items: pg = await open_page(b, page, w, h, touch); await job(pg, w, items); await pg.context.close()
        await asyncio.gather(run(390, 760, True, phone[:half]), run(390, 760, True, phone[half:] + pages))
        await asyncio.gather(run(360, 700, True, [('step', s, 1) for s in steps] + pages), run(1280, 800, False, [('step', s, 1) for s in steps] + pages), run(720, 900, False, [('step', s, 1) for s in steps[::2]] + [x for x in pages if x[1] == 'start']))
        await pictures(b, page, steps, st, shots); await b.close()
    names = lambda ws: '' if ws == {390} else f' [at {", ".join(str(w) for w in sorted(ws))} px]'
    return [f'{w:<10} {m}{names(s)}' for (w, m), s in bad.items()], [f'{w:<10} {m}{names(s)}' for (w, m), s in warn.items()], n, time.time() - t

async def pictures(b, page, steps, st, shots):
    try: from PIL import Image
    except ImportError: return
    import io; shots.mkdir(exist_ok=True); [f.unlink() for f in shots.glob('*.png')]
    async def grab(w, h, touch, views, after=False):
        pg = await open_page(b, page, w, h, touch); ims = []
        for v in views:
            await pg.evaluate("v=>{Study.S=Study.blank();Study.go(v==='notes'?'cram':'notes');Study.go(v)}", v); await pg.wait_for_timeout(260)
            if after: await pg.evaluate("v=>__check.step(v,1,390)", v); await pg.evaluate('scrollTo(0,document.documentElement.scrollHeight)'); await pg.wait_for_timeout(60)
            
            if v == 'exam': # the answer side is the one with the most on it
                b_ = pg.get_by_role('button', name='Show the answer and marks')
                if await b_.count(): await b_.first.click(); await pg.wait_for_timeout(120)
            ims.append(Image.open(io.BytesIO(await pg.screenshot())).convert('RGB'))
        await pg.context.close(); return ims
    def sheet(ims, cols, per, name, scale=1.0):
        for k in range(0, len(ims), per):
            part = [i.resize((round(i.width * scale), round(i.height * scale)), Image.LANCZOS) for i in ims[k:k + per]]; w, h = part[0].size; rows = -(-len(part) // cols); s = Image.new('RGB', (min(cols, len(part)) * (w + 10) - 10, rows * (h + 10) - 10), '#6f756c')
            for j, i in enumerate(part): s.paste(i, (j % cols * (w + 10), j // cols * (h + 10)))
            s.save(shots / f'{name}-{k // per + 1}.png')
    around = [] if len(steps) < len(st['stepIds']) else ['practice'] + (['exam'] if st['exam'] else []) + ['cram', 'notes', f"{st['ids'][0]}-end"]
    first = (['start'] if len(st['ids']) > 1 else []) + steps + around
    sheet(await grab(390, 760, True, first), 4, 8, 'phone'); sheet(await grab(390, 760, True, steps, True), 4, 8, 'phone-after'); sheet(await grab(1280, 800, False, first[:1] + steps[::3] + around[1:4]), 2, 6, 'laptop', .62)

def main():
    args = sys.argv[1:]; fast = '--fast' in args; read = '--read' in args; args = [a for a in args if not a.startswith('--')]
    if not args: sys.exit(__doc__)
    work = pathlib.Path(args[0]).resolve(); only = set(args[1:]); page = builder.build(work)
    if read: sys.exit(subprocess.run([shutil.which('node') or 'node', str(HERE / 'read.js'), str(page), *sorted(only)]).returncode)
    L = lint(page); st = L['stats']
    unknown = only - set(st.get('ids', []))
    if unknown: sys.exit(f'No lesson called {", ".join(unknown)}. There are: {", ".join(st.get("ids", []))}')
    print(f"{st.get('title', page)}: {st.get('lessons', 0)} lessons, {st.get('steps', 0)} steps, {st.get('cards', 0)} cards, {st.get('exam', 0)} exam questions, about {st.get('minutes', 0)} minutes. {page.stat().st_size // 1024} KB")
    pe, pk, pnote, to_write = plan(work, L)
    if (work / 'slides.md').exists(): # words of the course that are asked but never taught
        notes = (work / 'slides.md').read_text(encoding='utf-8').lower()
        for i, ws in L.get('untaught', {}).items():
            ws = [w for w in ws if re.search(rf'\b{re.escape(w.lower())}', notes)]
            if ws: L['looks'].append([i, f'Asked in the cards but never said in this lesson or an earlier one: {", ".join(ws[:8])}. A course word has to be taught before it is asked.'])
    if to_write or 'DRAFT' in (work / 'guide.js').read_text(encoding='utf-8'): L['errors'] = [x for x in L['errors'] if x[0] not in ('guide.js', 'questions', 'steps')] # the guide is still growing
    skip = lambda w: only and w.split('.')[0].rsplit('-', 1)[0].split(' ')[0] not in only and w not in only
    e = [f'fix   {w:<10} {m}' for w, m in L['errors'] if not skip(w)]; k = [f'look  {w:<10} {m}' for w, m in L['looks'] if not skip(w)]
    fix.extend(e); look.extend(k); show('CONTENT' + ('  nothing to fix' if not e else f'  {len(e)} to fix') + (f', {len(k)} to look at' if k else ''), e + k)
    if not st: print('\nRESULT  NOT READY. Fix the error above first.'); sys.exit(1)
    if not only:
        for title, (e, k, note) in (('NOTES AND PLAN', (pe, pk, pnote)), ('NUMBERS', proof(work, L))):
            fix.extend(e); look.extend(k); show(f'{title}  {note}', [f'fix   {x}' for x in e] + [f'look  {x}' for x in k])
    if not fast:
        try: e, k, n, sec = asyncio.run(browser(page, L, only, work / 'shots'))
        except ImportError: e, k, n, sec = [], [], 0, 0; print('\nBUTTONS AND LOOKS  not checked: run "python -m pip install playwright" and try again. If that is impossible, tell the user the page was not tested in a browser.'); look.append('browser')
        except Exception as x: e, k, n, sec = [], [], 0, 0; print(f'\nBUTTONS AND LOOKS  not checked: no browser started ({str(x).splitlines()[0][:160]}). Tell the user the page was not tested in a browser.'); look.append('browser')
        if n: fix.extend(e); look.extend(k); show(f'BUTTONS AND LOOKS  {n} runs through steps, cards and pages in {sec:.0f} s, {len(e)} problems', [f'fix   {x}' for x in e] + [f'look  {x}' for x in k]); print(f'\nPICTURES  {work / "shots"}: phone-*.png as each step opens, phone-after-*.png when it is finished, laptop-*.png. Look at them yourself.')
    draft = to_write or 'DRAFT' in (work / 'guide.js').read_text(encoding='utf-8'); ready = not fix and not only and not fast and not draft; (work / 'passed.json').write_text(json.dumps({'ready': ready, 'bytes': page.stat().st_size})) if not only else None
    print(f'\nRESULT  {len(fix)} to fix, {len(look)} to look at. ' + ('READY to publish once you have looked at the pictures and done the cold read.' if ready else 'NOT READY.' if fix else f'Fine so far. Next: {"write " + to_write[0] if to_write else "write guide.js"}.' if draft else 'Fine so far. Run it on the whole guide without options before publishing.')); sys.exit(1 if fix else 0)

if __name__ == '__main__': main()
