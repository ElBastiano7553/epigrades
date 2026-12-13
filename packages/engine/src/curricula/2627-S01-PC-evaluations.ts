/**
 * Official ECUE referential, S1 PC, promotion 2026-2027.
 *
 * GENERATED from docs/refonte-academique/referentiel-S01-PC.json (itself
 * extracted from the official ECUE sheets, page 1 of each PDF). Do not edit by
 * hand: a test checks that this file and the JSON stay identical.
 * Validated as a working base, with reservations, by the project owner on
 * 2026-12-13 (point A). See docs/refonte-academique/REFERENTIEL_ECUE.md.
 */
import type { Referential } from "../official";

export const REFERENTIAL_S01_PC: Referential = {
  "id": "2627-S01-PC-ECUE",
  "version": "2026-12-13.2",
  "semester": "S01",
  "track": "PC",
  "ecues": [
    {
      "subjectId": "S01.AG.ACF",
      "officialCode": "2627_I_INF_FISE_S01_AG_ACF",
      "officialTitle": "Anglais Communication Formel",
      "document": "ACF.pdf",
      "threshold": {
        "value": 1.0,
        "meaning": "undocumented"
      },
      "reliability": "documented",
      "evaluations": [
        {
          "key": "S01.AG.ACF#1",
          "rank": 1,
          "code": "EXO",
          "label": "Exercices",
          "description": "Rédaction",
          "weightPct": 30.0,
          "retake": false,
          "source": {
            "document": "ACF.pdf",
            "page": 1
          }
        },
        {
          "key": "S01.AG.ACF#2",
          "rank": 2,
          "code": "EXF",
          "label": "Examen final",
          "description": "Compréhension de lecture",
          "weightPct": 30.0,
          "retake": false,
          "source": {
            "document": "ACF.pdf",
            "page": 1
          }
        },
        {
          "key": "S01.AG.ACF#3",
          "rank": 3,
          "code": "EXO",
          "label": "Exercices",
          "description": "Oral - Débats",
          "weightPct": 40.0,
          "retake": false,
          "source": {
            "document": "ACF.pdf",
            "page": 1
          }
        }
      ]
    },
    {
      "subjectId": "S01.AG.DDRS",
      "officialCode": "2627_I_INF_FISE_S01_AG_DDRS1",
      "officialTitle": "DDRS : Atelier système Terre",
      "document": "DDRS.pdf",
      "threshold": {
        "value": 1.0,
        "meaning": "undocumented"
      },
      "reliability": "documented",
      "evaluations": [
        {
          "key": "S01.AG.DDRS#1",
          "rank": 1,
          "code": "EXF",
          "label": "Examen final",
          "description": "QCM",
          "weightPct": 100.0,
          "retake": false,
          "source": {
            "document": "DDRS.pdf",
            "page": 1
          }
        }
      ]
    },
    {
      "subjectId": "S01.AG.IAG",
      "officialCode": null,
      "officialTitle": null,
      "document": null,
      "threshold": {
        "value": 1.0,
        "meaning": "undocumented"
      },
      "reliability": "incomplete",
      "evaluations": [
        {
          "key": "S01.AG.IAG#1",
          "rank": 1,
          "code": null,
          "label": "Oral",
          "description": "",
          "weightPct": null,
          "retake": false,
          "source": {
            "declaredBy": "owner",
            "at": "2026-12-13"
          }
        },
        {
          "key": "S01.AG.IAG#2",
          "rank": 2,
          "code": null,
          "label": "Devoir maison (DM)",
          "description": "",
          "weightPct": null,
          "retake": false,
          "source": {
            "declaredBy": "owner",
            "at": "2026-12-13"
          }
        }
      ]
    },
    {
      "subjectId": "S01.CN.TAA",
      "officialCode": "2627_I_INF_FISE_S01_CN_TAA",
      "officialTitle": "Types Algébriques Abstraits",
      "document": "TAA.pdf",
      "threshold": {
        "value": 1.0,
        "meaning": "undocumented"
      },
      "reliability": "documented",
      "evaluations": [
        {
          "key": "S01.CN.TAA#1",
          "rank": 1,
          "code": "DMA",
          "label": "Devoir maison",
          "description": "Tests Moodle",
          "weightPct": 30.0,
          "retake": false,
          "source": {
            "document": "TAA.pdf",
            "page": 1
          }
        },
        {
          "key": "S01.CN.TAA#2",
          "rank": 2,
          "code": "EXF",
          "label": "Examen final",
          "description": "Épreuve écrite",
          "weightPct": 70.0,
          "retake": false,
          "source": {
            "document": "TAA.pdf",
            "page": 1
          }
        }
      ]
    },
    {
      "subjectId": "S01.CN.OAC",
      "officialCode": "2627_I_INF_FISE_S01_CN_OAC",
      "officialTitle": "Outils d'analyse de circuits",
      "document": "OAC.pdf",
      "threshold": {
        "value": 1.0,
        "meaning": "undocumented"
      },
      "reliability": "documented",
      "evaluations": [
        {
          "key": "S01.CN.OAC#1",
          "rank": 1,
          "code": "DMA",
          "label": "Devoir maison",
          "description": "Tests Moodle",
          "weightPct": 10.0,
          "retake": false,
          "source": {
            "document": "OAC.pdf",
            "page": 1
          }
        },
        {
          "key": "S01.CN.OAC#2",
          "rank": 2,
          "code": "EXA",
          "label": "Examen",
          "description": "Examen",
          "weightPct": 45.0,
          "retake": false,
          "source": {
            "document": "OAC.pdf",
            "page": 1
          }
        },
        {
          "key": "S01.CN.OAC#3",
          "rank": 3,
          "code": "EXA",
          "label": "Examen",
          "description": "Examen",
          "weightPct": 45.0,
          "retake": false,
          "source": {
            "document": "OAC.pdf",
            "page": 1
          }
        }
      ]
    },
    {
      "subjectId": "S01.CN.MECA",
      "officialCode": "2627_I_INF_FISE_S01_CN_PC_MECA",
      "officialTitle": "Mécanique du point - Dynamique en référentiel galiléen, cinématique en coordonnées cartésiennes et cylindriques.",
      "document": "MECA.pdf",
      "threshold": {
        "value": 1.0,
        "meaning": "undocumented"
      },
      "reliability": "contradictory",
      "evaluations": [
        {
          "key": "S01.CN.MECA#1",
          "rank": 1,
          "code": "EXA",
          "label": "Examen",
          "description": "Examen",
          "weightPct": 45.0,
          "retake": false,
          "source": {
            "document": "MECA.pdf",
            "page": 1
          }
        },
        {
          "key": "S01.CN.MECA#2",
          "rank": 2,
          "code": "DMA",
          "label": "Devoir maison",
          "description": "Tests Moodle",
          "weightPct": 10.0,
          "retake": false,
          "source": {
            "document": "MECA.pdf",
            "page": 1
          }
        },
        {
          "key": "S01.CN.MECA#3",
          "rank": 3,
          "code": "EXA",
          "label": "Examen",
          "description": "Examen",
          "weightPct": 45.0,
          "retake": false,
          "source": {
            "document": "MECA.pdf",
            "page": 1
          }
        }
      ]
    },
    {
      "subjectId": "S01.CN.OBM",
      "officialCode": "2627_I_INF_FISE_S01_CN_PC_OBM",
      "officialTitle": "Outils de base mathématiques",
      "document": "OBM.pdf",
      "threshold": {
        "value": 1.0,
        "meaning": "undocumented"
      },
      "reliability": "documented",
      "evaluations": [
        {
          "key": "S01.CN.OBM#1",
          "rank": 1,
          "code": "EXA",
          "label": "Examen",
          "description": "QCM (1h30)",
          "weightPct": 20.0,
          "retake": false,
          "source": {
            "document": "OBM.pdf",
            "page": 1
          }
        },
        {
          "key": "S01.CN.OBM#2",
          "rank": 2,
          "code": "EXA",
          "label": "Examen",
          "description": "Contrôle de cours (30 min)",
          "weightPct": 20.0,
          "retake": false,
          "source": {
            "document": "OBM.pdf",
            "page": 1
          }
        },
        {
          "key": "S01.CN.OBM#3",
          "rank": 3,
          "code": "EXA",
          "label": "Examen",
          "description": "Épreuve écrite (2h30)",
          "weightPct": 60.0,
          "retake": false,
          "source": {
            "document": "OBM.pdf",
            "page": 1
          }
        }
      ]
    },
    {
      "subjectId": "S01.CN.DP",
      "officialCode": "2627_I_INF_FISE_S01_CN_PC_DP",
      "officialTitle": "Dénombrement et probabilités",
      "document": "DP.pdf",
      "threshold": {
        "value": 1.0,
        "meaning": "undocumented"
      },
      "reliability": "documented",
      "evaluations": [
        {
          "key": "S01.CN.DP#1",
          "rank": 1,
          "code": "EXA",
          "label": "Examen",
          "description": "Contrôle de cours (30 min)",
          "weightPct": 20.0,
          "retake": false,
          "source": {
            "document": "DP.pdf",
            "page": 1
          }
        },
        {
          "key": "S01.CN.DP#2",
          "rank": 2,
          "code": "EXA",
          "label": "Examen",
          "description": "Épreuve écrite (2h)",
          "weightPct": 60.0,
          "retake": false,
          "source": {
            "document": "DP.pdf",
            "page": 1
          }
        },
        {
          "key": "S01.CN.DP#3",
          "rank": 3,
          "code": "DMA",
          "label": "Devoir maison",
          "description": "Test moodle",
          "weightPct": 20.0,
          "retake": false,
          "source": {
            "document": "DP.pdf",
            "page": 1
          }
        }
      ]
    },
    {
      "subjectId": "S01.CN.APIS",
      "officialCode": "2627_I_INF_FISE_S01_CN_PC_APIS",
      "officialTitle": "Analyse : primitives, intégrales, suites",
      "document": "APIS.pdf",
      "threshold": {
        "value": 1.0,
        "meaning": "undocumented"
      },
      "reliability": "documented",
      "evaluations": [
        {
          "key": "S01.CN.APIS#1",
          "rank": 1,
          "code": "DMA",
          "label": "Devoir maison",
          "description": "Tests moodle",
          "weightPct": 20.0,
          "retake": false,
          "source": {
            "document": "APIS.pdf",
            "page": 1
          }
        },
        {
          "key": "S01.CN.APIS#2",
          "rank": 2,
          "code": "EXA",
          "label": "Examen",
          "description": "Contrôle de cours (1h)",
          "weightPct": 20.0,
          "retake": false,
          "source": {
            "document": "APIS.pdf",
            "page": 1
          }
        },
        {
          "key": "S01.CN.APIS#3",
          "rank": 3,
          "code": "EXA",
          "label": "Examen",
          "description": "Épreuve écrite (3h)",
          "weightPct": 60.0,
          "retake": false,
          "source": {
            "document": "APIS.pdf",
            "page": 1
          }
        }
      ]
    },
    {
      "subjectId": "S01.PI.ADP",
      "officialCode": "2627_I_INF_FISE_S01_PI_ADP",
      "officialTitle": "Étude de la grammaire, Conjugaison et écriture spontanée.",
      "document": "ADP.pdf",
      "threshold": {
        "value": 1.0,
        "meaning": "undocumented"
      },
      "reliability": "documented",
      "evaluations": [
        {
          "key": "S01.PI.ADP#1",
          "rank": 1,
          "code": "EXA",
          "label": "Examen",
          "description": "TOEIC 1",
          "weightPct": 10.0,
          "retake": false,
          "source": {
            "document": "ADP.pdf",
            "page": 1
          }
        },
        {
          "key": "S01.PI.ADP#2",
          "rank": 2,
          "code": "EXO",
          "label": "Exercices",
          "description": "Rédaction",
          "weightPct": 30.0,
          "retake": false,
          "source": {
            "document": "ADP.pdf",
            "page": 1
          }
        },
        {
          "key": "S01.PI.ADP#3",
          "rank": 3,
          "code": "EXO",
          "label": "Exercices",
          "description": "Présentation Oral",
          "weightPct": 30.0,
          "retake": false,
          "source": {
            "document": "ADP.pdf",
            "page": 1
          }
        },
        {
          "key": "S01.PI.ADP#4",
          "rank": 4,
          "code": "EXF",
          "label": "Examen final",
          "description": "Partiel",
          "weightPct": 30.0,
          "retake": false,
          "source": {
            "document": "ADP.pdf",
            "page": 1
          }
        }
      ]
    },
    {
      "subjectId": "S01.PI.MDT",
      "officialCode": "2627_I_INF_FISE_S01_PI_MDT",
      "officialTitle": "Méthodologie de Travail",
      "document": "MDT.pdf",
      "threshold": {
        "value": 1.0,
        "meaning": "undocumented"
      },
      "reliability": "documented",
      "evaluations": [
        {
          "key": "S01.PI.MDT#1",
          "rank": 1,
          "code": "EXF",
          "label": "Examen final",
          "description": "QCM final",
          "weightPct": 100.0,
          "retake": false,
          "source": {
            "document": "MDT.pdf",
            "page": 1
          }
        }
      ]
    },
    {
      "subjectId": "S01.PI.GDG",
      "officialCode": "2627_I_INF_FISE_S01_PI_GDG",
      "officialTitle": "Méthodologie - Gestion du groupe",
      "document": "CDG.pdf",
      "threshold": {
        "value": 1.0,
        "meaning": "undocumented"
      },
      "reliability": "documented",
      "evaluations": [
        {
          "key": "S01.PI.GDG#1",
          "rank": 1,
          "code": "EXF",
          "label": "Examen final",
          "description": "QCM Final",
          "weightPct": 100.0,
          "retake": false,
          "source": {
            "document": "CDG.pdf",
            "page": 1
          }
        }
      ]
    },
    {
      "subjectId": "S01.PI.ATEXE",
      "officialCode": "2627_I_INF_FISE_S01_PI_ATEXE",
      "officialTitle": "Méthodologie de la Communication Ecrite",
      "document": "ATEXE.pdf",
      "threshold": {
        "value": 1.0,
        "meaning": "undocumented"
      },
      "reliability": "documented",
      "evaluations": [
        {
          "key": "S01.PI.ATEXE#1",
          "rank": 1,
          "code": "RAP",
          "label": "Rapport",
          "description": "Rédaction",
          "weightPct": 100.0,
          "retake": false,
          "source": {
            "document": "ATEXE.pdf",
            "page": 1
          }
        }
      ]
    },
    {
      "subjectId": "S01.PI.ATEXO",
      "officialCode": "2627_I_INF_FISE_S01_PI_ATEXO",
      "officialTitle": "Méthodologie de la Communication Orale",
      "document": "ATEXO.pdf",
      "threshold": {
        "value": 1.0,
        "meaning": "undocumented"
      },
      "reliability": "documented",
      "evaluations": [
        {
          "key": "S01.PI.ATEXO#1",
          "rank": 1,
          "code": "FAF",
          "label": "Face à face d'évaluation",
          "description": "Présentation",
          "weightPct": 100.0,
          "retake": false,
          "source": {
            "document": "ATEXO.pdf",
            "page": 1
          }
        }
      ]
    },
    {
      "subjectId": "S01.PR.CAML",
      "officialCode": "2627_I_INF_FISE_S01_PR_CAML",
      "officialTitle": "Caml et récursivité",
      "document": "CAML.pdf",
      "threshold": {
        "value": 1.0,
        "meaning": "undocumented"
      },
      "reliability": "documented",
      "evaluations": [
        {
          "key": "S01.PR.CAML#1",
          "rank": 1,
          "code": "EXF",
          "label": "Examen final",
          "description": "Epreuve écrite",
          "weightPct": 70.0,
          "retake": false,
          "source": {
            "document": "CAML.pdf",
            "page": 1
          }
        },
        {
          "key": "S01.PR.CAML#2",
          "rank": 2,
          "code": "EXA",
          "label": "Examen",
          "description": "QCMs séminaire",
          "weightPct": 30.0,
          "retake": false,
          "source": {
            "document": "CAML.pdf",
            "page": 1
          }
        }
      ]
    },
    {
      "subjectId": "S01.PR.LM",
      "officialCode": "2627_I_INF_FISE_S01_PR_LIMA",
      "officialTitle": "Listes et Matrices",
      "document": "LIMA.pdf",
      "threshold": {
        "value": 1.0,
        "meaning": "undocumented"
      },
      "reliability": "documented",
      "evaluations": [
        {
          "key": "S01.PR.LM#1",
          "rank": 1,
          "code": "DMA",
          "label": "Devoir maison",
          "description": "Tests Moodle",
          "weightPct": 20.0,
          "retake": false,
          "source": {
            "document": "LIMA.pdf",
            "page": 1
          }
        },
        {
          "key": "S01.PR.LM#2",
          "rank": 2,
          "code": "EXF",
          "label": "Examen final",
          "description": "Epreuve écrite",
          "weightPct": 80.0,
          "retake": false,
          "source": {
            "document": "LIMA.pdf",
            "page": 1
          }
        }
      ]
    },
    {
      "subjectId": "S01.PR.PET",
      "officialCode": "2627_I_INF_FISE_S01_PR_PET",
      "officialTitle": "Python et Environnement de Travail",
      "document": "PET.pdf",
      "threshold": {
        "value": 1.0,
        "meaning": "undocumented"
      },
      "reliability": "documented",
      "evaluations": [
        {
          "key": "S01.PR.PET#1",
          "rank": 1,
          "code": "FAF",
          "label": "Face à face d'évaluation",
          "description": "TP en condition d'exam",
          "weightPct": 20.0,
          "retake": false,
          "source": {
            "document": "PET.pdf",
            "page": 1
          }
        },
        {
          "key": "S01.PR.PET#2",
          "rank": 2,
          "code": "EXO",
          "label": "Exercices",
          "description": "La première section de chaque TP mets en pratique un AAV de l'ECUE, obtenir 100% sur les tests de cette section garanti une note ≥ 12. Elle correspond au temps de travail attendu (environ 6h). La seconde section est pour ceux qui souhaitent aller plus loin et dépasser les objectifs, elle permet d'atteindre la note maximale mais ne sont pas requises pour valider l'ECUE.",
          "weightPct": 20.0,
          "retake": false,
          "source": {
            "document": "PET.pdf",
            "page": 1
          }
        },
        {
          "key": "S01.PR.PET#3",
          "rank": 3,
          "code": "EXF",
          "label": "Examen final",
          "description": "Examen en salle machine d'évaluation de l'ensemble des AAVs de l'ECUE",
          "weightPct": 60.0,
          "retake": false,
          "source": {
            "document": "PET.pdf",
            "page": 1
          }
        },
        {
          "key": "S01.PR.PET#4",
          "rank": 4,
          "code": "EXF",
          "label": "Examen final",
          "description": "Examen de rattrapage",
          "weightPct": 0.0,
          "retake": true,
          "source": {
            "document": "PET.pdf",
            "page": 1
          }
        }
      ]
    },
    {
      "subjectId": "S01.PR.CB",
      "officialCode": "2627_I_INF_FISE_S01_PR_C",
      "officialTitle": "C - Les bases",
      "document": "C.pdf",
      "threshold": {
        "value": 1.0,
        "meaning": "undocumented"
      },
      "reliability": "documented",
      "evaluations": [
        {
          "key": "S01.PR.CB#1",
          "rank": 1,
          "code": "EXA",
          "label": "Examen",
          "description": "Examen de rattrapage",
          "weightPct": 0.0,
          "retake": true,
          "source": {
            "document": "C.pdf",
            "page": 1
          }
        },
        {
          "key": "S01.PR.CB#2",
          "rank": 2,
          "code": "EXO",
          "label": "Exercices",
          "description": "La première section de chaque TP mets en pratique un AAV de l'ECUE, obtenir 100% sur les tests de cette section garanti une note ≥ 12. Elle correspond au temps de travail attendu (environ 6h). La seconde section est pour ceux qui souhaitent aller plus loin et dépasser les objectifs, elle permet d'atteindre la note maximale mais ne sont pas requises pour valider l'ECUE.",
          "weightPct": 20.0,
          "retake": false,
          "source": {
            "document": "C.pdf",
            "page": 1
          }
        },
        {
          "key": "S01.PR.CB#3",
          "rank": 3,
          "code": "EXF",
          "label": "Examen final",
          "description": "Examen en salle machine d'évaluation de l'ensemble des AAVs de l'ECUE",
          "weightPct": 60.0,
          "retake": false,
          "source": {
            "document": "C.pdf",
            "page": 1
          }
        },
        {
          "key": "S01.PR.CB#4",
          "rank": 4,
          "code": "EXA",
          "label": "Examen",
          "description": "TP en condition d'exam",
          "weightPct": 20.0,
          "retake": false,
          "source": {
            "document": "C.pdf",
            "page": 1
          }
        }
      ]
    },
    {
      "subjectId": "S01.PR.NUM",
      "officialCode": "2627_I_INF_FISE_S01_PR_NUM",
      "officialTitle": "Numération",
      "document": "NUM.pdf",
      "threshold": {
        "value": 1.0,
        "meaning": "undocumented"
      },
      "reliability": "documented",
      "evaluations": [
        {
          "key": "S01.PR.NUM#1",
          "rank": 1,
          "code": "DMA",
          "label": "Devoir maison",
          "description": "Tests Moodle",
          "weightPct": 10.0,
          "retake": false,
          "source": {
            "document": "NUM.pdf",
            "page": 1
          }
        },
        {
          "key": "S01.PR.NUM#2",
          "rank": 2,
          "code": "EXA",
          "label": "Examen",
          "description": "Examen",
          "weightPct": 90.0,
          "retake": false,
          "source": {
            "document": "NUM.pdf",
            "page": 1
          }
        }
      ]
    },
    {
      "subjectId": "S01.PR.BOOL",
      "officialCode": "2627_I_INF_FISE_S01_PR_BOOL",
      "officialTitle": "Algèbre de Boole",
      "document": "BOOL.pdf",
      "threshold": {
        "value": 1.0,
        "meaning": "undocumented"
      },
      "reliability": "documented",
      "evaluations": [
        {
          "key": "S01.PR.BOOL#1",
          "rank": 1,
          "code": "DMA",
          "label": "Devoir maison",
          "description": "Tests Moodle",
          "weightPct": 10.0,
          "retake": false,
          "source": {
            "document": "BOOL.pdf",
            "page": 1
          }
        },
        {
          "key": "S01.PR.BOOL#2",
          "rank": 2,
          "code": "EXA",
          "label": "Examen",
          "description": "Examen",
          "weightPct": 90.0,
          "retake": false,
          "source": {
            "document": "BOOL.pdf",
            "page": 1
          }
        }
      ]
    },
    {
      "subjectId": "S01.CDSF.PIL",
      "officialCode": "2627_I_INF_FISE_S01_CDSF",
      "officialTitle": "Specifications document",
      "document": "CDSF.pdf",
      "threshold": {
        "value": 0.0,
        "meaning": "undocumented"
      },
      "reliability": "information_only",
      "evaluations": [
        {
          "key": "S01.CDSF.PIL#1",
          "rank": 1,
          "code": "PRJ",
          "label": "Project",
          "description": "Final Presentation + report",
          "weightPct": 100.0,
          "retake": false,
          "source": {
            "document": "CDSF.pdf",
            "page": 1
          }
        }
      ]
    },
    {
      "subjectId": "S01.CDSF.CON",
      "officialCode": "2627_I_INF_FISE_S01_CDSF",
      "officialTitle": "Specifications document",
      "document": "CDSF.pdf",
      "threshold": {
        "value": 0.0,
        "meaning": "undocumented"
      },
      "reliability": "information_only",
      "evaluations": [
        {
          "key": "S01.CDSF.CON#1",
          "rank": 1,
          "code": "PRJ",
          "label": "Project",
          "description": "Final Presentation + report",
          "weightPct": 100.0,
          "retake": false,
          "source": {
            "document": "CDSF.pdf",
            "page": 1
          }
        }
      ]
    }
  ]
};
