# Modèle de données

Types source de vérité : `packages/engine/src/types.ts`.

## Référentiel (maquettes, immuable et versionné)
- `Curriculum { id, version, promotion, semester, track: PC|PA, ues[], sources[] }`
- `CurriculumUE { id, code, name, ects?: Sourced, weight: Sourced, subjects[] }`
- `CurriculumSubject { id, name, codePatterns[], coefficient: Sourced, subdomain? }`
- `Sourced<T> { value, status: confirmed|extracted|assumption|needs_validation, source? }`

Trois niveaux de coefficients strictement séparés :
1. coefficient d'évaluation dans la matière → **CSV Auriga** (`Assessment.coefficient`) ;
2. coefficient de matière dans l'UE → **maquette** (`CurriculumSubject.coefficient`) ;
3. poids de l'UE dans le semestre → **maquette / règlement** (`CurriculumUE.weight`), jamais déduit des ECTS sans hypothèse explicite.

## Données étudiant (IndexedDB, schéma v1 prévu)
| Store | Clé | Contenu |
|---|---|---|
| `profile` | `"me"` | langue, parcours choisi par semestre (`curriculumId@version`), préférences |
| `assessments` | code Auriga complet | subjectId, label, examType, coefficient, status, grade, provenance, updatedAt |
| `gradeEvents` | auto | journal append-only : {assessmentId, before, after, provenance, importId, at} → historique réel |
| `imports` | uuid | {source, fileName, sha256, at, counts} (jamais le contenu du fichier) |
| `snapshots` | auto | moyennes calculées après chaque import/édition validé (courbes de progression) |
| `goals` | uuid | {scope: subject/UE/semestre, targetId, target, createdAt, achievedAt?} |
| `scenarios` | uuid | {name, grades: Record<id, number>} — jamais mélangés aux vraies notes |
| `subjectLinks` | uuid | correspondances S1↔S2 {from, to, status: confirmed/indicative} |
| `statsConsent` | `"me"` | {enabled:false par défaut, token?, lastSentAt?} |

Export JSON = `{ format: "epigrades-backup", schemaVersion, exportedAt, stores… }`, validé par Zod à la réimportation.
