#!/usr/bin/env python3
"""Turn the user's files into WORK/slides.md (text of every slide or page) and WORK/pages/ (pictures of them).

   read_notes.py WORK notes.pdf slides.pptx photo.jpg ...
   read_notes.py WORK --exam past-paper.pdf ...        goes to WORK/exam.md, for the exam's format

PDF, PowerPoint, Word, images, text and web pages. Pages marked LOOK carry something the text can't show."""
import html, pathlib, re, shutil, subprocess, sys, tempfile
IMG = {'.png', '.jpg', '.jpeg', '.webp', '.gif', '.bmp'}
run = lambda *a: subprocess.run([str(x) for x in a], capture_output=True, text=True, encoding='utf-8', errors='replace')

def pptx_text(f):
    from pptx import Presentation
    from pptx.util import Emu
    out = []; pres = Presentation(str(f)); area = pres.slide_width * pres.slide_height
    def walk(shapes, t, pics):
        for s in shapes:
            if s.shape_type == 6: walk(s.shapes, t, pics); continue
            if getattr(s, 'has_table', False) and s.has_table: t.extend(' | '.join(c.text.strip() for c in r.cells) for r in s.table.rows); continue
            if getattr(s, 'has_chart', False) and s.has_chart:
                c = s.chart; t.append('[chart] ' + '; '.join(f'{p.name}: ' + ', '.join(str(v) for v in p.values) for p in c.plots[0].series)); pics.append(1); continue
            if s.has_text_frame and s.text_frame.text.strip(): t.append('\n'.join(('  ' * p.level) + ''.join(r.text for r in p.runs) for p in s.text_frame.paragraphs if ''.join(r.text for r in p.runs).strip()))
            if s.shape_type == 13 and (s.width or 0) * (s.height or 0) > area * .03: pics.append(1)
            elif s.shape_type in (9, 1, 5) and not (s.has_text_frame and s.text_frame.text.strip()): pics.append(.2)
    for n, s in enumerate(pres.slides, 1):
        t, pics = [], []; walk(s.shapes, t, pics)
        note = s.notes_slide.notes_text_frame.text.strip() if s.has_notes_slide and s.notes_slide.notes_text_frame else ''
        if note: t.append('[speaker notes] ' + note)
        out.append(('\n'.join(t), sum(pics) >= 1))
    return out

def pdf_text(f):
    out = []
    try:
        import pypdf
        doc = pypdf.PdfReader(str(f)); n = len(doc.pages)
        for i, p in enumerate(doc.pages):
            if shutil.which('pdftotext'): t = run('pdftotext', '-layout', '-f', i + 1, '-l', i + 1, f, '-').stdout
            else: t = p.extract_text() or ''
            try:  # a page can list pictures that belong to other pages, so only count the ones it draws
                drawn = {d.decode('latin1') for d in re.findall(rb'/([^\s/<>\[\]()]+)\s+Do', p.get_contents().get_data())}
                pic = any((getattr(p.images[k].image, 'width', 0) or 0) > 200 for k in p.images.keys() if (k if isinstance(k, str) else k[0]).lstrip('/') in drawn)
            except Exception: pic = True
            out.append((re.sub(r'\n{3,}', '\n\n', re.sub(r'[ \t]{4,}', '   ', t)).strip(), pic))
    except ImportError:
        t = run('pdftotext', '-layout', f, '-').stdout; out = [(p.strip(), True) for p in t.split('\f')[:-1]]
    return out

def sections(text):
    """Text without pages: one part per heading, and long parts cut at an empty line, so that none of it gets lost in the plan."""
    out = []
    for part in re.split(r'(?m)^(?=#{1,3} )', text):
        cur, words = [], 0
        for para in re.split(r'\n\s*\n', part.strip()):
            k = len(para.split())
            if cur and words + k > 260: out.append('\n\n'.join(cur)); cur, words = [], 0
            cur.append(para); words += k
        if any(c.strip() for c in cur): out.append('\n\n'.join(cur))
    return [(o, None) for o in out]  # None: plain text, there's no picture of it

def pictures(pdf, folder, tag):
    if not shutil.which('pdftoppm'): return []
    folder.mkdir(parents=True, exist_ok=True); run('pdftoppm', '-png', '-scale-to-x', 1100, '-scale-to-y', -1, pdf, folder / f'{tag}p'); return sorted(folder.glob(f'{tag}p-*.png'))

def sheets(files, folder, tag):
    try: from PIL import Image, ImageDraw, ImageFont
    except ImportError: return []
    made = []; per = 9; w = 560
    for k in range(0, len(files), per):
        ims = [Image.open(f).convert('RGB') for f in files[k:k + per]]; ims = [i.resize((w, round(i.height * w / i.width))) for i in ims]; h = max(i.height for i in ims); rows = -(-len(ims) // 3); s = Image.new('RGB', (3 * (w + 8), rows * (h + 8)), '#888'); d = ImageDraw.Draw(s)
        for j, i in enumerate(ims):
            x, y = j % 3 * (w + 8), j // 3 * (h + 8); s.paste(i, (x, y)); d.rectangle((x, y, x + 46, y + 24), fill='#222'); d.text((x + 7, y + 5), str(k + j + 1), fill='white')
        f = folder / f'{tag}sheet-{k // per + 1}.png'; s.save(f); made.append(f)
    return made

def read(f, pages, tag):
    ext = f.suffix.lower(); shots = []; tmp = pathlib.Path(tempfile.mkdtemp())
    office = shutil.which('soffice') or shutil.which('libreoffice')
    def to_pdf(): run(office, '--headless', '--convert-to', 'pdf', '--outdir', tmp, f); p = tmp / (f.stem + '.pdf'); return p if p.exists() else None
    if ext == '.pdf': got = pdf_text(f); shots = pictures(f, pages, tag)
    elif ext in ('.pptx', '.potx'): got = pptx_text(f); p = to_pdf() if office else None; shots = pictures(p, pages, tag) if p else []
    elif ext in ('.ppt', '.odp'):
        if not office: sys.exit(f'{f.name}: old PowerPoint files need LibreOffice. Ask the user for a .pptx or a PDF.')
        run(office, '--headless', '--convert-to', 'pptx', '--outdir', tmp, f); got = pptx_text(tmp / (f.stem + '.pptx')); p = to_pdf(); shots = pictures(p, pages, tag) if p else []
    elif ext in ('.docx', '.doc', '.odt', '.rtf'):
        p = to_pdf() if office else None
        if p: shots = pictures(p, pages, tag); got = pdf_text(p)  # by page, so the numbers match the pictures
        else:
            t = run('pandoc', '-t', 'markdown', '--wrap=none', f).stdout if shutil.which('pandoc') and ext != '.doc' else ''
            if not t: sys.exit(f'{f.name}: this file can’t be read here. Ask the user for a PDF.')
            got = [(x, '![' in x) for x, _ in sections(t)]
    elif ext in IMG:
        from PIL import Image, ImageOps
        pages.mkdir(parents=True, exist_ok=True); i = ImageOps.exif_transpose(Image.open(f)).convert('RGB'); i.thumbnail((1600, 2200)); o = pages / f'{tag}p-01.png'; i.save(o); got, shots = [('(an image: read it from the picture)', True)], [o]
    elif ext in ('.html', '.htm'): t = html.unescape(re.sub(r'(?s)<(script|style).*?</\1>|<[^>]+>', ' ', re.sub(r'(?i)<h([1-3])[^>]*>', lambda m: '\n' + '#' * int(m[1]) + ' ', f.read_text(encoding='utf-8', errors='replace')))); got = sections(re.sub(r'[ \t]+', ' ', t))
    else: got = sections(f.read_text(encoding='utf-8', errors='replace'))
    return got, shots

def main():
    args = sys.argv[1:]; exam = '--exam' in args; args = [a for a in args if a != '--exam']
    if len(args) < 2: sys.exit(__doc__)
    work = pathlib.Path(args[0]); files = [pathlib.Path(a) for a in args[1:]]; work.mkdir(parents=True, exist_ok=True); pages = work / ('exam-pages' if exam else 'pages'); out, total, looks, made, legend, plain = [], 0, [], [], [], 0
    for n, f in enumerate(files):
        if not f.exists(): sys.exit(f'Not found: {f}')
        tag = '' if len(files) == 1 else chr(97 + n); got, shots = read(f, pages, tag); total += len(got); plain += all(pic is None for _, pic in got)
        if tag: legend.append(f'{tag} = {f.name}')
        made += sheets(shots, pages, tag) if len(shots) > 1 else shots
        for i, (t, pic) in enumerate(got, 1):
            few = pic is not None and len(re.findall(r'\w{2,}', t)) < 12; mark = ' LOOK' if pic or few else ''; (looks.append(f'{tag}{i}') if mark else None)
            out.append(f'## {tag}{i}{mark}\n{t or "(no text)"}\n')
    target = work / ('exam.md' if exam else 'slides.md'); target.write_text(f'# {", ".join(f.name for f in files)}: {total} pages\n' + (f'Letters: {"; ".join(legend)}\n' if legend else '') + '\n' + '\n'.join(out), encoding='utf-8')
    print(f'{target}: {total} pages'); print(f'{len(looks)} carry a picture or almost no text, so look at them: {", ".join(looks[:60])}' if looks else 'Every page has readable text.')
    if made: print('Pictures to look at: ' + ', '.join(str(m) for m in made))
    elif plain < len(files): print('No pictures of the pages could be made (needs pdftoppm, and LibreOffice for Office files). Ask the user for a PDF if figures matter.')

if __name__ == '__main__': main()
