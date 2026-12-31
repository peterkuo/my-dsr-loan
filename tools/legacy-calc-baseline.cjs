'use strict';

// Malaysia Bank Negara (BNM) DSR & Home Loan Affordability Engine.
// All monetary values are computed in integer sen (1 RM = 100 sen) for zero-drift conservation.
// Tenure cap & maturity date checks use Date.UTC() for DST immunity.

const LAW_META = Object.freeze({
  region: 'MY',
  taxYear: '2025-2026',
  effectiveFrom: '2023-01-01',
  reviewDue: '2027-01-01',
  authority: 'Bank Negara Malaysia (BNM) — Policy Document on Responsible Financing',
  officialUrl: 'https://www.bnm.gov.my/'
});

const BNM_MAX_TENURE_YEARS = 35;
const BNM_MAX_AGE = 70;
const MIN_APPLICANT_AGE = 18;
const MAX_APPLICANT_AGE = 69;
const MAX_RM = 100_000_000;
const MAX_SEN = MAX_RM * 100;
const DSR_TIERS = Object.freeze([60, 65, 70]);
const LTV_PRESETS = Object.freeze([90, 70, 100]);

function clampInt(val, min, max, fallback) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

function clampFloat(val, min, max, fallback) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

function toSen(rmVal, fallbackRm = 0) {
  const n = Number(rmVal);
  if (!Number.isFinite(n)) return Math.round(fallbackRm * 100);
  return Math.min(MAX_SEN, Math.max(0, Math.round(n * 100)));
}

function fromSen(senVal) {
  return Math.round(Number(senVal) || 0) / 100;
}

function parseIsoUtcMs(isoDate) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(isoDate || '').trim());
  if (!m) return NaN;
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
}

function isReviewOverdue(now = new Date()) {
  const dueMs = parseIsoUtcMs(LAW_META.reviewDue);
  if (!Number.isFinite(dueMs)) return false;
  const d = now instanceof Date ? now : new Date(now);
  const todayUtcMs = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  return todayUtcMs > dueMs;
}

function computeBnmMaxTenure(ageInput) {
  const age = clampInt(ageInput, MIN_APPLICANT_AGE, MAX_APPLICANT_AGE, 32);
  const remainingTo70 = Math.max(1, BNM_MAX_AGE - age);
  return {
    age,
    maxTenureYears: Math.min(BNM_MAX_TENURE_YEARS, remainingTo70),
    cappedByAge: remainingTo70 < BNM_MAX_TENURE_YEARS
  };
}

function estimateMaturityUtc(tenureYears, baseDate = new Date()) {
  const years = clampInt(tenureYears, 1, BNM_MAX_TENURE_YEARS, 35);
  const d = baseDate instanceof Date ? baseDate : new Date(baseDate);
  const y = d.getUTCFullYear() + years;
  const m = d.getUTCMonth();
  const day = d.getUTCDate();
  const lastDayOfMonth = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const clampedDay = Math.min(day, lastDayOfMonth);
  const ms = Date.UTC(y, m, clampedDay);
  const out = new Date(ms);
  return {
    year: out.getUTCFullYear(),
    month: out.getUTCMonth() + 1,
    day: out.getUTCDate(),
    iso: out.toISOString().slice(0, 10)
  };
}

function suggestDsrCapByIncomeSen(totalNetIncomeSen) {
  const rm = fromSen(totalNetIncomeSen);
  if (rm < 3000) return 60;
  if (rm < 5000) return 65;
  return 70;
}

// Approximate employee statutory deductions (EPF 11% / 5.5% age>=60 + SOCSO & EIS capped at RM 6,000 ceiling + optional tax %).
function estimateNetFromGrossSen(grossSenInput, ageInput = 32, epfRatePct = 11, extraTaxPct = 0) {
  const grossSen = clampInt(grossSenInput, 0, MAX_SEN, 0);
  const age = clampInt(ageInput, MIN_APPLICANT_AGE, MAX_APPLICANT_AGE, 32);
  const epfPct = clampFloat(epfRatePct, 0, 20, age >= 60 ? 5.5 : 11);
  const taxPct = clampFloat(extraTaxPct, 0, 35, 0);

  const epfSen = Math.round(grossSen * (epfPct / 100));
  const insuredWageCapSen = 600_000; // RM 6,000 PERKESO/EIS ceiling (Oct 2024)
  const insurableSen = Math.min(grossSen, insuredWageCapSen);
  const socsoSen = Math.round(insurableSen * 0.005);
  const eisSen = age >= 60 ? 0 : Math.round(insurableSen * 0.002);
  const taxSen = Math.round(grossSen * (taxPct / 100));
  const totalDeductionsSen = Math.min(grossSen, epfSen + socsoSen + eisSen + taxSen);
  const netSen = grossSen - totalDeductionsSen;

  return {
    grossSen,
    epfSen,
    socsoSen,
    eisSen,
    taxSen,
    totalDeductionsSen,
    netSen
  };
}

function maxLoanFromInstalment(instalmentSen, annualRatePct, tenureYears) {
  const pmt = Math.max(0, Math.round(Number(instalmentSen) || 0));
  const years = clampInt(tenureYears, 1, BNM_MAX_TENURE_YEARS, 35);
  const months = years * 12;
  if (pmt <= 0) return 0;
  const rate = clampFloat(annualRatePct, 0, 25, 4.1);
  const r = rate / 100 / 12;
  if (r === 0) return Math.min(MAX_SEN, pmt * months);
  const pvFactor = (1 - Math.pow(1 + r, -months)) / r;
  return Math.min(MAX_SEN, Math.round(pmt * pvFactor));
}

function instalmentFromLoan(loanSen, annualRatePct, tenureYears) {
  const principal = Math.max(0, Math.round(Number(loanSen) || 0));
  const years = clampInt(tenureYears, 1, BNM_MAX_TENURE_YEARS, 35);
  const months = years * 12;
  if (principal <= 0) return 0;
  const rate = clampFloat(annualRatePct, 0, 25, 4.1);
  const r = rate / 100 / 12;
  if (r === 0) return Math.round(principal / months);
  const pow = Math.pow(1 + r, months);
  return Math.round((principal * r * pow) / (pow - 1));
}

function normalizeConfig(input = {}) {
  const mode = input.mode === 'target' ? 'target' : 'estimate';
  const netIncomeSen = clampInt(input.netIncomeSen, 0, MAX_SEN, 650_000);
  const jointEnabled = Boolean(input.jointEnabled);
  const coIncomeSen = jointEnabled ? clampInt(input.coIncomeSen, 0, MAX_SEN, 0) : 0;
  const age = clampInt(input.age, MIN_APPLICANT_AGE, MAX_APPLICANT_AGE, 32);
  const coAge = jointEnabled ? clampInt(input.coAge, MIN_APPLICANT_AGE, MAX_APPLICANT_AGE, 32) : age;
  // Conservative joint tenure uses the older applicant's age cap unless user sets lower tenure.
  const effectiveAgeForCap = jointEnabled ? Math.max(age, coAge) : age;
  const bnmCap = computeBnmMaxTenure(effectiveAgeForCap);
  const tenureYears = clampInt(input.tenureYears, 1, bnmCap.maxTenureYears, bnmCap.maxTenureYears);

  const carSen = clampInt(input.carSen, 0, MAX_SEN, 55_000);
  const ptptnSen = clampInt(input.ptptnSen, 0, MAX_SEN, 15_000);
  const cardSen = clampInt(input.cardSen, 0, MAX_SEN, 10_000);
  const otherSen = clampInt(input.otherSen, 0, MAX_SEN, 0);

  const interestRate = Number(clampFloat(input.interestRate, 0, 15, 4.1).toFixed(2));
  const dsrCapPct = clampInt(input.dsrCapPct, 20, 85, 70);
  const ltvPct = clampInt(input.ltvPct, 10, 100, 90);
  const targetPriceSen = clampInt(input.targetPriceSen, 0, MAX_SEN, 55_000_000);

  return {
    mode,
    netIncomeSen,
    jointEnabled,
    coIncomeSen,
    age,
    coAge,
    effectiveAgeForCap,
    bnmMaxTenureYears: bnmCap.maxTenureYears,
    cappedByAge: bnmCap.cappedByAge,
    tenureYears,
    carSen,
    ptptnSen,
    cardSen,
    otherSen,
    interestRate,
    dsrCapPct,
    ltvPct,
    targetPriceSen
  };
}

function evaluateDsr(input = {}, baseDate = new Date()) {
  const cfg = normalizeConfig(input);
  const totalIncomeSen = cfg.netIncomeSen + cfg.coIncomeSen;
  const totalCommitmentsSen = cfg.carSen + cfg.ptptnSen + cfg.cardSen + cfg.otherSen;
  const currentDsrPct = totalIncomeSen > 0 ? (totalCommitmentsSen / totalIncomeSen) * 100 : (totalCommitmentsSen > 0 ? 100 : 0);

  const maxAllowableDebtSen = Math.floor((totalIncomeSen * cfg.dsrCapPct) / 100);
  const maxInstalmentSen = Math.max(0, maxAllowableDebtSen - totalCommitmentsSen);
  const maxLoanSen = maxLoanFromInstalment(maxInstalmentSen, cfg.interestRate, cfg.tenureYears);
  const maxPropertySen = cfg.ltvPct > 0 ? Math.round((maxLoanSen * 100) / cfg.ltvPct) : maxLoanSen;
  const minDownpaymentSen = Math.max(0, maxPropertySen - maxLoanSen);

  // Target property check calculations
  const targetLoanSen = Math.round((cfg.targetPriceSen * cfg.ltvPct) / 100);
  const targetDownpaymentSen = cfg.targetPriceSen - targetLoanSen;
  const targetInstalmentSen = instalmentFromLoan(targetLoanSen, cfg.interestRate, cfg.tenureYears);
  const targetTotalDebtSen = totalCommitmentsSen + targetInstalmentSen;
  const targetDsrPct = totalIncomeSen > 0 ? (targetTotalDebtSen / totalIncomeSen) * 100 : (targetTotalDebtSen > 0 ? 100 : 0);
  const requiredIncomeSen = cfg.dsrCapPct > 0 ? Math.ceil((targetTotalDebtSen * 100) / cfg.dsrCapPct) : 0;
  const incomeGapSen = Math.max(0, requiredIncomeSen - totalIncomeSen);

  // Total interest over full tenure for the active loan scenario
  const activeLoanSen = cfg.mode === 'target' ? targetLoanSen : maxLoanSen;
  const activeInstalmentSen = cfg.mode === 'target' ? targetInstalmentSen : maxInstalmentSen;
  const totalRepaymentSen = activeInstalmentSen * cfg.tenureYears * 12;
  const totalInterestSen = Math.max(0, totalRepaymentSen - activeLoanSen);

  const tierComparison = DSR_TIERS.map(cap => {
    const capDebtSen = Math.floor((totalIncomeSen * cap) / 100);
    const capInstalmentSen = Math.max(0, capDebtSen - totalCommitmentsSen);
    const capLoanSen = maxLoanFromInstalment(capInstalmentSen, cfg.interestRate, cfg.tenureYears);
    const capPropertySen = cfg.ltvPct > 0 ? Math.round((capLoanSen * 100) / cfg.ltvPct) : capLoanSen;
    return {
      capPct: cap,
      maxAllowableDebtSen: capDebtSen,
      maxInstalmentSen: capInstalmentSen,
      maxLoanSen: capLoanSen,
      maxPropertySen: capPropertySen,
      feasible: capInstalmentSen > 0 && (cfg.mode !== 'target' || targetInstalmentSen <= capInstalmentSen)
    };
  });

  const activeDsrPct = cfg.mode === 'target' ? targetDsrPct : (totalIncomeSen > 0 ? ((totalCommitmentsSen + maxInstalmentSen) / totalIncomeSen) * 100 : 0);
  let status = 'healthy';
  if (totalIncomeSen <= 0) {
    status = 'empty';
  } else if (cfg.mode === 'target') {
    if (targetDsrPct > cfg.dsrCapPct + 0.05) status = 'exceeded';
    else if (targetDsrPct >= cfg.dsrCapPct - 5) status = 'near';
    else status = 'healthy';
  } else {
    if (maxInstalmentSen <= 0) status = 'exceeded';
    else if (currentDsrPct >= cfg.dsrCapPct - 10) status = 'near';
    else status = 'healthy';
  }

  return {
    config: cfg,
    totalIncomeSen,
    totalCommitmentsSen,
    currentDsrPct,
    maxAllowableDebtSen,
    maxInstalmentSen,
    maxLoanSen,
    maxPropertySen,
    minDownpaymentSen,
    targetLoanSen,
    targetDownpaymentSen,
    targetInstalmentSen,
    targetTotalDebtSen,
    targetDsrPct,
    requiredIncomeSen,
    incomeGapSen,
    totalRepaymentSen,
    totalInterestSen,
    activeDsrPct,
    status,
    suggestedDsrCap: suggestDsrCapByIncomeSen(totalIncomeSen),
    maturity: estimateMaturityUtc(cfg.tenureYears, baseDate),
    tierComparison
  };
}

if (typeof module !== 'undefined') {
  module.exports = {
    LAW_META,
    BNM_MAX_TENURE_YEARS,
    BNM_MAX_AGE,
    DSR_TIERS,
    LTV_PRESETS,
    toSen,
    fromSen,
    isReviewOverdue,
    computeBnmMaxTenure,
    estimateMaturityUtc,
    suggestDsrCapByIncomeSen,
    estimateNetFromGrossSen,
    maxLoanFromInstalment,
    instalmentFromLoan,
    normalizeConfig,
    evaluateDsr
  };
}
