#!/usr/bin/env python3
# build/lesson-standard/text_audit.py -- ORDER: LESSONS_TEXT_FILL_AUDIT
# Classify every lesson page by the owner's table:
#   header only / list without examples / structure without steps / text+example+steps
# Text sources audited:
#   public/ru/learn/*/index.html  (RU lesson pages)
#   public/learn/*/index.html     (EN lesson pages)
#   public/widgets/vb-*/index.html, public/widgets/vc-*/index.html (31 vibecoding lesson widgets)
import html, json, os, re, sys
from html.parser import HTMLParser

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))  # apps/website
SKIP = {'script', 'style', 'nav', 'footer', 'noscript', 'svg'}
EXAMPLE_MARKS_RU = ['пример', 'например', 'например:', 'смотрите', 'файл ', '.t27', 'представь']
EXAMPLE_MARKS_EN = ['example', 'for instance', 'suppose', 'e.g.', '.t27', 'imagine']
STEP_MARKS_RU = ['попробуйте', 'сделайте', 'найдите', 'откройте', 'попробуй', 'вопросы', 'шаг']
STEP_MARKS_EN = ['try', 'open the widget', 'ask', 'step', 'do ', 'click']

class P(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.skip = 0
        self.in_main = False
        self.parts = []
        self.heads = []
        self.in_h = 0
        self.buf = []
        self.hbuf = []
    def handle_starttag(self, tag, attrs):
        if tag in SKIP:
            self.skip += 1
        elif tag == 'main':
            self.in_main = True
        elif tag in ('h1', 'h2', 'h3') and not self.skip:
            self.in_h += 1
        elif tag in ('p', 'li', 'tr', 'h1', 'h2', 'h3', 'div') and not self.skip and not self.in_h:
            self.buf.append('\n')
    def handle_endtag(self, tag):
        if tag in SKIP:
            self.skip = max(0, self.skip - 1)
        elif tag == 'main':
            self.in_main = False
        elif tag in ('h1', 'h2', 'h3') and self.in_h:
            self.in_h -= 1
            self.heads.append(' '.join(''.join(self.hbuf).split()))
            self.hbuf = []
    def handle_data(self, data):
        if self.skip or not self.in_main:
            return
        if self.in_h:
            self.hbuf.append(data)
        else:
            self.buf.append(data)

def page(path):
    p = P()
    p.feed(open(path, encoding='utf-8').read())
    text = '\n'.join(t for t in (' '.join(x.split()) for x in ''.join(p.buf).split('\n')) if t)
    low = text.lower()
    words = len(re.findall(r'[А-Яа-яёA-Za-z]+', text))
    marks = EXAMPLE_MARKS_RU + EXAMPLE_MARKS_EN if '/ru/' in path or '/widgets/vb-' in path else EXAMPLE_MARKS_EN + EXAMPLE_MARKS_RU
    steps = STEP_MARKS_RU + STEP_MARKS_EN
    has_ex = any(m in low for m in marks)
    has_st = any(m in low for m in steps)
    if words < 60:
        verdict = 'NO_TEXT'
    elif words < 120:
        verdict = 'THIN'
    elif not has_ex:
        verdict = 'NO_EXAMPLE'
    elif not has_st:
        verdict = 'NO_STEPS'
    else:
        verdict = 'READY'
    return {'path': os.path.relpath(path, ROOT), 'words': words, 'h2': len(p.heads),
            'example': has_ex, 'steps': has_st, 'verdict': verdict}

def main():
    out = []
    for base in ('public/ru/learn', 'public/learn'):
        d = os.path.join(ROOT, base)
        for lid in sorted(os.listdir(d)):
            f = os.path.join(d, lid, 'index.html')
            if os.path.isfile(f):
                out.append(page(f))
    for d in ('public/widgets',):
        for wid in sorted(os.listdir(os.path.join(ROOT, d))):
            if not (wid.startswith('vb-') or wid.startswith('vc-')):
                continue
            f = os.path.join(ROOT, d, wid, 'index.html')
            if os.path.isfile(f):
                out.append(page(f))
    tally = {}
    for r in out:
        tally[r['verdict']] = tally.get(r['verdict'], 0) + 1
    json.dump(out, open(os.path.join(ROOT, 'build/lesson-standard/text-audit.json'), 'w'), ensure_ascii=False, indent=1)
    print('pages:', len(out), 'tally:', tally)
    bad = [r for r in out if r['verdict'] != 'READY']
    bad.sort(key=lambda r: (r['verdict'], r['words']))
    for r in bad[:60]:
        print(r['verdict'], r['words'], r['path'])
    if len(bad) > 60:
        print('... and', len(bad) - 60, 'more')

if __name__ == '__main__':
    main()
