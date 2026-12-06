// Browser smoke test against the static build (served on :4173).
import { createRequire } from "node:module";
const { chromium, devices } = createRequire(import.meta.url)(process.env.PLAYWRIGHT_PATH ?? "playwright");
const BASE = process.env.BASE ?? "http://localhost:4173";
const OUT = process.env.SHOTS ?? ".";
const external = new Set();
const fail = (m) => { console.error("FAIL", m); process.exitCode = 1; };

const browser = await chromium.launch();
for (const [name, ctxOpts] of [["desktop", { viewport: { width: 1280, height: 800 } }], ["mobile", devices["iPhone 13"]]]) {
  const ctx = await browser.newContext({ ...ctxOpts, locale: "fr-FR" });
  const page = await ctx.newPage();
  page.on("request", (r) => { const u = new URL(r.url()); if (u.hostname !== "localhost") external.add(u.hostname); });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));

  await page.goto(`${BASE}/grades/`);
  const add = async (subject, label, grade, coef) => {
    await page.getByLabel("Matière").fill(subject);
    await page.getByLabel("Évaluation").fill(label);
    await page.getByLabel("Note /20").fill(grade);
    await page.getByLabel("Coefficient").fill(coef);
    await page.getByRole("button", { name: "Enregistrer" }).click();
    // Wait for the saved row before typing the next one.
    await page.getByText(label, { exact: true }).waitFor({ timeout: 3000 }).catch(() => fail(`${name}: row ${label} not saved`));
  };
  await add("Maths", "Partiel", "12,5", "1");
  await add("Maths", "Final", "15", "2");
  // (12.5 + 30) / 3 = 14.1666… → "14,17"
  await page.getByText("14,17").first().waitFor({ timeout: 3000 }).catch(() => fail(`${name}: average 14,17 not shown`));

  // invalid grade is refused
  await page.getByLabel("Matière").fill("Maths");
  await page.getByLabel("Évaluation").fill("Bad");
  await page.getByLabel("Note /20").fill("21");
  await page.getByRole("button", { name: "Enregistrer" }).click();
  if (!(await page.getByText("La note doit être comprise entre 0 et 20.").isVisible())) fail(`${name}: no grade error`);
  await page.screenshot({ path: `${OUT}/${name}-grades.png`, fullPage: true });

  // ---- Auriga import (synthetic export, invented grades)
  const csvPath = new URL("./fixtures/auriga-synthetic.csv", import.meta.url).pathname;
  await page.goto(`${BASE}/import/`);
  // Tutorial video: no autoplay, nothing preloaded, captions track, plays for real.
  const video = page.locator("video");
  const v0 = await video.evaluate((v) => ({ autoplay: v.autoplay, preload: v.preload, controls: v.controls, poster: v.poster, tracks: [...v.querySelectorAll("track")].map((t) => t.kind + ":" + t.srclang), state: v.readyState }));
  if (v0.autoplay || v0.preload !== "none" || !v0.controls || !v0.poster.endsWith("/tutorial/auriga-export-poster.jpg") || v0.tracks.join() !== "captions:fr") fail(`${name}: video attributes ${JSON.stringify(v0)}`);
  if (v0.state !== 0) fail(`${name}: video preloaded before play`);
  const played = await video.evaluate(async (v) => {
    v.muted = true;
    await v.play();
    await new Promise((r) => setTimeout(r, 1500));
    const cues = v.textTracks[0]?.cues?.length ?? 0;
    const out = { t: v.currentTime, d: v.duration, w: v.videoWidth, h: v.videoHeight, cues };
    v.pause();
    return out;
  }).catch((e) => ({ error: String(e) }));
  if (!(played.t > 0.5 && played.d > 19 && played.d <= 20.01 && played.w === 1920 && played.h === 1080 && played.cues === 3)) fail(`${name}: video playback ${JSON.stringify(played)}`);
  await page.locator('input[type="file"]').setInputFiles(csvPath);
  await page.getByText("22 évaluations").waitFor({ timeout: 3000 }).catch(() => fail(`${name}: detection`));
  await page.getByRole("button", { name: "PC", exact: true }).click();
  await page.getByText("nouvelles évaluations").waitFor({ timeout: 3000 }).catch(() => fail(`${name}: summary`));
  const otherTrack = await page.getByText("Autre parcours", { exact: true }).count();
  if (otherTrack !== 2) fail(`${name}: expected 2 other-track rows, got ${otherTrack}`);
  if (await page.getByText("À vérifier", { exact: true }).count()) fail(`${name}: unexpected unknown rows`);
  if (!(await page.getByText("Dénombrement et probabilités — Examen 1").count())) fail(`${name}: readable label in import preview`);
  if ((await page.locator('[data-label-kind="probable"]').count()) !== 19) fail(`${name}: expected 19 probable tags in import preview`);
  if ((await page.locator('[data-label-kind="unknown"]').count()) !== 3) fail(`${name}: expected 3 unknown tags in import preview`);
  await page.screenshot({ path: `${OUT}/${name}-import-preview.png`, fullPage: true });
  await page.getByRole("button", { name: "Valider l'import" }).click();
  await page.getByText("Import terminé : 22 ajoutée(s)").waitFor({ timeout: 3000 }).catch(() => fail(`${name}: import result`));

  // UE averages, hand-computed (see packages/engine/test/plan.test.ts):
  // Agir 11 · Concevoir 119,1/11 = 10,83 · Piloter 37/3 = 12,33 · Produire 61/6 = 10,17
  await page.goto(`${BASE}/`);
  for (const [ue, v] of [["Agir S1", "11"], ["Concevoir S1", "10,83"], ["Piloter S1", "12,33"], ["Produire S1", "10,17"]]) {
    const txt = await page.getByRole("region", { name: ue }).locator("header").innerText().catch(() => "");
    if (!txt.includes(v)) fail(`${name}: ${ue} expected ${v}, got ${JSON.stringify(txt)}`);
  }
  // Semester rule (Romain, 2026-11-28): every UE at 10 or more, no average across UEs.
  // Agir 11, Concevoir 10,83, Piloter 12,33, Produire 10,17 ≥ 10; CDSF nothing yet → provisional, 4 of 5.
  const semBox = await page.getByTestId("semester-validation").innerText().catch(() => "");
  if (!semBox.includes("4 UE sur 5 ayant actuellement atteint 10/20") || !semBox.includes("provisoire")) fail(`${name}: semester validation ${JSON.stringify(semBox)}`);
  if (await page.getByText("ECTS", { exact: false }).filter({ hasText: "Estimation" }).count()) fail(`${name}: ECTS estimate still shown`);
  // UE goal (10/20), shown ONCE per UE at the bottom of its card (hand values: packages/engine/test/targets.test.ts)
  const aimOf = async (ue) =>
    (await page.getByRole("region", { name: ue }).locator("footer[data-aim]").innerText().catch(() => "")).replace(/\s+/g, " ");
  // Concevoir (71,4 + 8,2x)/15 = 10 → 9,585… shown rounded UP 9,59, average over the remaining work (APIS count unknown)
  const cn = await aimOf("Concevoir S1");
  if (!cn.includes("Objectif UE : 9,59/20 à viser") || !cn.includes("Moyenne pondérée nécessaire sur les évaluations restantes.")) fail(`${name}: Concevoir goal ${cn}`);
  // Agir (33 + 2x)/5 = 10 → 8,5 · Produire (61 + 9x)/15 = 10 → 9,888… → 9,89 · Piloter → 6,5
  if (!(await aimOf("Agir S1")).includes(": 8,5/20 à viser")) fail(`${name}: Agir goal`);
  if (!(await aimOf("Produire S1")).includes("9,89/20 à viser")) fail(`${name}: Produire goal`);
  if (!(await aimOf("Piloter S1")).includes(": 6,5/20 à viser")) fail(`${name}: Piloter goal`);

  // CDSF: nothing graded yet → 10
  if (!(await aimOf("Cahier des spécifications")).includes(": 10/20 à viser")) fail(`${name}: CDSF goal`);
  // Never repeated under the ECUEs, never more than one per UE
  if (await page.locator("li [data-aim]").count()) fail(`${name}: goal repeated under an ECUE`);
  for (const ue of ["Agir S1", "Concevoir S1", "Piloter S1", "Produire S1", "Cahier des spécifications"])
    if ((await page.getByRole("region", { name: ue }).locator("[data-aim]").count()) !== 1) fail(`${name}: ${ue} goal count`);
  if (await page.getByText("À viser pour", { exact: false }).count()) fail(`${name}: old per-ECUE hint still shown`);
  // Coefficient stays visible, on the ECUE line
  const tal = await page.getByRole("region", { name: "Concevoir S1" }).locator("li", { hasText: "Types Algébriques" }).innerText().catch(() => "");
  if (!/coef\. \d/.test(tal)) fail(`${name}: coefficient missing on ECUE line ${tal}`);
  await page.screenshot({ path: `${OUT}/${name}-dashboard-ue.png`, fullPage: true });

  // Re-import of the same file: nothing new, no duplicate.
  await page.goto(`${BASE}/import/`);
  await page.locator('input[type="file"]').setInputFiles(csvPath);
  await page.getByText("inchangées").waitFor({ timeout: 3000 }).catch(() => fail(`${name}: reimport summary`));
  if (await page.getByText("nouvelles évaluations").count()) fail(`${name}: reimport created new rows`);
  await page.getByRole("button", { name: "Valider l'import" }).click();
  await page.getByText("Import terminé : 0 ajoutée(s), 0 mise(s) à jour").waitFor({ timeout: 3000 }).catch(() => fail(`${name}: reimport result`));

  // ---- Mes notes: readable labels, pending grades, coefficient structure, local rename
  await page.goto(`${BASE}/grades/`);
  const dp = page.getByRole("region", { name: "Dénombrement et probabilités" });
  await dp.waitFor({ timeout: 3000 }).catch(() => fail(`${name}: DP section`));
  const dpText = (await dp.innerText().catch(() => "")).replace(/\s+/g, " ");
  for (const s of ["Examen 1", "Examen 2", "DMA", "Probable", "Non identifié", "En attente de note", "2 notée(s) · 1 en attente", "coefficients identifiés : 100"])
    if (!dpText.includes(s)) fail(`${name}: DP section misses "${s}": ${dpText}`);
  if (dpText.includes("CN_PC_DP_EXA_1")) fail(`${name}: raw code shown outside details`);
  const oac = (await page.getByRole("region", { name: /^Outils d'analyse de circuits/ }).innerText().catch(() => "")).replace(/\s+/g, " ");
  if (!oac.includes("coefficients identifiés : 45, moins de 100") || !oac.includes("Examen 1 absent(s) de l'export (existence non confirmée)")) fail(`${name}: OAC structure ${oac}`);
  // Details keep the Auriga code
  const row2 = dp.locator("li", { hasText: "Examen 2" });
  await row2.getByRole("button", { name: "Détails" }).click();
  const det = (await row2.getByTestId("assessment-details").innerText().catch(() => "")).replace(/\s+/g, " ");
  if (!det.includes("2627_I_INF_FISE_S01_CN_PC_DP_EXA_2") || !det.includes("probable, non confirmé") || !det.includes("Import Auriga")) fail(`${name}: details ${det}`);
  await page.screenshot({ path: `${OUT}/${name}-grades-labels.png`, fullPage: true });
  // Rename (local only): grade, coefficient and provenance unchanged
  await row2.getByRole("button", { name: "Modifier" }).click();
  await page.getByLabel("Évaluation").fill("Partiel final");
  await page.getByRole("button", { name: "Enregistrer" }).click();
  await dp.getByText("Partiel final").waitFor({ timeout: 3000 }).catch(() => fail(`${name}: rename not shown`));
  const renamed = dp.locator("li", { hasText: "Partiel final" });
  if (!(await renamed.innerText()).includes("Personnalisé")) fail(`${name}: custom marker`);
  await page.reload();
  await renamed.getByRole("button", { name: "Détails" }).click();
  const det2 = (await renamed.innerText().catch(() => "")).replace(/\s+/g, " ");
  if (!det2.includes("En attente de note") || !det2.includes("coef. 60") || !det2.includes("Import Auriga") || !det2.includes("CN_PC_DP_EXA_2")) fail(`${name}: rename changed data ${det2}`);
  if (await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)) fail(`${name}: grades horizontal overflow`);
  // Every assessment name stays fully readable (no ellipsis), on phone too.
  const cut = await page.evaluate(() => [...document.querySelectorAll('[data-testid="assessment-label"]')].filter((p) => p.scrollWidth > p.clientWidth + 1 || getComputedStyle(p).textOverflow === "ellipsis").map((p) => p.textContent));
  if (cut.length) fail(`${name}: truncated assessment names ${cut.join(" | ")}`);
  const narrow = await page.evaluate(() => [...document.querySelectorAll('[data-testid="assessment-label"]')].filter((p) => p.getBoundingClientRect().width < 90).length);
  if (narrow) fail(`${name}: ${narrow} assessment names squeezed under 90px`);
  await page.screenshot({ path: `${OUT}/${name}-grades-renamed.png`, fullPage: true });
  // A re-import keeps the custom label
  await page.goto(`${BASE}/import/`);
  await page.locator('input[type="file"]').setInputFiles(csvPath);
  await page.getByRole("button", { name: "Valider l'import" }).click();
  await page.getByText("Import terminé").waitFor({ timeout: 3000 }).catch(() => fail(`${name}: 3rd import`));
  await page.goto(`${BASE}/grades/`);
  await page.getByText("Partiel final").waitFor({ timeout: 3000 }).catch(() => fail(`${name}: custom label lost after re-import`));
  // Restore the automatic label
  await page.locator("li", { hasText: "Partiel final" }).getByRole("button", { name: "Détails" }).click();
  await page.getByRole("button", { name: "Rétablir l'intitulé automatique" }).click();
  await dp.locator("li", { hasText: "Examen 2" }).waitFor({ timeout: 3000 }).catch(() => fail(`${name}: reset label`));

  // dashboard + language switch
  await page.goto(`${BASE}/`);
  await page.getByText("14,17").first().waitFor({ timeout: 3000 }).catch(() => fail(`${name}: dashboard average missing`));
  await page.getByRole("button", { name: "en", exact: true }).first().click();
  await page.getByText("14.17").first().waitFor({ timeout: 3000 }).catch(() => fail(`${name}: EN number format`));
  if ((await page.evaluate(() => document.documentElement.lang)) !== "en") fail(`${name}: html lang not updated`);
  await page.reload();
  await page.getByRole("heading", { name: "Dashboard" }).waitFor({ timeout: 3000 }).catch(() => fail(`${name}: locale not persisted`));
  await page.screenshot({ path: `${OUT}/${name}-dashboard-en.png`, fullPage: true });

  // English labels on "My grades", tag stays "Probable"
  await page.goto(`${BASE}/grades/`);
  const dpEn = (await page.getByRole("region", { name: "Dénombrement et probabilités" }).innerText().catch(() => "")).replace(/\s+/g, " ");
  if (!dpEn.includes("Exam 1") || !dpEn.includes("Probable") || !dpEn.includes("Not identified") || !dpEn.includes("identified coefficients: 100")) fail(`${name}: EN grades ${dpEn}`);
  await page.screenshot({ path: `${OUT}/${name}-grades-en.png`, fullPage: true });
  await page.goto(`${BASE}/`);

  // horizontal overflow check
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  if (overflow) fail(`${name}: horizontal overflow`);

  // export backup
  await page.goto(`${BASE}/settings/`);
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: /Export a backup/ }).click()]);
  const json = JSON.parse(await (await dl.createReadStream()).toArray().then((b) => Buffer.concat(b).toString()));
  if (json.format !== "epigrades-backup" || json.assessments.length !== 24 || json.schemaVersion !== 2) fail(`${name}: backup content`);

  // wipe
  await page.getByRole("button", { name: "Erase everything" }).first().click();
  // Uncommon destructive action: confirmed in a modal dialog, Cancel focused by default.
  const dlg = page.getByRole("dialog", { name: "Erase all your data?" });
  await dlg.waitFor({ timeout: 3000 }).catch(() => fail(`${name}: wipe dialog not shown`));
  await dlg.getByRole("button", { name: "Erase everything" }).click();
  await page.waitForLoadState("load");
  await page.goto(`${BASE}/grades/`);
  await page.getByText("No assessments").waitFor({ timeout: 3000 }).catch(() => fail(`${name}: wipe did not clear data`));

  if (errors.length) fail(`${name}: page errors ${errors.join(" | ")}`);
  await ctx.close();
}
await browser.close();
console.log("external hosts contacted:", [...external].join(", ") || "none");
if (external.size) fail("external network requests");
console.log(process.exitCode ? "SMOKE FAILED" : "SMOKE OK");
