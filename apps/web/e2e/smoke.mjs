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
  await page.locator('input[type="file"]').setInputFiles(csvPath);
  await page.getByText("22 évaluations").waitFor({ timeout: 3000 }).catch(() => fail(`${name}: detection`));
  await page.getByRole("button", { name: "PC", exact: true }).click();
  await page.getByText("nouvelles évaluations").waitFor({ timeout: 3000 }).catch(() => fail(`${name}: summary`));
  const otherTrack = await page.getByText("Autre parcours", { exact: true }).count();
  if (otherTrack !== 2) fail(`${name}: expected 2 other-track rows, got ${otherTrack}`);
  if (await page.getByText("À vérifier", { exact: true }).count()) fail(`${name}: unexpected unknown rows`);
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
  if (!(await page.getByText("Non calculable").isVisible())) fail(`${name}: semester average should be unavailable`);
  await page.getByLabel("Afficher une estimation pondérée par les ECTS").check();
  // (11×2 + (119,1/11)×12 + (37/3)×3 + (61/6)×11) / 28 = 10,741… → "10,74"
  await page.getByText("10,74").waitFor({ timeout: 2000 }).catch(() => fail(`${name}: ECTS estimate`));
  await page.screenshot({ path: `${OUT}/${name}-dashboard-ue.png`, fullPage: true });

  // Re-import of the same file: nothing new, no duplicate.
  await page.goto(`${BASE}/import/`);
  await page.locator('input[type="file"]').setInputFiles(csvPath);
  await page.getByText("inchangées").waitFor({ timeout: 3000 }).catch(() => fail(`${name}: reimport summary`));
  if (await page.getByText("nouvelles évaluations").count()) fail(`${name}: reimport created new rows`);
  await page.getByRole("button", { name: "Valider l'import" }).click();
  await page.getByText("Import terminé : 0 ajoutée(s), 0 mise(s) à jour").waitFor({ timeout: 3000 }).catch(() => fail(`${name}: reimport result`));

  // « Mes notes à viser » (hand values in packages/engine/test/targets.test.ts)
  await page.goto(`${BASE}/targets/`);
  const watch = page.getByTestId("watch-list");
  await watch.waitFor({ timeout: 3000 }).catch(() => fail(`${name}: watch list`));
  const firstId = await watch.locator("li").first().getAttribute("data-id");
  if (firstId !== "S01.CN.OBM") fail(`${name}: watch list order, first = ${firstId}`);
  const rowText = async (sel) => (await page.locator(sel).first().innerText().catch(() => "")).replace(/\s+/g, " ");
  // OBM (1000 − 340)/60 = 11 · DP (1000 − 540)/60 = 7,666… → 7,67 · Concevoir 38,6/4,2 = 9,190… → shown rounded UP: 9,2
  if (!(await rowText('[data-subject="S01.CN.OBM"]')).includes("11")) fail(`${name}: OBM required`);
  if (!(await rowText('[data-subject="S01.CN.DP"]')).includes("À conserver")) fail(`${name}: DP status`);
  if (!(await rowText('[data-ue="S01.CN"] header')).includes("9,2")) fail(`${name}: Concevoir required`);
  await page.getByRole("radio", { name: "14", exact: true }).click();
  // DP goal 14: (1400 − 540)/60 = 14,333… → 14,34
  await page.waitForFunction(() => document.querySelector('[data-subject="S01.CN.DP"]')?.textContent?.includes("14,34"), null, { timeout: 3000 }).catch(() => fail(`${name}: goal 14`));
  await page.getByRole("radio", { name: "Autre" }).click();
  await page.getByLabel("Objectif personnalisé (sur 20)").fill("12,5");
  await page.getByLabel("Objectif personnalisé (sur 20)").press("Enter");
  // DP goal 12,5: (1250 − 540)/60 = 11,833… → 11,84
  await page.waitForFunction(() => document.querySelector('[data-subject="S01.CN.DP"]')?.textContent?.includes("11,84"), null, { timeout: 3000 }).catch(() => fail(`${name}: free goal`));
  await page.screenshot({ path: `${OUT}/${name}-targets.png`, fullPage: true });
  await page.getByRole("radio", { name: "10", exact: true }).click();
  await page.waitForFunction(() => document.querySelector('[data-subject="S01.CN.DP"]')?.textContent?.includes("objectif 10"), null, { timeout: 3000 }).catch(() => fail(`${name}: back to 10`));

  // Dashboard goals summary
  await page.goto(`${BASE}/`);
  const summary = await page.getByTestId("goals-summary").innerText().catch(() => "");
  if (!summary.includes("Objectif 10/20") || !summary.includes("11")) fail(`${name}: dashboard goals summary ${JSON.stringify(summary)}`);
  await page.screenshot({ path: `${OUT}/${name}-dashboard-goals.png`, fullPage: true });

  // Simulator: hypothetical grade, real data untouched
  await page.goto(`${BASE}/simulator/`);
  await page.getByRole("button", { name: /Nouveau scénario/ }).click();
  const dpField = page.locator('input[data-key="2627_I_INF_FISE_S01_CN_PC_DP_EXA_2"]');
  await dpField.waitFor({ timeout: 3000 }).catch(() => fail(`${name}: simulator field`));
  await dpField.fill("15");
  // DP (540 + 900)/100 = 14,4 · Concevoir 122,7/11 = 11,154… → 11,15
  await page.waitForFunction(() => document.querySelector('[data-row="S01.CN.DP"]')?.textContent?.includes("14,4"), null, { timeout: 3000 }).catch(() => fail(`${name}: simulated DP`));
  const cn = await rowText('[data-row="S01.CN"]');
  if (!cn.includes("10,83") || !cn.includes("11,15") || !cn.includes("fictif")) fail(`${name}: simulated Concevoir ${cn}`);
  await page.screenshot({ path: `${OUT}/${name}-simulator.png`, fullPage: true });
  await page.goto(`${BASE}/`);
  const realCn = await page.getByRole("region", { name: "Concevoir S1" }).locator("header").innerText().catch(() => "");
  if (!realCn.includes("10,83") || realCn.includes("11,15")) fail(
`${name}: real data changed by the simulator`);

  // dashboard + language switch
  await page.goto(`${BASE}/`);
  await page.getByText("14,17").first().waitFor({ timeout: 3000 }).catch(() => fail(`${name}: dashboard average missing`));
  await page.getByRole("button", { name: "en", exact: true }).first().click();
  await page.getByText("14.17").first().waitFor({ timeout: 3000 }).catch(() => fail(`${name}: EN number format`));
  if ((await page.evaluate(() => document.documentElement.lang)) !== "en") fail(`${name}: html lang not updated`);
  await page.reload();
  await page.getByRole("heading", { name: "Dashboard" }).waitFor({ timeout: 3000 }).catch(() => fail(`${name}: locale not persisted`));
  await page.screenshot({ path: `${OUT}/${name}-dashboard-en.png`, fullPage: true });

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
  await page.getByRole("button", { name: "Erase everything" }).last().click();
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
