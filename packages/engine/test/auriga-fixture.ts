/**
 * SYNTHETIC Auriga export reproducing the exact structure of a real export
 * (3 special lines, quoting, '.' decimals, empty grades, CRLF, BOM) with
 * the same assessment codes and coefficients, but INVENTED grades.
 * No real student grade is stored in the repository.
 */
const rows: [string, string, string, string][] = [
  ["2627_I_INF_FISE_S01_AG_ACF_EXO_1", "EXO", "11", "30"],
  ["2627_I_INF_FISE_S01_CN_OAC_EXA_2", "EXA", "11", "45"],
  ["2627_I_INF_FISE_S01_CN_PA_SEM_EXA_1", "EXA", "", "40"],
  ["2627_I_INF_FISE_S01_CN_PA_SEM_EXA_2", "EXA", "", "60"],
  ["2627_I_INF_FISE_S01_CN_PC_DP_DMA", "DMA", "12", "20"],
  ["2627_I_INF_FISE_S01_CN_PC_DP_EXA_1", "EXA", "15", "20"],
  ["2627_I_INF_FISE_S01_CN_PC_DP_EXA_2", "EXA", "", "60"],
  ["2627_I_INF_FISE_S01_CN_PC_MECA_EXA_2", "EXA", "3", "40"],
  ["2627_I_INF_FISE_S01_CN_PC_OBM_EXA_1", "EXA", "7", "20"],
  ["2627_I_INF_FISE_S01_CN_PC_OBM_EXA_2", "EXA", "10", "20"],
  ["2627_I_INF_FISE_S01_CN_PC_OBM_EXA_3", "EXA", "", "60"],
  ["2627_I_INF_FISE_S01_CN_TAA_DMA", "DMA", "10", "30"],
  ["2627_I_INF_FISE_S01_CN_TAA_EXF", "EXF", "14", "70"],
  ["2627_I_INF_FISE_S01_PI_ADP_EXA", "EXA", "11", "10"],
  ["2627_I_INF_FISE_S01_PI_GDG_EXF", "EXF", "12", "100"],
  ["2627_I_INF_FISE_S01_PI_MDT_EXF", "EXF", "14", "100"],
  ["2627_I_INF_FISE_S01_PR_CAML_EXA", "EXA", "7", "30"],
  ["2627_I_INF_FISE_S01_PR_CAML_EXF", "EXF", "9", "70"],
  ["2627_I_INF_FISE_S01_PR_NUM_EXA_2", "EXA", "15", "90"],
  ["2627_I_INF_FISE_S01_PR_PET_EXF_1", "EXF", "8", "60"],
  ["2627_I_INF_FISE_S01_PR_PET_EXO", "EXO", "12", "20"],
  ["2627_I_INF_FISE_S01_PR_PET_FAF", "FAF", "16", "20"],
];

export const AURIGA_HEADER = [
  "Attention : ne pas modifier ou supprimer les 3 premières lignes de ce fichier",
  "Épreuve;Type d'examen;Note;Coef",
  "code;code;calculatedField;obligationRelationParentCoefficient",
];

export function makeAuriga(lines = rows) {
  return "﻿" + [...AURIGA_HEADER, ...lines.map((r) => r.map((c) => `"${c}"`).join(";"))].join("\r\n") + "\r\n";
}

export const syntheticRows = rows;
export const syntheticExport = makeAuriga();
