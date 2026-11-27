"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { useId, useRef, useState } from "react";
import { compareScenarios, ecueScenarioKey, type Curriculum, type Scenario } from "@epigrades/engine";
import { buttonCls, gradeTone, inputCls, Notice, PageHeader } from "@/components/ui";
import { curriculumFor, subjectLabel, toEngine } from "@/features/curriculum";
import { SemesterTabs, useSemesterPick, useTracks } from "@/features/semester";
import { useAssessments } from "@/features/useAssessments";
import { formatGrade, parseUserNumber } from "@/i18n/format";
import { useI18n } from "@/i18n/I18nProvider";
import { getDB } from "@/storage/client";
import { deleteScenario, saveScenario } from "@/storage/repository";
import type { StoredAssessment, StoredScenario } from "@/storage/schema";
import Link from "next/link";

export default function SimulatorPage() {
  const { t } = useI18n();
  const list = useAssessments();
  const tracks = useTracks();
  const scenarios = useLiveQuery(() => getDB().scenarios.toArray().then((x) => x.sort((a, b) => a.createdAt.localeCompare(b.createdAt))), []);
  const { semester, setPicked } = useSemesterPick(list);
  const [selected, setSelected] = useState<string | null>(null);
  const [overrideReal, setOverrideReal] = useState(false);

  if (!list || !tracks || !scenarios) return <PageHeader title={t("sim.title")} />;
  const track = tracks[semester] ?? null;
  const cur = track ? curriculumFor(semester, track)?.curriculum ?? null : null;
  const mine = list.filter((a) => a.semester === semester);
  const current = scenarios.find((s) => s.id === selected) ?? scenarios.at(-1) ?? null;

  const create = async () => {
    const id = await saveScenario(getDB(), { name: t("sim.defaultName", { n: scenarios.length + 1 }), grades: {} });
    setSelected(id);
  };

  return (
    <>
      <PageHeader title={t("sim.title")} />
      <p className="-mt-5 mb-6 max-w-2xl text-sm text-muted">{t("sim.intro")}</p>
      <SemesterTabs semester={semester} onPick={setPicked} />

      {!cur ? (
        <Notice>{t("targets.chooseTrack")} <Link href="/" className="underline">{t("nav.dashboard")}</Link></Notice>
      ) : (
        <div className="space-y-6">
          <section aria-labelledby="sc-h">
            <h2 id="sc-h" className="mb-2 text-sm font-medium">{t("sim.scenarios")}</h2>
            <div className="flex flex-wrap gap-2">
              {scenarios.map((s) => (
                <button key={s.id} type="button" aria-pressed={current?.id === s.id} onClick={() => setSelected(s.id)}
                  className="rounded-md border border-line px-3 py-1.5 text-sm aria-pressed:border-ink aria-pressed:bg-ink aria-pressed:font-medium aria-pressed:text-surface">
                  {s.name || "—"}
                </button>
              ))}
              <button type="button" className={buttonCls.secondary} onClick={() => void create()}>+ {t("sim.new")}</button>
            </div>
            <label className="mt-3 flex items-start gap-2 text-sm">
              <input type="checkbox" checked={overrideReal} onChange={(e) => setOverrideReal(e.target.checked)} className="mt-0.5 size-4 accent-[var(--accent)]" />
              <span>{t("sim.overrideReal")}<span className="block text-xs text-muted">{t("sim.overrideRealHelp")}</span></span>
            </label>
          </section>

          {scenarios.length === 0 ? (
            <p className="rounded-xl border border-dashed border-line bg-surface px-4 py-8 text-center text-sm text-muted">{t("sim.empty")}</p>
          ) : (
            <>
              <Comparison curriculum={cur} assessments={mine} scenarios={scenarios} overrideReal={overrideReal} />
              {current && <Editor key={current.id} scenario={current} curriculum={cur} assessments={mine} overrideReal={overrideReal} onDeleted={() => setSelected(null)} />}
            </>
          )}
        </div>
      )}
    </>
  );
}

function Fictive() {
  const { t } = useI18n();
  return <span className="ml-1 rounded-full border border-accent/30 bg-accent/10 px-1.5 py-px align-middle text-[10px] font-medium text-accent">{t("sim.fictive")}</span>;
}

function Comparison({ curriculum, assessments, scenarios, overrideReal }: { curriculum: Curriculum; assessments: StoredAssessment[]; scenarios: StoredScenario[]; overrideReal: boolean }) {
  const { t, locale } = useI18n();
  const asScenario = (s: StoredScenario): Scenario => ({ id: s.id, name: s.name, grades: s.grades });
  const { rows } = compareScenarios(curriculum, assessments.map(toEngine), scenarios.map(asScenario), { overrideReal });
  const ueNames = new Map(curriculum.ues.map((u) => [u.id, u.name]));
  const same = (a: number | null, b: number | null) => (a === null || b === null ? a === b : Math.abs(a - b) < 1e-12);
  return (
    <section aria-labelledby="cmp-h">
      <h2 id="cmp-h" className="mb-1 text-sm font-medium">{t("sim.compare")}</h2>
      <p className="mb-3 text-xs text-muted">{t("sim.compareHint")}</p>
      <div className="overflow-x-auto rounded-xl border border-line bg-surface">
        <table data-testid="sim-compare" className="w-full min-w-[480px] text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs text-muted">
              <th scope="col" className="px-3 py-2 font-medium"></th>
              <th scope="col" className="px-3 py-2 text-right font-medium">{t("sim.real")}</th>
              {scenarios.map((s) => <th key={s.id} scope="col" className="px-3 py-2 text-right font-medium">{s.name}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={`${r.kind}:${r.id}`} data-row={r.id} className={r.kind === "ue" ? "border-t border-line bg-subtle font-semibold" : ""}>
                <th scope="row" className={`px-3 py-1.5 text-left ${r.kind === "ue" ? "font-semibold" : "pl-6 font-normal text-ink-2"}`}>
                  {r.kind === "ue" ? ueNames.get(r.id) : subjectLabel(r.id)}
                </th>
                <td className={`num px-3 py-1.5 text-right ${gradeTone(r.real)}`}>{formatGrade(r.real, locale)}</td>
                {r.simulated.map((v, i) => (
                  <td key={i} className={`num whitespace-nowrap px-3 py-1.5 text-right ${gradeTone(v)}`}>
                    {formatGrade(v, locale)}{!same(v, r.real) && <Fictive />}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Editor({ scenario, curriculum, assessments, overrideReal, onDeleted }: { scenario: StoredScenario; curriculum: Curriculum; assessments: StoredAssessment[]; overrideReal: boolean; onDeleted: () => void }) {
  const { t, locale } = useI18n();
  const [name, setName] = useState(scenario.name);
  const [text, setText] = useState<Record<string, string>>(() =>
    Object.fromEntries(Object.entries(scenario.grades).map(([k, v]) => [k, formatGrade(v, locale)])),
  );
  const [bad, setBad] = useState<Set<string>>(new Set());
  const nameId = useId();
  const editable = (a: StoredAssessment) =>
    a.status === "awaiting_grade" || a.status === "upcoming" || (overrideReal && a.status === "graded");
  const graded = new Set(assessments.filter((a) => a.status === "graded").map((a) => a.id));
  const ignored = overrideReal ? 0 : Object.keys(scenario.grades).filter((k) => graded.has(k)).length;

  // Latest grades, so that quick successive edits never overwrite each other.
  const latest = useRef<Record<string, number>>(scenario.grades);
  const persist = (grades: Record<string, number>, n = name) => {
    latest.current = grades;
    void saveScenario(getDB(), { id: scenario.id, name: n, grades });
  };

  const change = (key: string, raw: string) => {
    setText((x) => ({ ...x, [key]: raw }));
    const grades = { ...latest.current };
    const nb = new Set(bad);
    if (raw.trim() === "") {
      delete grades[key];
      nb.delete(key);
    } else {
      const v = parseUserNumber(raw);
      if (v === null || v > 20) {
        nb.add(key);
        setBad(nb);
        return;
      }
      nb.delete(key);
      grades[key] = v;
    }
    setBad(nb);
    persist(grades);
  };

  const field = (key: string, label: string, hint: string) => (
    <div key={key} className="flex items-center gap-3 px-4 py-2">
      <div className="min-w-0 flex-1">
        <label htmlFor={`${scenario.id}-${key}`} className="num block truncate text-xs">{label}</label>
        <p className="text-[11px] text-muted">{hint}</p>
      </div>
      <div className="w-20">
        <input id={`${scenario.id}-${key}`} data-key={key} inputMode="decimal" placeholder="—" value={text[key] ?? ""}
          onChange={(e) => change(key, e.target.value)} aria-invalid={bad.has(key)} title={bad.has(key) ? t("sim.invalid") : undefined}
          className={`${inputCls} !py-1 text-right`} />
      </div>
    </div>
  );

  return (
    <section aria-labelledby="ed-h" className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h2 id="ed-h" className="text-sm font-medium">{t("sim.edit", { name: scenario.name })}</h2>
        <div className="flex gap-2">
          <button type="button" className={buttonCls.ghost} onClick={() => { setText({}); setBad(new Set()); persist({}); }}>{t("sim.clear")}</button>
          <button type="button" className={buttonCls.ghost} onClick={() => void deleteScenario(getDB(), scenario.id).then(onDeleted)}>{t("sim.delete")}</button>
        </div>
      </div>
      <div className="max-w-xs">
        <label htmlFor={nameId} className="mb-1 block text-xs text-muted">{t("sim.name")}</label>
        <input id={nameId} value={name} maxLength={100} onChange={(e) => { setName(e.target.value); persist(latest.current, e.target.value); }} className={inputCls} />
      </div>
      {ignored > 0 && <Notice tone="warning">{t("sim.ignored", { n: ignored })}</Notice>}
      {curriculum.ues.map((ue) => (
        <div key={ue.id} className="overflow-hidden rounded-xl border border-line bg-surface">
          <h3 className="border-b border-line px-4 py-2.5 text-sm font-semibold">{ue.name}</h3>
          <div className="divide-y divide-line">
            {ue.subjects.map((s) => {
              const own = assessments.filter((a) => a.subjectId === s.id);
              const fields = own.filter(editable);
              if (own.length > 0 && fields.length === 0) return null;
              return (
                <div key={s.id} className="py-1">
                  <p className="px-4 pt-2 text-sm">{subjectLabel(s.id)}</p>
                  {own.length === 0
                    ? field(ecueScenarioKey(s.id), t("sim.ecueVirtual"), "")
                    : fields.map((a) =>
                        field(a.id, a.label, `${a.examType} · coef ${a.coefficient ?? "?"} · ${a.status === "graded" ? t("sim.realGrade", { g: formatGrade(a.grade, locale) }) : t("sim.pendingGrade")}`),
                      )}
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </section>
  );
}
