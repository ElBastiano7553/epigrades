"""Generates the referential tables (markdown + JSON) for S1 PC from parsed.json.
Grades are never read here: Auriga presence/availability comes from a hand-written
table (codes, coefficients and 'grade published yes/no' only)."""
import json, sys, re
sys.stdout.reconfigure(encoding='utf-8')
P = json.load(open(sys.argv[1], encoding='utf-8'))
OUT = sys.argv[2]
by = {r['file'][:-4]: r for r in P}

# ECUE of the S1 PC maquette, in maquette order: (maquette id, maquette label, UE, maquette coef, maquette seuil, doc file or None, scope)
ECUES = [
    ("AG.ACF", "Anglais Communication Formel", "AG", 3, 1, "ACF", "commun"),
    ("AG.DDRS", "DDRS : Atelier système Terre", "AG", 1, 1, "DDRS", "commun"),
    ("AG.IAG", "IA générative au sens large", "AG", 1, 1, None, "commun"),
    ("CN.TAA", "Types Algébriques Abstraits", "CN", 2, 1, "TAA", "commun"),
    ("CN.OAC", "Outils d'analyse de circuits : Définitions, Lois et Théorèmes", "CN", 1, 1, "OAC", "commun"),
    ("CN.MECA", "Mécanique du point - Dynamique en référentiel galiléen, cinématique en coordonnées cartésiennes et cylindriques.", "CN", 1, 1, "MECA", "PC"),
    ("CN.OBM", "Outils de base mathématiques", "CN", 3, 1, "OBM", "PC"),
    ("CN.DP", "Dénombrement et probabilités", "CN", 4, 1, "DP", "PC"),
    ("CN.APIS", "Analyse : primitives, intégrales et suites", "CN", 4, 1, "APIS", "PC"),
    ("PI.ADP", "Étude de la grammaire, Conjugaison et écriture spontanée.", "PI", 3, 1, "ADP", "commun"),
    ("PI.MDT", "Méthodologie de Travail", "PI", 3, 1, "MDT", "commun"),
    ("PI.GDG", "Méthodologie - Gestion du groupe", "PI", 3, 1, "CDG", "commun"),
    ("PI.ATEXE", "Méthodologie de la Communication Ecrite", "PI", 3, 1, "ATEXE", "commun"),
    ("PI.ATEXO", "Méthodologie de la Communication Orale", "PI", 3, 1, "ATEXO", "commun"),
    ("PR.CAML", "Caml et récursivité", "PR", 3, 1, "CAML", "commun"),
    ("PR.LM", "Listes et Matrices", "PR", 3, 1, "LIMA", "commun"),
    ("PR.PET", "Python et Environnement de Travail", "PR", 2, 1, "PET", "commun"),
    ("PR.CB", "C - Les bases", "PR", 4, 1, "C", "commun"),
    ("PR.NUM", "Numération", "PR", 1, 1, "NUM", "commun"),
    ("PR.BOOL", "Algèbre de Boole", "PR", 2, 1, "BOOL", "commun"),
    ("CDSF.PIL", "Piloter novice - SAE CDSF", "CDSF", 1, None, "CDSF", "commun"),
    ("CDSF.CON", "Concevoir Néophyte - SAE CDSF", "CDSF", 1, None, "CDSF", "commun"),
]
UE_LABEL = {"AG": "Agir S1 (2 ECTS)", "CN": "Concevoir S1 (12 ECTS)", "PI": "Piloter S1 (3 ECTS)", "PR": "Produire S1 (11 ECTS)", "CDSF": "Cahier des spécifications — SAÉ (2 ECTS)"}

# Auriga export of 2026-12-13 (codes after 2627_I_INF_FISE_S01_): (doc file, index of the doc evaluation 1-based or None, code, type, coef, grade published, confidence, reason)
AURIGA = [
    ("ACF", 1, "AG_ACF_EXO_1", "EXO", 30, True, "Confirmée", "ECUE par le code officiel ; type EXO et 30 % uniques dans la fiche"),
    ("OAC", 3, "CN_OAC_EXA_2", "EXA", 45, True, "Probable", "deux évaluations EXA « Examen » à 45 % strictement identiques dans la fiche ; rang n° 2 retenu par l'indice _2"),
    ("MECA", None, "CN_PC_MECA_EXA_2", "EXA", 40, True, "Inconnue", "coefficient Auriga 40 ≠ 45 % des deux EXA de la fiche : contradiction, aucun rattachement"),
    ("OBM", 1, "CN_PC_OBM_EXA_1", "EXA", 20, True, "Probable", "deux EXA à 20 % (QCM, Contrôle de cours) ; ordre de la fiche = numérotation Auriga (hypothèse)"),
    ("OBM", 2, "CN_PC_OBM_EXA_2", "EXA", 20, True, "Probable", "idem : indiscernable de EXA_1 par le type et la pondération"),
    ("OBM", 3, "CN_PC_OBM_EXA_3", "EXA", 60, True, "Confirmée", "seule EXA à 60 %"),
    ("DP", 3, "CN_PC_DP_DMA", "DMA", 20, True, "Confirmée", "seule DMA"),
    ("DP", 1, "CN_PC_DP_EXA_1", "EXA", 20, True, "Confirmée", "seule EXA à 20 %"),
    ("DP", 2, "CN_PC_DP_EXA_2", "EXA", 60, True, "Confirmée", "seule EXA à 60 %"),
    ("TAA", 1, "CN_TAA_DMA", "DMA", 30, True, "Confirmée", "seule DMA"),
    ("TAA", 2, "CN_TAA_EXF", "EXF", 70, True, "Confirmée", "seule EXF"),
    ("ADP", 1, "PI_ADP_EXA", "EXA", 10, True, "Confirmée", "seule EXA"),
    ("CDG", 1, "PI_GDG_EXF", "EXF", 100, True, "Confirmée", "évaluation unique"),
    ("MDT", 1, "PI_MDT_EXF", "EXF", 100, True, "Confirmée", "évaluation unique"),
    ("CAML", 2, "PR_CAML_EXA", "EXA", 30, True, "Confirmée", "seule EXA"),
    ("CAML", 1, "PR_CAML_EXF", "EXF", 70, True, "Confirmée", "seule EXF"),
    ("NUM", 1, "PR_NUM_EXA_1", "EXA", 10, False, "Probable", "pondération 10 % = DMA « Devoir maison » de la fiche, mais type Auriga EXA ≠ DMA"),
    ("NUM", 2, "PR_NUM_EXA_2", "EXA", 90, True, "Confirmée", "seule EXA (90 %)"),
    ("PET", 3, "PR_PET_EXF_1", "EXF", 60, True, "Confirmée", "seule EXF à 60 % (l'autre EXF est le rattrapage à 0 %)"),
    ("PET", 2, "PR_PET_EXO", "EXO", 20, True, "Confirmée", "seule EXO"),
    ("PET", 1, "PR_PET_FAF", "FAF", 20, True, "Confirmée", "seule FAF"),
]
PA_ROWS = ["CN_PA_ASF_EXA_3 (EXA, 13)", "CN_PA_GEO_EXA_2 (EXA, 20)", "CN_PA_SEM_EXA_1 (EXA, 40)", "CN_PA_SEM_EXA_2 (EXA, 60)"]

def pct(e):
    return float(e['pct'].replace(',', '.')) if e['pct'] else None

def clean(s):
    s = re.sub(r'\s*·\s*—\s*$', '', s or '').strip()
    return s.replace('ʼ', "'")

def code_of(r):
    return [t for t in r['title'] if t.startswith('2627_')][0]

def title_of(r):
    return " ".join(t for t in r['title'] if not t.startswith('2627_'))

ref = {"version": "2026-12-13.1", "promotion": "2627", "semester": "S01", "track": "PC", "status": "extracted — en attente de validation",
       "sources": {"ecue_docs": "D:\\Desktop\\prochaines tâches pour claude\\tâches epigrades\\documentations par ECUE", "maquette": "Epure_Maquette_S01_2026.pdf p. 1"}, "ecues": []}
md = []
mat = []
seen_doc = set()
for (eid, mlabel, ue, mcoef, mseuil, doc, scope) in ECUES:
    e = {"id": f"S01.{eid}", "ue": ue, "maquetteLabel": mlabel, "maquetteCoefficient": mcoef, "maquetteThreshold": mseuil, "scope": scope}
    if doc is None:
        e.update({"document": None, "evaluations": [], "weightTotal": None})
        ref["ecues"].append(e)
        md.append(f"### {eid} — {mlabel}\n\n- UE : {UE_LABEL[ue]} · coefficient maquette {mcoef} · note seuil maquette {mseuil}/20\n- **Aucune fiche ECUE dans le répertoire.** Évaluations, pondérations et code officiel inconnus.\n")
        continue
    r = by[doc]
    rh = r['right']
    coef_doc, seuil_doc = rh[0], rh[2]
    evs = []
    for i, ev in enumerate(r['evals'], 1):
        evs.append({"rank": i, "code": ev['code'], "label": ev['label'] or ("Face à face d'évaluation" if ev['code'] == 'FAF' else ''), "description": clean(ev['detail']), "weightPct": pct(ev)})
    total = sum(x['weightPct'] for x in evs if x['weightPct'] is not None)
    e.update({"document": f"{doc}.pdf", "officialCode": code_of(r), "officialTitle": title_of(r), "docCoefficient": coef_doc, "docThreshold": seuil_doc, "evaluations": evs, "weightTotal": total})
    ref["ecues"].append(e)
    shared = " (fiche commune aux deux ECUE de la SAÉ)" if doc == "CDSF" else ""
    if doc == "CDSF" and doc in seen_doc:
        md.append(f"### {eid} — {mlabel}\n\n- Même fiche que CDSF.PIL ci-dessus (`CDSF.pdf`) : rattachement à cette ECUE **non établi** (voir décision D4).\n")
        continue
    seen_doc.add(doc)
    md.append(f"### {eid} — {e['officialTitle']}{shared}\n")
    md.append(f"- Code officiel : `{e['officialCode']}` · fiche `{doc}.pdf`, p. 1 (en-tête et encadré « Évaluations »)")
    md.append(f"- UE : {UE_LABEL[ue]} · parcours : {scope}")
    md.append(f"- Coefficient : fiche **{coef_doc}** · maquette {mcoef} → {'concordant' if str(mcoef) == coef_doc else 'À VÉRIFIER'}")
    md.append(f"- Note seuil : fiche **{seuil_doc}** · maquette {mseuil if mseuil is not None else 'vide'}")
    if mlabel.rstrip('.') != e['officialTitle'].rstrip('.'):
        md.append(f"- Intitulé maquette différent : « {mlabel} »")
    md.append(f"- Somme des pondérations : **{total:g} %**\n")
    md.append("| # | Code | Intitulé officiel | Description officielle | Pondération |")
    md.append("|---|---|---|---|---|")
    for x in evs:
        md.append(f"| {x['rank']} | {x['code']} | {x['label']} | {x['description']} | {x['weightPct']:g} % |")
    md.append("")

# Matrix
auriga_by_doc = {}
for a in AURIGA:
    auriga_by_doc.setdefault(a[0], []).append(a)
rows = []
for e in ref["ecues"]:
    doc = (e.get("document") or "")[:-4] or None
    if e["id"] == "S01.CDSF.CON":
        continue
    if doc is None:
        rows.append(f"| {e['id'][4:]} | — | (aucune fiche) | — | Non | Inconnue | — | — | À vérifier |")
        continue
    for x in e["evaluations"]:
        hits = [a for a in auriga_by_doc.get(doc, []) if a[1] == x['rank']]
        if hits:
            a = hits[0]
            corr = f"{a[6]} — `{a[2]}` ({a[4]})"
            dispo = "Oui" if a[5] else "Non (vide)"
            pres = "Partielle" if a[6] != "Confirmée" else "Oui"
            action = "Conserver" if a[6] == "Confirmée" else "À vérifier"
        else:
            corr, dispo, pres, action = "— (absente de l'export)", "Non", "Non", "Ajouter"
        if doc == "MECA" and x['code'] == 'EXA':
            corr = "Inconnue — `CN_PC_MECA_EXA_2` (40) candidat, contradiction"
            pres, action, dispo = "Partielle", "À vérifier", "?"
        if doc == "CDSF":
            action = "À vérifier"
        if x['weightPct'] == 0:
            action = "À vérifier" if action == "Ajouter" else action
        lab = e['id'][4:] + (" (CDSF.PIL / CDSF.CON)" if doc == "CDSF" else "")
        rows.append(f"| {lab} | {x['code']} | {x['label']} — {x['description'][:60]}{'…' if len(x['description']) > 60 else ''} | {x['weightPct']:g} % | {pres} | {corr} | {dispo} | `{doc}.pdf` p. 1 | {action} |")

json.dump(ref, open(OUT + "/referentiel-S01-PC.json", "w", encoding="utf-8"), ensure_ascii=False, indent=2)
open(OUT + "/_ref_tables.md", "w", encoding="utf-8").write("\n".join(md))
open(OUT + "/_matrix_rows.md", "w", encoding="utf-8").write("\n".join(rows))
n_ev = sum(len(e["evaluations"]) for e in ref["ecues"] if e["id"] != "S01.CDSF.CON")
print("ECUE:", len(ref["ecues"]), "evaluations (distinct docs):", n_ev, "matrix rows:", len(rows))
for e in ref["ecues"]:
    if e.get("weightTotal") not in (None, 100):
        print("TOTAL != 100:", e["id"], e["weightTotal"])
