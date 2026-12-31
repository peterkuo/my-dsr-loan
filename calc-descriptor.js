'use strict';
// Auto-generated calculator-kit descriptor payload for classic script & CommonJS adapters.
(function (root) {
  const descriptor = Object.freeze({
  "schemaVersion": "1.0.0",
  "id": "my-dsr-loan",
  "revision": "2.0.0",
  "mode": "production",
  "templates": [
    "A",
    "B",
    "D",
    "E"
  ],
  "crossPeriodPolicy": "eventDate",
  "LAW_META": {
    "region": "MY",
    "jurisdiction": "MY",
    "taxYear": 2026,
    "effectiveFrom": "2026-01-01",
    "effectiveTo": "2026-12-31",
    "reviewDue": "2027-01-01",
    "authority": "Bank Negara Malaysia (BNM) — Policy Document on Responsible Financing",
    "officialUrl": "https://www.bnm.gov.my/banking-islamic-banking",
    "checkedAt": "2026-12-31",
    "timeZone": "Asia/Kuala_Lumpur",
    "sources": [
      "S1: Bank Negara Malaysia (BNM) Policy Document on Responsible Financing — Net-income DSR, 35-year / age-70 residential mortgage tenure cap, 70% LTV cap for 3rd+ residential property (https://www.bnm.gov.my/banking-islamic-banking)",
      "S2: Bank Negara Malaysia (BNM) Monetary Policy Statement — OPR 2.75% & Standardised Base Rate (SBR) benchmark (https://www.bnm.gov.my/monetary-stability/opr-decisions)"
    ],
    "exclusions": [
      "Employee EPF/SOCSO/EIS/PCB gross-to-net helper is an indicative estimate only; actual bank underwriting uses verified payslips, tax filings, and CCRIS/CTOS records."
    ],
    "assumptions": [
      "All MYR amounts computed in integer sen (1 RM = 100 sen) with HALF_UP rounding; joint borrower tenure cap uses older applicant age conservatively."
    ]
  },
  "ruleSets": [
    {
      "id": "my-bnm-dsr-2026",
      "from": "2026-01-01",
      "toExclusive": "2027-01-01",
      "paramsRef": "bnm2026"
    }
  ],
  "format": {
    "currency": "MYR",
    "moneyDigits": 2,
    "decimal": ".",
    "group": ",",
    "date": "YYYY-MM-DD",
    "rounding": "HALF_UP"
  },
  "inputs": [
    {
      "id": "mode",
      "type": "enum",
      "options": [
        "estimate",
        "target"
      ],
      "default": "estimate",
      "privacy": "public",
      "required": true
    },
    {
      "id": "netIncome",
      "type": "money",
      "min": "0",
      "max": "10000000000",
      "default": "6500",
      "allowGrouping": true,
      "privacy": "private",
      "required": true
    },
    {
      "id": "jointEnabled",
      "type": "boolean",
      "default": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "coIncome",
      "type": "money",
      "min": "0",
      "max": "10000000000",
      "default": "0",
      "allowGrouping": true,
      "privacy": "private",
      "required": true
    },
    {
      "id": "age",
      "type": "integer",
      "min": "18",
      "max": "69",
      "default": "32",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "coAge",
      "type": "integer",
      "default": "31",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "carLoan",
      "type": "money",
      "min": "0",
      "max": "10000000000",
      "default": "550",
      "allowGrouping": true,
      "privacy": "private",
      "required": true
    },
    {
      "id": "ptptnLoan",
      "type": "money",
      "min": "0",
      "max": "10000000000",
      "default": "150",
      "allowGrouping": true,
      "privacy": "private",
      "required": true
    },
    {
      "id": "cardMin",
      "type": "money",
      "min": "0",
      "max": "10000000000",
      "default": "100",
      "allowGrouping": true,
      "privacy": "private",
      "required": true
    },
    {
      "id": "otherLoan",
      "type": "money",
      "min": "0",
      "max": "10000000000",
      "default": "0",
      "allowGrouping": true,
      "privacy": "private",
      "required": true
    },
    {
      "id": "interestRate",
      "type": "decimal",
      "scale": 2,
      "min": "0",
      "max": "1500",
      "default": "4.10",
      "allowGrouping": false,
      "privacy": "public",
      "required": true
    },
    {
      "id": "tenureYears",
      "type": "integer",
      "min": "1",
      "max": "35",
      "default": "35",
      "allowGrouping": false,
      "privacy": "public",
      "required": true
    },
    {
      "id": "dsrCapPct",
      "type": "integer",
      "min": "20",
      "max": "85",
      "default": "70",
      "allowGrouping": false,
      "privacy": "public",
      "required": true
    },
    {
      "id": "ltvPct",
      "type": "integer",
      "min": "10",
      "max": "100",
      "default": "90",
      "allowGrouping": false,
      "privacy": "public",
      "required": true
    },
    {
      "id": "targetPrice",
      "type": "money",
      "min": "0",
      "max": "10000000000",
      "default": "550000",
      "allowGrouping": true,
      "privacy": "private",
      "required": true
    },
    {
      "id": "grossSalary",
      "type": "money",
      "min": "0",
      "max": "10000000000",
      "default": "8000",
      "emptyValue": "0",
      "allowGrouping": true,
      "privacy": "private",
      "required": false
    },
    {
      "id": "epfRatePct",
      "type": "decimal",
      "scale": 2,
      "min": "0",
      "max": "2000",
      "default": "11.00",
      "emptyValue": "1100",
      "allowGrouping": false,
      "privacy": "private",
      "required": false
    },
    {
      "id": "pcbRatePct",
      "type": "decimal",
      "scale": 2,
      "min": "0",
      "max": "3500",
      "default": "3.00",
      "emptyValue": "0",
      "allowGrouping": false,
      "privacy": "private",
      "required": false
    }
  ],
  "params": {
    "bnm2026": {
      "bnmMaxTenureYears": "35",
      "bnmMaxAge": "70",
      "minApplicantAge": "18",
      "maxApplicantAge": "69",
      "maxSen": "10000000000",
      "pvRefPrincipalSen": "1000000000000000000",
      "insuredWageCapSen": "600000",
      "socsoRateMilli": "5",
      "eisRateMilli": "2",
      "seniorAgeThreshold": "60",
      "tierLow": "60",
      "tierMid": "65",
      "tierHigh": "70",
      "incomeTierLowSen": "300000",
      "incomeTierMidSen": "500000",
      "nearTargetMarginBps": "500",
      "nearEstimateMarginBps": "1000",
      "exceededToleranceBps": "5"
    }
  },
  "modules": [
    {
      "id": "amortMod",
      "module": "finance.amortization",
      "version": "1.0.0"
    }
  ],
  "nodes": [
    {
      "id": "isTargetMode",
      "op": "logic.eq",
      "args": [
        "$in.mode",
        {
          "literal": "target"
        }
      ]
    },
    {
      "id": "activeCoAgeRaw",
      "op": "logic.if",
      "args": [
        "$in.jointEnabled",
        "$in.coAge",
        "$in.age"
      ]
    },
    {
      "id": "checkedCoAge",
      "op": "round.clamp",
      "args": [
        "$n.activeCoAgeRaw"
      ],
      "hardMin": "$p.minApplicantAge",
      "hardMax": "$p.maxApplicantAge",
      "errorField": "coAge"
    },
    {
      "id": "effectiveAgeForCap",
      "op": "math.max",
      "args": [
        "$in.age",
        "$n.checkedCoAge"
      ]
    },
    {
      "id": "remainingTo70",
      "op": "math.sub",
      "args": [
        "$p.bnmMaxAge",
        "$n.effectiveAgeForCap"
      ]
    },
    {
      "id": "bnmMaxTenureYears",
      "op": "math.min",
      "args": [
        "$p.bnmMaxTenureYears",
        "$n.remainingTo70"
      ]
    },
    {
      "id": "cappedByAge",
      "op": "logic.lt",
      "args": [
        "$n.remainingTo70",
        "$p.bnmMaxTenureYears"
      ]
    },
    {
      "id": "effectiveTenureYears",
      "op": "math.min",
      "args": [
        "$in.tenureYears",
        "$n.bnmMaxTenureYears"
      ]
    },
    {
      "id": "effectiveTenureMonths",
      "op": "math.mul",
      "args": [
        "$n.effectiveTenureYears",
        {
          "int": "12"
        }
      ]
    },
    {
      "id": "activeCoIncomeSen",
      "op": "logic.if",
      "args": [
        "$in.jointEnabled",
        "$in.coIncome",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "totalIncomeSen",
      "op": "math.add",
      "args": [
        "$in.netIncome",
        "$n.activeCoIncomeSen"
      ]
    },
    {
      "id": "comm12",
      "op": "math.add",
      "args": [
        "$in.carLoan",
        "$in.ptptnLoan"
      ]
    },
    {
      "id": "comm34",
      "op": "math.add",
      "args": [
        "$in.cardMin",
        "$in.otherLoan"
      ]
    },
    {
      "id": "totalCommitmentsSen",
      "op": "math.add",
      "args": [
        "$n.comm12",
        "$n.comm34"
      ]
    },
    {
      "id": "hasIncome",
      "op": "logic.gt",
      "args": [
        "$n.totalIncomeSen",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "hasCommitments",
      "op": "logic.gt",
      "args": [
        "$n.totalCommitmentsSen",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "safeIncomeDen",
      "op": "logic.if",
      "args": [
        "$n.hasIncome",
        "$n.totalIncomeSen",
        {
          "int": "1"
        }
      ]
    },
    {
      "id": "currentDsrBpsPos",
      "op": "math.mulDivRound",
      "args": [
        "$n.totalCommitmentsSen",
        {
          "int": "10000"
        },
        "$n.safeIncomeDen"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "currentDsrNoInc",
      "op": "logic.if",
      "args": [
        "$n.hasCommitments",
        {
          "int": "10000"
        },
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "currentDsrBps",
      "op": "logic.if",
      "args": [
        "$n.hasIncome",
        "$n.currentDsrBpsPos",
        "$n.currentDsrNoInc"
      ]
    },
    {
      "id": "maxAllowableDebtSen",
      "op": "math.mulDivRound",
      "args": [
        "$n.totalIncomeSen",
        "$in.dsrCapPct",
        {
          "int": "100"
        }
      ],
      "rounding": "FLOOR"
    },
    {
      "id": "maxInstRawSen",
      "op": "math.sub",
      "args": [
        "$n.maxAllowableDebtSen",
        "$n.totalCommitmentsSen"
      ]
    },
    {
      "id": "maxInstalmentSen",
      "op": "math.max",
      "args": [
        "$n.maxInstRawSen",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "isZeroRate",
      "op": "logic.eq",
      "args": [
        "$in.interestRate",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "amortUnit",
      "op": "module.call",
      "moduleRef": "amortMod",
      "options": {
        "rounding": "HALF_UP"
      },
      "bindings": {
        "principalMinor": "$p.pvRefPrincipalSen",
        "termMonths": "$n.effectiveTenureMonths",
        "initialRateBps": "$in.interestRate"
      }
    },
    {
      "id": "maxLoanZeroRaw",
      "op": "math.mul",
      "args": [
        "$n.maxInstalmentSen",
        "$n.effectiveTenureMonths"
      ]
    },
    {
      "id": "maxLoanPosRaw",
      "op": "math.mulDivRound",
      "args": [
        "$n.maxInstalmentSen",
        "$p.pvRefPrincipalSen",
        "$n.amortUnit.initialPaymentMinor"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "maxLoanRaw",
      "op": "logic.if",
      "args": [
        "$n.isZeroRate",
        "$n.maxLoanZeroRaw",
        "$n.maxLoanPosRaw"
      ]
    },
    {
      "id": "maxLoanSen",
      "op": "math.min",
      "args": [
        "$n.maxLoanRaw",
        "$p.maxSen"
      ]
    },
    {
      "id": "maxPropertySen",
      "op": "math.mulDivRound",
      "args": [
        "$n.maxLoanSen",
        {
          "int": "100"
        },
        "$in.ltvPct"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "minDownRawSen",
      "op": "math.sub",
      "args": [
        "$n.maxPropertySen",
        "$n.maxLoanSen"
      ]
    },
    {
      "id": "minDownpaymentSen",
      "op": "math.max",
      "args": [
        "$n.minDownRawSen",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "targetLoanSen",
      "op": "math.mulDivRound",
      "args": [
        "$in.targetPrice",
        "$in.ltvPct",
        {
          "int": "100"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "targetDownpaymentSen",
      "op": "math.sub",
      "args": [
        "$in.targetPrice",
        "$n.targetLoanSen"
      ]
    },
    {
      "id": "amortTarget",
      "op": "module.call",
      "moduleRef": "amortMod",
      "options": {
        "rounding": "HALF_UP"
      },
      "bindings": {
        "principalMinor": "$n.targetLoanSen",
        "termMonths": "$n.effectiveTenureMonths",
        "initialRateBps": "$in.interestRate"
      }
    },
    {
      "id": "targetInstalmentSen",
      "op": "math.add",
      "args": [
        "$n.amortTarget.initialPaymentMinor",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "targetTotalDebtSen",
      "op": "math.add",
      "args": [
        "$n.totalCommitmentsSen",
        "$n.targetInstalmentSen"
      ]
    },
    {
      "id": "hasTargetDebt",
      "op": "logic.gt",
      "args": [
        "$n.targetTotalDebtSen",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "targetDsrBpsPos",
      "op": "math.mulDivRound",
      "args": [
        "$n.targetTotalDebtSen",
        {
          "int": "10000"
        },
        "$n.safeIncomeDen"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "targetDsrNoInc",
      "op": "logic.if",
      "args": [
        "$n.hasTargetDebt",
        {
          "int": "10000"
        },
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "targetDsrBps",
      "op": "logic.if",
      "args": [
        "$n.hasIncome",
        "$n.targetDsrBpsPos",
        "$n.targetDsrNoInc"
      ]
    },
    {
      "id": "requiredIncomeSen",
      "op": "math.mulDivRound",
      "args": [
        "$n.targetTotalDebtSen",
        {
          "int": "100"
        },
        "$in.dsrCapPct"
      ],
      "rounding": "CEIL"
    },
    {
      "id": "incomeGapRawSen",
      "op": "math.sub",
      "args": [
        "$n.requiredIncomeSen",
        "$n.totalIncomeSen"
      ]
    },
    {
      "id": "incomeGapSen",
      "op": "math.max",
      "args": [
        "$n.incomeGapRawSen",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "dsrCapBps",
      "op": "math.mul",
      "args": [
        "$in.dsrCapPct",
        {
          "int": "100"
        }
      ]
    },
    {
      "id": "withinLimit",
      "op": "logic.lte",
      "args": [
        "$n.targetDsrBps",
        "$n.dsrCapBps"
      ]
    },
    {
      "id": "activeLoanSen",
      "op": "logic.if",
      "args": [
        "$n.isTargetMode",
        "$n.targetLoanSen",
        "$n.maxLoanSen"
      ]
    },
    {
      "id": "activeInstalmentSen",
      "op": "logic.if",
      "args": [
        "$n.isTargetMode",
        "$n.targetInstalmentSen",
        "$n.maxInstalmentSen"
      ]
    },
    {
      "id": "totalRepaymentSen",
      "op": "math.mul",
      "args": [
        "$n.activeInstalmentSen",
        "$n.effectiveTenureMonths"
      ]
    },
    {
      "id": "totalInterestRawSen",
      "op": "math.sub",
      "args": [
        "$n.totalRepaymentSen",
        "$n.activeLoanSen"
      ]
    },
    {
      "id": "totalInterestSen",
      "op": "math.max",
      "args": [
        "$n.totalInterestRawSen",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "estActiveDebtSen",
      "op": "math.add",
      "args": [
        "$n.totalCommitmentsSen",
        "$n.maxInstalmentSen"
      ]
    },
    {
      "id": "estActiveDsrBpsPos",
      "op": "math.mulDivRound",
      "args": [
        "$n.estActiveDebtSen",
        {
          "int": "10000"
        },
        "$n.safeIncomeDen"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "estActiveDsrBps",
      "op": "logic.if",
      "args": [
        "$n.hasIncome",
        "$n.estActiveDsrBpsPos",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "activeDsrBps",
      "op": "logic.if",
      "args": [
        "$n.isTargetMode",
        "$n.targetDsrBps",
        "$n.estActiveDsrBps"
      ]
    },
    {
      "id": "targetExceededCutoff",
      "op": "math.add",
      "args": [
        "$n.dsrCapBps",
        "$p.exceededToleranceBps"
      ]
    },
    {
      "id": "targetNearCutoff",
      "op": "math.sub",
      "args": [
        "$n.dsrCapBps",
        "$p.nearTargetMarginBps"
      ]
    },
    {
      "id": "isTargetExceeded",
      "op": "logic.gt",
      "args": [
        "$n.targetDsrBps",
        "$n.targetExceededCutoff"
      ]
    },
    {
      "id": "isTargetNear",
      "op": "logic.gte",
      "args": [
        "$n.targetDsrBps",
        "$n.targetNearCutoff"
      ]
    },
    {
      "id": "targetStatusNonExc",
      "op": "logic.if",
      "args": [
        "$n.isTargetNear",
        {
          "literal": "near"
        },
        {
          "literal": "healthy"
        }
      ]
    },
    {
      "id": "targetStatus",
      "op": "logic.if",
      "args": [
        "$n.isTargetExceeded",
        {
          "literal": "exceeded"
        },
        "$n.targetStatusNonExc"
      ]
    },
    {
      "id": "isEstExceeded",
      "op": "logic.lte",
      "args": [
        "$n.maxInstalmentSen",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "estNearCutoff",
      "op": "math.sub",
      "args": [
        "$n.dsrCapBps",
        "$p.nearEstimateMarginBps"
      ]
    },
    {
      "id": "isEstNear",
      "op": "logic.gte",
      "args": [
        "$n.currentDsrBps",
        "$n.estNearCutoff"
      ]
    },
    {
      "id": "estStatusNonExc",
      "op": "logic.if",
      "args": [
        "$n.isEstNear",
        {
          "literal": "near"
        },
        {
          "literal": "healthy"
        }
      ]
    },
    {
      "id": "estStatus",
      "op": "logic.if",
      "args": [
        "$n.isEstExceeded",
        {
          "literal": "exceeded"
        },
        "$n.estStatusNonExc"
      ]
    },
    {
      "id": "activeNonEmptyStatus",
      "op": "logic.if",
      "args": [
        "$n.isTargetMode",
        "$n.targetStatus",
        "$n.estStatus"
      ]
    },
    {
      "id": "status",
      "op": "logic.if",
      "args": [
        "$n.hasIncome",
        "$n.activeNonEmptyStatus",
        {
          "literal": "empty"
        }
      ]
    },
    {
      "id": "isLowIncome",
      "op": "logic.lt",
      "args": [
        "$n.totalIncomeSen",
        "$p.incomeTierLowSen"
      ]
    },
    {
      "id": "isMidIncome",
      "op": "logic.lt",
      "args": [
        "$n.totalIncomeSen",
        "$p.incomeTierMidSen"
      ]
    },
    {
      "id": "suggestedMidOrHigh",
      "op": "logic.if",
      "args": [
        "$n.isMidIncome",
        "$p.tierMid",
        "$p.tierHigh"
      ]
    },
    {
      "id": "suggestedDsrCap",
      "op": "logic.if",
      "args": [
        "$n.isLowIncome",
        "$p.tierLow",
        "$n.suggestedMidOrHigh"
      ]
    },
    {
      "id": "tier60MaxAllowableDebtSen",
      "op": "math.mulDivRound",
      "args": [
        "$n.totalIncomeSen",
        "$p.tierLow",
        {
          "int": "100"
        }
      ],
      "rounding": "FLOOR"
    },
    {
      "id": "tier60InstRaw",
      "op": "math.sub",
      "args": [
        "$n.tier60MaxAllowableDebtSen",
        "$n.totalCommitmentsSen"
      ]
    },
    {
      "id": "tier60MaxInstalmentSen",
      "op": "math.max",
      "args": [
        "$n.tier60InstRaw",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "tier60LoanZero",
      "op": "math.mul",
      "args": [
        "$n.tier60MaxInstalmentSen",
        "$n.effectiveTenureMonths"
      ]
    },
    {
      "id": "tier60LoanPos",
      "op": "math.mulDivRound",
      "args": [
        "$n.tier60MaxInstalmentSen",
        "$p.pvRefPrincipalSen",
        "$n.amortUnit.initialPaymentMinor"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "tier60LoanRaw",
      "op": "logic.if",
      "args": [
        "$n.isZeroRate",
        "$n.tier60LoanZero",
        "$n.tier60LoanPos"
      ]
    },
    {
      "id": "tier60MaxLoanSen",
      "op": "math.min",
      "args": [
        "$n.tier60LoanRaw",
        "$p.maxSen"
      ]
    },
    {
      "id": "tier60MaxPropertySen",
      "op": "math.mulDivRound",
      "args": [
        "$n.tier60MaxLoanSen",
        {
          "int": "100"
        },
        "$in.ltvPct"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "tier60HasRoom",
      "op": "logic.gt",
      "args": [
        "$n.tier60MaxInstalmentSen",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "tier60CoversTarget",
      "op": "logic.lte",
      "args": [
        "$n.targetInstalmentSen",
        "$n.tier60MaxInstalmentSen"
      ]
    },
    {
      "id": "tier60TargetOk",
      "op": "logic.if",
      "args": [
        "$n.isTargetMode",
        "$n.tier60CoversTarget",
        {
          "literal": true
        }
      ]
    },
    {
      "id": "tier60Feasible",
      "op": "logic.and",
      "args": [
        "$n.tier60HasRoom",
        "$n.tier60TargetOk"
      ]
    },
    {
      "id": "tier65MaxAllowableDebtSen",
      "op": "math.mulDivRound",
      "args": [
        "$n.totalIncomeSen",
        "$p.tierMid",
        {
          "int": "100"
        }
      ],
      "rounding": "FLOOR"
    },
    {
      "id": "tier65InstRaw",
      "op": "math.sub",
      "args": [
        "$n.tier65MaxAllowableDebtSen",
        "$n.totalCommitmentsSen"
      ]
    },
    {
      "id": "tier65MaxInstalmentSen",
      "op": "math.max",
      "args": [
        "$n.tier65InstRaw",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "tier65LoanZero",
      "op": "math.mul",
      "args": [
        "$n.tier65MaxInstalmentSen",
        "$n.effectiveTenureMonths"
      ]
    },
    {
      "id": "tier65LoanPos",
      "op": "math.mulDivRound",
      "args": [
        "$n.tier65MaxInstalmentSen",
        "$p.pvRefPrincipalSen",
        "$n.amortUnit.initialPaymentMinor"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "tier65LoanRaw",
      "op": "logic.if",
      "args": [
        "$n.isZeroRate",
        "$n.tier65LoanZero",
        "$n.tier65LoanPos"
      ]
    },
    {
      "id": "tier65MaxLoanSen",
      "op": "math.min",
      "args": [
        "$n.tier65LoanRaw",
        "$p.maxSen"
      ]
    },
    {
      "id": "tier65MaxPropertySen",
      "op": "math.mulDivRound",
      "args": [
        "$n.tier65MaxLoanSen",
        {
          "int": "100"
        },
        "$in.ltvPct"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "tier65HasRoom",
      "op": "logic.gt",
      "args": [
        "$n.tier65MaxInstalmentSen",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "tier65CoversTarget",
      "op": "logic.lte",
      "args": [
        "$n.targetInstalmentSen",
        "$n.tier65MaxInstalmentSen"
      ]
    },
    {
      "id": "tier65TargetOk",
      "op": "logic.if",
      "args": [
        "$n.isTargetMode",
        "$n.tier65CoversTarget",
        {
          "literal": true
        }
      ]
    },
    {
      "id": "tier65Feasible",
      "op": "logic.and",
      "args": [
        "$n.tier65HasRoom",
        "$n.tier65TargetOk"
      ]
    },
    {
      "id": "tier70MaxAllowableDebtSen",
      "op": "math.mulDivRound",
      "args": [
        "$n.totalIncomeSen",
        "$p.tierHigh",
        {
          "int": "100"
        }
      ],
      "rounding": "FLOOR"
    },
    {
      "id": "tier70InstRaw",
      "op": "math.sub",
      "args": [
        "$n.tier70MaxAllowableDebtSen",
        "$n.totalCommitmentsSen"
      ]
    },
    {
      "id": "tier70MaxInstalmentSen",
      "op": "math.max",
      "args": [
        "$n.tier70InstRaw",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "tier70LoanZero",
      "op": "math.mul",
      "args": [
        "$n.tier70MaxInstalmentSen",
        "$n.effectiveTenureMonths"
      ]
    },
    {
      "id": "tier70LoanPos",
      "op": "math.mulDivRound",
      "args": [
        "$n.tier70MaxInstalmentSen",
        "$p.pvRefPrincipalSen",
        "$n.amortUnit.initialPaymentMinor"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "tier70LoanRaw",
      "op": "logic.if",
      "args": [
        "$n.isZeroRate",
        "$n.tier70LoanZero",
        "$n.tier70LoanPos"
      ]
    },
    {
      "id": "tier70MaxLoanSen",
      "op": "math.min",
      "args": [
        "$n.tier70LoanRaw",
        "$p.maxSen"
      ]
    },
    {
      "id": "tier70MaxPropertySen",
      "op": "math.mulDivRound",
      "args": [
        "$n.tier70MaxLoanSen",
        {
          "int": "100"
        },
        "$in.ltvPct"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "tier70HasRoom",
      "op": "logic.gt",
      "args": [
        "$n.tier70MaxInstalmentSen",
        {
          "int": "0"
        }
      ]
    },
    {
      "id": "tier70CoversTarget",
      "op": "logic.lte",
      "args": [
        "$n.targetInstalmentSen",
        "$n.tier70MaxInstalmentSen"
      ]
    },
    {
      "id": "tier70TargetOk",
      "op": "logic.if",
      "args": [
        "$n.isTargetMode",
        "$n.tier70CoversTarget",
        {
          "literal": true
        }
      ]
    },
    {
      "id": "tier70Feasible",
      "op": "logic.and",
      "args": [
        "$n.tier70HasRoom",
        "$n.tier70TargetOk"
      ]
    },
    {
      "id": "grossEpfSen",
      "op": "math.mulDivRound",
      "args": [
        "$in.grossSalary",
        "$in.epfRatePct",
        {
          "int": "10000"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "grossInsurableSen",
      "op": "math.min",
      "args": [
        "$in.grossSalary",
        "$p.insuredWageCapSen"
      ]
    },
    {
      "id": "grossSocsoSen",
      "op": "math.mulDivRound",
      "args": [
        "$n.grossInsurableSen",
        "$p.socsoRateMilli",
        {
          "int": "1000"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "isSeniorApplicant",
      "op": "logic.gte",
      "args": [
        "$in.age",
        "$p.seniorAgeThreshold"
      ]
    },
    {
      "id": "grossEisRawSen",
      "op": "math.mulDivRound",
      "args": [
        "$n.grossInsurableSen",
        "$p.eisRateMilli",
        {
          "int": "1000"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "grossEisSen",
      "op": "logic.if",
      "args": [
        "$n.isSeniorApplicant",
        {
          "int": "0"
        },
        "$n.grossEisRawSen"
      ]
    },
    {
      "id": "grossTaxSen",
      "op": "math.mulDivRound",
      "args": [
        "$in.grossSalary",
        "$in.pcbRatePct",
        {
          "int": "10000"
        }
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "grossDed12",
      "op": "math.add",
      "args": [
        "$n.grossEpfSen",
        "$n.grossSocsoSen"
      ]
    },
    {
      "id": "grossDed34",
      "op": "math.add",
      "args": [
        "$n.grossEisSen",
        "$n.grossTaxSen"
      ]
    },
    {
      "id": "grossDedSum",
      "op": "math.add",
      "args": [
        "$n.grossDed12",
        "$n.grossDed34"
      ]
    },
    {
      "id": "grossTotalDeductionsSen",
      "op": "math.min",
      "args": [
        "$in.grossSalary",
        "$n.grossDedSum"
      ]
    },
    {
      "id": "grossNetSen",
      "op": "math.sub",
      "args": [
        "$in.grossSalary",
        "$n.grossTotalDeductionsSen"
      ]
    }
  ],
  "outputs": [
    {
      "id": "totalIncomeSen",
      "ref": "$n.totalIncomeSen",
      "type": "money"
    },
    {
      "id": "totalCommitmentsSen",
      "ref": "$n.totalCommitmentsSen",
      "type": "money"
    },
    {
      "id": "currentDsrBps",
      "ref": "$n.currentDsrBps",
      "type": "decimal",
      "scale": 2,
      "unit": "%"
    },
    {
      "id": "maxAllowableDebtSen",
      "ref": "$n.maxAllowableDebtSen",
      "type": "money"
    },
    {
      "id": "maxInstalmentSen",
      "ref": "$n.maxInstalmentSen",
      "type": "money"
    },
    {
      "id": "maxLoanSen",
      "ref": "$n.maxLoanSen",
      "type": "money"
    },
    {
      "id": "maxPropertySen",
      "ref": "$n.maxPropertySen",
      "type": "money"
    },
    {
      "id": "minDownpaymentSen",
      "ref": "$n.minDownpaymentSen",
      "type": "money"
    },
    {
      "id": "targetLoanSen",
      "ref": "$n.targetLoanSen",
      "type": "money"
    },
    {
      "id": "targetDownpaymentSen",
      "ref": "$n.targetDownpaymentSen",
      "type": "money"
    },
    {
      "id": "targetInstalmentSen",
      "ref": "$n.targetInstalmentSen",
      "type": "money"
    },
    {
      "id": "targetTotalDebtSen",
      "ref": "$n.targetTotalDebtSen",
      "type": "money"
    },
    {
      "id": "targetDsrBps",
      "ref": "$n.targetDsrBps",
      "type": "decimal",
      "scale": 2,
      "unit": "%"
    },
    {
      "id": "requiredIncomeSen",
      "ref": "$n.requiredIncomeSen",
      "type": "money"
    },
    {
      "id": "incomeGapSen",
      "ref": "$n.incomeGapSen",
      "type": "money"
    },
    {
      "id": "withinLimit",
      "ref": "$n.withinLimit",
      "type": "boolean"
    },
    {
      "id": "totalRepaymentSen",
      "ref": "$n.totalRepaymentSen",
      "type": "money"
    },
    {
      "id": "totalInterestSen",
      "ref": "$n.totalInterestSen",
      "type": "money"
    },
    {
      "id": "activeDsrBps",
      "ref": "$n.activeDsrBps",
      "type": "decimal",
      "scale": 2,
      "unit": "%"
    },
    {
      "id": "status",
      "ref": "$n.status",
      "type": "text"
    },
    {
      "id": "effectiveAgeForCap",
      "ref": "$n.effectiveAgeForCap",
      "type": "integer",
      "unit": "yrs"
    },
    {
      "id": "bnmMaxTenureYears",
      "ref": "$n.bnmMaxTenureYears",
      "type": "integer",
      "unit": "yrs"
    },
    {
      "id": "cappedByAge",
      "ref": "$n.cappedByAge",
      "type": "boolean"
    },
    {
      "id": "effectiveTenureYears",
      "ref": "$n.effectiveTenureYears",
      "type": "integer",
      "unit": "yrs"
    },
    {
      "id": "suggestedDsrCap",
      "ref": "$n.suggestedDsrCap",
      "type": "integer",
      "unit": "%"
    },
    {
      "id": "tier60MaxAllowableDebtSen",
      "ref": "$n.tier60MaxAllowableDebtSen",
      "type": "money"
    },
    {
      "id": "tier60MaxInstalmentSen",
      "ref": "$n.tier60MaxInstalmentSen",
      "type": "money"
    },
    {
      "id": "tier60MaxLoanSen",
      "ref": "$n.tier60MaxLoanSen",
      "type": "money"
    },
    {
      "id": "tier60MaxPropertySen",
      "ref": "$n.tier60MaxPropertySen",
      "type": "money"
    },
    {
      "id": "tier60Feasible",
      "ref": "$n.tier60Feasible",
      "type": "boolean"
    },
    {
      "id": "tier65MaxAllowableDebtSen",
      "ref": "$n.tier65MaxAllowableDebtSen",
      "type": "money"
    },
    {
      "id": "tier65MaxInstalmentSen",
      "ref": "$n.tier65MaxInstalmentSen",
      "type": "money"
    },
    {
      "id": "tier65MaxLoanSen",
      "ref": "$n.tier65MaxLoanSen",
      "type": "money"
    },
    {
      "id": "tier65MaxPropertySen",
      "ref": "$n.tier65MaxPropertySen",
      "type": "money"
    },
    {
      "id": "tier65Feasible",
      "ref": "$n.tier65Feasible",
      "type": "boolean"
    },
    {
      "id": "tier70MaxAllowableDebtSen",
      "ref": "$n.tier70MaxAllowableDebtSen",
      "type": "money"
    },
    {
      "id": "tier70MaxInstalmentSen",
      "ref": "$n.tier70MaxInstalmentSen",
      "type": "money"
    },
    {
      "id": "tier70MaxLoanSen",
      "ref": "$n.tier70MaxLoanSen",
      "type": "money"
    },
    {
      "id": "tier70MaxPropertySen",
      "ref": "$n.tier70MaxPropertySen",
      "type": "money"
    },
    {
      "id": "tier70Feasible",
      "ref": "$n.tier70Feasible",
      "type": "boolean"
    },
    {
      "id": "grossEpfSen",
      "ref": "$n.grossEpfSen",
      "type": "money"
    },
    {
      "id": "grossSocsoSen",
      "ref": "$n.grossSocsoSen",
      "type": "money"
    },
    {
      "id": "grossEisSen",
      "ref": "$n.grossEisSen",
      "type": "money"
    },
    {
      "id": "grossTaxSen",
      "ref": "$n.grossTaxSen",
      "type": "money"
    },
    {
      "id": "grossTotalDeductionsSen",
      "ref": "$n.grossTotalDeductionsSen",
      "type": "money"
    },
    {
      "id": "grossNetSen",
      "ref": "$n.grossNetSen",
      "type": "money"
    }
  ],
  "layout": {
    "blocks": [
      {
        "type": "header"
      },
      {
        "type": "quickInputs"
      },
      {
        "type": "advanced"
      },
      {
        "type": "kpi",
        "refs": [
          "maxLoanSen",
          "maxPropertySen",
          "maxInstalmentSen",
          "minDownpaymentSen"
        ]
      },
      {
        "type": "compare"
      },
      {
        "type": "breakdown"
      },
      {
        "type": "chart"
      },
      {
        "type": "actions"
      },
      {
        "type": "sources"
      }
    ],
    "mobileTabs": [
      "inputs",
      "results"
    ]
  },
  "privacy": {
    "storage": "local",
    "share": "allowlist",
    "shareFields": [
      "mode",
      "interestRate",
      "tenureYears",
      "dsrCapPct",
      "ltvPct"
    ],
    "allowSensitiveShare": false
  },
  "oracles": {
    "manifest": "tools/oracles/index.json",
    "required": [
      "MY-DSR-SPOT-1",
      "MY-DSR-SPOT-2",
      "MY-DSR-SPOT-3",
      "MY-DSR-SPOT-4",
      "MY-DSR-SPOT-5",
      "MY-DSR-KL-SAMPLE",
      "MY-DSR-JOINT-OLDER-AGE",
      "MY-DSR-3RD-PROP-LTV70",
      "MY-DSR-ZERO-RATE",
      "MY-DSR-EXCEEDED",
      "MY-DSR-AGE-69",
      "MY-DSR-ZERO-INCOME"
    ]
  },
  "acceptance": {
    "capabilities": [
      "amount",
      "boundary",
      "field"
    ],
    "print": true,
    "offline": true
  }
});
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = descriptor;
  } else {
    root.CalculatorDescriptor = descriptor;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this));
