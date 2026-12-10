# Fills the 24 example-less lessons: EN into specs/course/<c>.t27 TEXT literal,
# RU into i18n/<c>.ru.json lessons.<id>.TEXT. Never touches generated files.
import json, io, sys
APPLY = '--apply' in sys.argv
sent = json.load(io.open('build/lesson-standard/fill-sentences.json', encoding='utf-8'))['entries']
plan = json.load(io.open('build/lesson-standard/fill-plan.json', encoding='utf-8'))
byk = {(r['course'], r['id']): r for r in plan}
assert len(byk) == 24 and len(sent) == 24
ok = miss = 0
log = []
for s in sent:
    c, i, e, ru = s['course'], s['id'], s['en'], s['ru']
    r = byk[(c, i)]
    # --- EN: append inside the TEXT string literal of the course spec ---
    p = 'specs/course/%s.t27' % c
    t = io.open(p, encoding='utf-8').read()
    needle = r['en_text'] + '"'
    n = t.count(needle)
    if n != 1:
        log.append('EN MISMATCH %s/%s: needle count %d in %s' % (c, i, n, p)); miss += 1; continue
    if APPLY:
        t = t.replace(needle, r['en_text'] + ' ' + e + '"', 1)
        io.open(p, 'w', encoding='utf-8').write(t)
    ok += 1
    # --- RU: append in the i18n bundle ---
    bp = 'i18n/%s.ru.json' % c
    b = json.load(io.open(bp, encoding='utf-8'))
    cur = b['lessons'][i]['TEXT']
    if cur != r['ru_text']:
        log.append('RU MISMATCH %s/%s: bundle TEXT != plan ru_text' % (c, i)); miss += 1; continue
    if APPLY:
        b['lessons'][i]['TEXT'] = cur + ' ' + ru
        io.open(bp, 'w', encoding='utf-8').write(json.dumps(b, ensure_ascii=False, indent=2) + '\n')
print('checked:', ok, 'mismatches:', miss)
for l in log: print(l)
print('MODE:', 'APPLY' if APPLY else 'DRY-RUN')
