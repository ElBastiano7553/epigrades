---
name: epigrades-engine
description: Use when touching EpiGrades academic rules, curricula (maquettes), coefficients, EPITA/Auriga codes, grade formulas, CSV import or engine tests.
---

# epigrades-engine

Source of truth for academic logic in EpiGrades. Reusable for future semesters.

## Where things live
- Engine: `packages/engine/src` (pure TS; no React/DOM/storage/network).
- Curricula: `data/curricula/<promo>-<semester>-<track>@<version>.json` (immutable once published; fix = new version).
- Rule registry: `docs/registre-regles.md` (C confirmed / E extracted / H hypothesis / V to validate).

## Non-negotiable rules
1. Never invent a rule. Every curriculum value is `Sourced<T>` with `status` and `source {document, page}`. Unknown = `null` + `needs_validation`.
2. Three separate coefficient levels: assessment-in-subject (CSV), subject-in-UE (maquette), UE-in-semester (maquette/regulation). ECTS are not weights unless policy `ects` is explicitly chosen and shown.
3. Missing grade ≠ 0. Absence ≠ 0 until an official rule says otherwise.
4. No internal rounding. Display rounding only; required grades round up.
5. Keep PC and PA strictly separate.
6. The full Auriga code is the stable id. Do not assume one grammar: `parseCode` extracts year / Sxx / PC|PA when present, matching uses token-prefix `codePatterns`, ties → manual mapping.

## Adding a semester / curriculum
1. Read the original PDF visually (tables, colours, legends), not only the text layer.
2. Write the JSON with page refs; add every uncertainty to the registry.
3. Add codePatterns so 100 % of rows of an (anonymised) export map, or are listed as unmapped.
4. Add hand-computed tests (expected values derived in comments) under `packages/engine/test`.
5. `pnpm test && pnpm typecheck`.

## Test procedure
- Each formula has at least one test whose expected value is computed by hand in a comment.
- Edge cases: zero/unknown coefficient, no grade, pending grade, target reached / impossible / exactly 20 / exactly 0, no remaining coefficient, out-of-range grade, absence, cancelled.
- Fixtures are synthetic. Never commit real student data.
