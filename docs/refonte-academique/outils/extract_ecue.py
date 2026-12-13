import sys, os, json, re
import pdfplumber
sys.stdout.reconfigure(encoding='utf-8')

SRC = sys.argv[1]
OUT = sys.argv[2]
res = []
CODE_RE = re.compile(r'^[A-Z]{2,6}\d?$')
for fn in sorted(os.listdir(SRC)):
    if not fn.lower().endswith('.pdf'):
        continue
    with pdfplumber.open(os.path.join(SRC, fn)) as pdf:
        p = pdf.pages[0]
        words = p.extract_words(extra_attrs=["size", "fontname"])
        full = "\n".join((pg.extract_text() or '') for pg in pdf.pages)
        # header lines: words with top<100 and x0<450
        def line_at(cond):
            ls = {}
            for w in words:
                if cond(w):
                    ls.setdefault(round(w['top']), []).append(w)
            return [" ".join(x['text'] for x in sorted(ls[k], key=lambda w: w['x0'])) for k in sorted(ls)]
        title_lines = line_at(lambda w: w['top'] < 100 and w['x0'] < 450)
        right_hdr = line_at(lambda w: w['top'] < 100 and w['x0'] >= 450)
        # info row: top between 110 and 180, x<435
        info = line_at(lambda w: 105 < w['top'] < 185)
        # evaluations: code words at x0 in [436,442]
        stop = min([w['top'] for w in words if w['text'] in ('VOLUME','WORKLOAD') and w['x0']>420] or [9999])
        codes = [w for w in words if 436 <= w['x0'] <= 442 and CODE_RE.match(w['text']) and 150 < w['top'] < stop]
        pct = [w for w in words if w['x0'] >= 535 and re.match(r'^\d+(?:[.,]\d+)?$', w['text']) and w['top'] > 150]
        pct = [w for w in pct if any(abs(w['top'] - q['top']) < 3 and q['text'] == '%' for q in words)]
        evals = []
        for c in codes:
            same = [w for w in words if abs(w['top'] - c['top']) < 3.5 and 450 <= w['x0'] < 535]
            label = " ".join(w['text'] for w in sorted(same, key=lambda w: w['x0']))
            nxt = min([d['top'] for d in codes if d['top'] > c['top'] + 1] + [stop])
            sub = [w for w in words if 7 < w['top'] - c['top'] and w['top'] < nxt - 4 and 430 <= w['x0'] < 570]
            sub = sorted(sub, key=lambda w: (round(w['top']), w['x0']))
            subl = " ".join(w['text'] for w in sub)
            pp = [w for w in pct if abs(w['top'] - c['top']) < 4]
            evals.append({"code": c['text'], "label": label, "detail": subl,
                          "pct": pp[0]['text'] if pp else None, "top": round(c['top'], 1)})
        res.append({"file": fn, "pages": len(pdf.pages), "title": title_lines, "right": right_hdr,
                    "info": info, "evals": evals, "pct_count": len(pct)})
        with open(os.path.join(OUT, fn[:-4] + '.plumber.txt'), 'w', encoding='utf-8') as f:
            f.write(full)
json.dump(res, open(os.path.join(OUT, 'parsed.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
for r in res:
    tot = sum(float(e['pct'].replace(',', '.')) for e in r['evals'] if e['pct'])
    print(f"== {r['file']} ({r['pages']}p) title={r['title']} right={r['right']}")
    print("   info:", r['info'][:4])
    for e in r['evals']:
        print(f"   {e['code']:6} {e['pct'] or '??':>4}%  {e['label']}  [{e['detail']}]")
    print(f"   TOTAL={tot}  (pct words={r['pct_count']}, evals={len(r['evals'])})")
