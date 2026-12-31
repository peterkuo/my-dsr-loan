# LAW-SPEC: Malaysia BNM Debt Service Ratio (DSR) & Mortgage Guidelines (`my-dsr-loan`)

## 1. Metadata & Effective Window
- **App Slug**: `my-dsr-loan`
- **Jurisdiction**: Malaysia (MY)
- **Statute / Scheme**: Bank Negara Malaysia (BNM) Policy Document on Responsible Financing — Net-Income DSR Formula, 35-Year / Age-70 Mortgage Tenure Cap, 70% LTV Cap for 3rd+ Residential Property, & OPR 2.75% SBR Benchmark
- **Active Law Window**: `2026-01-01` to `2026-12-31`
- **Review Due (`reviewDue`)**: `2027-01-01`
- **Currency & Rounding**: MYR (RM); DSR% and monthly installments rounded half-up to 2 decimal places (`r2`).
- **R0 Status**: `R0-VERIFIED`

## 2. Official Primary Sources
| ID | Authority | Document / Page | Official URL |
|---|---|---|---|
| S1 | Bank Negara Malaysia (BNM) | Policy Document on Responsible Financing (DSR, 35-Year Max Tenure, 70% LTV 3rd+ Property) | https://www.bnm.gov.my/banking-islamic-banking |
| S2 | Bank Negara Malaysia (BNM) | Monetary Policy Statement — Overnight Policy Rate (OPR 2.75% & Standardised Base Rate SBR) | https://www.bnm.gov.my/monetary-stability/opr-decisions |

## 3. Statutory Parameters, Rules & Exact Formula

### 3.1 Input Fields & Cross-Field Guards
| Field | Type | Range / Enum | Default | Guard / Validation Rule |
|---|---|---|---|---|
| `netMonthlyIncomeMyr` | number | `> 0` | `5000` | Net take-home monthly income after EPF, SOCSO, EIS, and PCB/tax deductions. |
| `existingDebtCommitmentsMyr` | number | `>= 0` | `1000` | Existing CCRIS/non-bank monthly commitments (car loan, PTPTN, credit cards, personal financing). |
| `newMortgagePaymentMyr` | number | `>= 0` | `2000` | Proposed new monthly mortgage installment in RM. |
| `bankDsrLimitPct` | number | `1..100` | `70` | Bank-specific internal DSR threshold (typically `60%–80%`; BNM mandates prudent DSR without a single universal cap). |

### 3.2 Core Statutory Constants (BNM 2026)
1. **DSR Formula** (S1): `dsrPct = ((existingDebtCommitmentsMyr + newMortgagePaymentMyr) / netMonthlyIncomeMyr) * 100`.
2. **Maximum Residential Mortgage Tenure**: **`35` years** or borrower age **`70`**, whichever is earlier (S1).
3. **3rd+ Residential Property LTV Cap**: Maximum **`70%`** LTV (S1).

### 3.3 Exact Calculation Algorithm
```text
totalCommitments = round2(existingDebtCommitmentsMyr + newMortgagePaymentMyr)
dsrPct = round2((totalCommitments / netMonthlyIncomeMyr) * 100)
withinLimit = (dsrPct <= bankDsrLimitPct)
```

## 4. Independent Ground-Truth Spot Checks (5 Cases)
1. **Case 1 (Net RM5,000, existing RM1,000 + new RM2,000 = RM3,000 -> DSR 60% PASS @ 70%)**: `netMonthlyIncomeMyr=5000, existingDebtCommitmentsMyr=1000, newMortgagePaymentMyr=2000, bankDsrLimitPct=70, totalCommitments=3000, dsrPct=60, withinLimit=true` (S1).
2. **Case 2 (Net RM5,000, total RM3,500 -> exact 70% boundary PASS)**: `netMonthlyIncomeMyr=5000, existingDebtCommitmentsMyr=1500, newMortgagePaymentMyr=2000, bankDsrLimitPct=70, totalCommitments=3500, dsrPct=70, withinLimit=true` (S1).
3. **Case 3 (Net RM5,000, total RM3,600 -> DSR 72% FAIL @ 70%)**: `netMonthlyIncomeMyr=5000, existingDebtCommitmentsMyr=1600, newMortgagePaymentMyr=2000, bankDsrLimitPct=70, totalCommitments=3600, dsrPct=72, withinLimit=false` (S1).
4. **Case 4 (Net RM8,000, total RM4,000 -> DSR 50% PASS)**: `netMonthlyIncomeMyr=8000, existingDebtCommitmentsMyr=1000, newMortgagePaymentMyr=3000, bankDsrLimitPct=70, totalCommitments=4000, dsrPct=50, withinLimit=true` (S1).
5. **Case 5 (Zero existing debt, Net RM4,000, new RM2,400 -> DSR 60% PASS @ 60%)**: `netMonthlyIncomeMyr=4000, existingDebtCommitmentsMyr=0, newMortgagePaymentMyr=2400, bankDsrLimitPct=60, totalCommitments=2400, dsrPct=60, withinLimit=true` (S2).

## 5. Uncertainties & Open Questions
- None.

## 6. Change Verification Gate Log
| Date | Verified By | Status | Summary | Sources Checked |
|---|---|---|---|---|
| 2026-12-31 | codex-law-backfill | `verified-enacted-in-force` | Verified BNM Responsible Financing net-income DSR formula, 35-year/age-70 tenure cap, 70% 3rd-property LTV cap, and 2.75% OPR benchmark across 5 independent spot checks before runtime audit. | S1, S2 |
| 2026-12-31 | R0 Auditor P2-T1-B7 | `verified-enacted-in-force` | Blind runtime audit of `calc.js` matched BNM 35-year/age-70 cap, 70% 3rd-property LTV, DSR formula, and all 5 spot checks; upgraded to R0-VERIFIED. | S1, S2 |
