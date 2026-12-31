/* Single-engine adapter for my-dsr-loan backed by calculator-kit.
 * Source of truth: tools/calculator-kit/descriptor.json -> calc-descriptor.js + calc-kit.js.
 * Preserves legacy CommonJS/browser exports with zero duplicated statutory math.
 */
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  } else {
    Object.assign(root, api);
  }
  root.myDsrLoanCalc = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, (root) => {
  'use strict';

  const CK = (typeof module === 'object' && module.exports)
    ? require('./calc-kit.js')
    : root.CalculatorKit;
  const DESC = (typeof module === 'object' && module.exports)
    ? require('./calc-descriptor.js')
    : root.CalculatorDescriptor;

  if (!CK || !DESC) {
    throw new Error('my-dsr-loan: calc-kit.js and calc-descriptor.js must be loaded before calc.js');
  }

  const engine = CK.createCalculatorEngine(DESC);
  const DEFAULT_EVAL_DATE = '2026-06-01';

  const LAW_META = Object.freeze({
    region: DESC.LAW_META.region,
    jurisdiction: DESC.LAW_META.jurisdiction,
    taxYear: String(DESC.LAW_META.taxYear),
    effectiveFrom: DESC.LAW_META.effectiveFrom,
    effectiveTo: DESC.LAW_META.effectiveTo,
    reviewDue: DESC.LAW_META.reviewDue,
    authority: DESC.LAW_META.authority,
    officialUrl: DESC.LAW_META.officialUrl,
    timeZone: DESC.LAW_META.timeZone
  });

  const BNM_MAX_TENURE_YEARS = 35;
  const BNM_MAX_AGE = 70;
  const MIN_APPLICANT_AGE = 18;
  const MAX_APPLICANT_AGE = 69;
  const MAX_RM = 100_000_000;
  const MAX_SEN = MAX_RM * 100;
  const DSR_TIERS = Object.freeze([60, 65, 70]);
  const LTV_PRESETS = Object.freeze([90, 70, 100]);

  const STORAGE_KEYS = Object.freeze({
    legacyV1: 'my-dsr-loan.state.v1',
    stateV2: 'my-dsr-loan.state.v2',
    mirrorV2: 'my-dsr-loan.mirror.v2',
    lang: 'my-dsr-loan.language'
  });

  const INPUT_BY_ID = new Map(DESC.inputs.map(spec => [spec.id, spec]));
  const PUBLIC_SHARE_KEYS = new Set(['v', ...DESC.privacy.shareFields]);
  const LEGACY_SHARE_KEYS = new Set([
    'm', 'inc', 'j', 'co', 'cage', 'age', 'car', 'pt', 'cc', 'oth', 'r', 'yr', 'cap', 'ltv', 'tp'
  ]);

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

  function senToDecimalStr(senVal) {
    return CK.formatMinorToDecimalString(BigInt(Math.round(Number(senVal) || 0)), 2, '.');
  }

  function bpsToDecimalStr(bpsVal) {
    return CK.formatMinorToDecimalString(BigInt(Math.round(Number(bpsVal) || 0)), 2, '.');
  }

  function toSafeNum(v) {
    return typeof v === 'bigint' ? CK.toSafeIntegerOrThrow(v) : Number(v);
  }

  function isReviewOverdue(now = new Date()) {
    const due = CK.parseStrictIsoDate(LAW_META.reviewDue);
    if (due.status !== 'ok') return false;
    const d = now instanceof Date ? now : new Date(now);
    const todayIso = d.toISOString().slice(0, 10);
    const today = CK.parseStrictIsoDate(todayIso);
    if (today.status !== 'ok') return false;
    return today.value.dayIndex > due.value.dayIndex;
  }

  function checkReviewDueLocal(now = new Date()) {
    return CK.checkLawReviewDue(LAW_META, now);
  }

  function estimateMaturityUtc(tenureYears, baseDate = new Date()) {
    const years = clampInt(tenureYears, 1, BNM_MAX_TENURE_YEARS, 35);
    const d = baseDate instanceof Date ? baseDate : new Date(baseDate);
    const y = d.getUTCFullYear() + years;
    const m = d.getUTCMonth();
    const day = d.getUTCDate();
    const lastDayOfMonth = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    const clampedDay = Math.min(day, lastDayOfMonth);
    const out = new Date(Date.UTC(y, m, clampedDay));
    return {
      year: out.getUTCFullYear(),
      month: out.getUTCMonth() + 1,
      day: out.getUTCDate(),
      iso: out.toISOString().slice(0, 10)
    };
  }

  function mapEngineOutputs(res, rawEcho, baseDate) {
    const o = res.snapshot.outputs;
    const bnmMaxTenureYears = toSafeNum(o.bnmMaxTenureYears);
    const effectiveTenureYears = toSafeNum(o.effectiveTenureYears);
    const effectiveAgeForCap = toSafeNum(o.effectiveAgeForCap);
    const cappedByAge = Boolean(o.cappedByAge);
    const totalIncomeSen = toSafeNum(o.totalIncomeSen);
    const totalCommitmentsSen = toSafeNum(o.totalCommitmentsSen);
    const currentDsrPct = toSafeNum(o.currentDsrBps) / 100;
    const targetDsrPct = toSafeNum(o.targetDsrBps) / 100;
    const activeDsrPct = toSafeNum(o.activeDsrBps) / 100;

    const cfg = {
      mode: rawEcho.mode,
      netIncomeSen: rawEcho.netIncomeSen,
      jointEnabled: rawEcho.jointEnabled,
      coIncomeSen: rawEcho.jointEnabled ? rawEcho.coIncomeSen : 0,
      age: rawEcho.age,
      coAge: rawEcho.jointEnabled ? rawEcho.coAge : rawEcho.age,
      effectiveAgeForCap,
      bnmMaxTenureYears,
      cappedByAge,
      tenureYears: effectiveTenureYears,
      carSen: rawEcho.carSen,
      ptptnSen: rawEcho.ptptnSen,
      cardSen: rawEcho.cardSen,
      otherSen: rawEcho.otherSen,
      interestRate: rawEcho.interestRate,
      dsrCapPct: rawEcho.dsrCapPct,
      ltvPct: rawEcho.ltvPct,
      targetPriceSen: rawEcho.targetPriceSen
    };

    const tierComparison = [
      {
        capPct: 60,
        maxAllowableDebtSen: toSafeNum(o.tier60MaxAllowableDebtSen),
        maxInstalmentSen: toSafeNum(o.tier60MaxInstalmentSen),
        maxLoanSen: toSafeNum(o.tier60MaxLoanSen),
        maxPropertySen: toSafeNum(o.tier60MaxPropertySen),
        feasible: Boolean(o.tier60Feasible)
      },
      {
        capPct: 65,
        maxAllowableDebtSen: toSafeNum(o.tier65MaxAllowableDebtSen),
        maxInstalmentSen: toSafeNum(o.tier65MaxInstalmentSen),
        maxLoanSen: toSafeNum(o.tier65MaxLoanSen),
        maxPropertySen: toSafeNum(o.tier65MaxPropertySen),
        feasible: Boolean(o.tier65Feasible)
      },
      {
        capPct: 70,
        maxAllowableDebtSen: toSafeNum(o.tier70MaxAllowableDebtSen),
        maxInstalmentSen: toSafeNum(o.tier70MaxInstalmentSen),
        maxLoanSen: toSafeNum(o.tier70MaxLoanSen),
        maxPropertySen: toSafeNum(o.tier70MaxPropertySen),
        feasible: Boolean(o.tier70Feasible)
      }
    ];

    return {
      ok: true,
      config: cfg,
      totalIncomeSen,
      totalCommitmentsSen,
      currentDsrPct,
      maxAllowableDebtSen: toSafeNum(o.maxAllowableDebtSen),
      maxInstalmentSen: toSafeNum(o.maxInstalmentSen),
      maxLoanSen: toSafeNum(o.maxLoanSen),
      maxPropertySen: toSafeNum(o.maxPropertySen),
      minDownpaymentSen: toSafeNum(o.minDownpaymentSen),
      targetLoanSen: toSafeNum(o.targetLoanSen),
      targetDownpaymentSen: toSafeNum(o.targetDownpaymentSen),
      targetInstalmentSen: toSafeNum(o.targetInstalmentSen),
      targetTotalDebtSen: toSafeNum(o.targetTotalDebtSen),
      targetDsrPct,
      requiredIncomeSen: toSafeNum(o.requiredIncomeSen),
      incomeGapSen: toSafeNum(o.incomeGapSen),
      withinLimit: Boolean(o.withinLimit),
      totalRepaymentSen: toSafeNum(o.totalRepaymentSen),
      totalInterestSen: toSafeNum(o.totalInterestSen),
      activeDsrPct,
      status: String(o.status),
      suggestedDsrCap: toSafeNum(o.suggestedDsrCap),
      maturity: estimateMaturityUtc(effectiveTenureYears, baseDate),
      tierComparison,
      grossEstimate: {
        epfSen: toSafeNum(o.grossEpfSen),
        socsoSen: toSafeNum(o.grossSocsoSen),
        eisSen: toSafeNum(o.grossEisSen),
        taxSen: toSafeNum(o.grossTaxSen),
        totalDeductionsSen: toSafeNum(o.grossTotalDeductionsSen),
        netSen: toSafeNum(o.grossNetSen)
      },
      snapshot: res.snapshot,
      ruleSetId: res.ruleSetId,
      evaluationDate: res.evaluationDate,
      reviewNotice: res.reviewNotice
    };
  }

  function evaluateDsrStrict(rawInput = {}, baseDate = new Date(), options = {}) {
    const evalDate = options.evaluationDate !== undefined ? options.evaluationDate : DEFAULT_EVAL_DATE;
    const jointEnabled = rawInput.jointEnabled === true || rawInput.jointEnabled === 'true';
    const engineInput = {
      mode: String(rawInput.mode ?? 'estimate'),
      netIncome: String(rawInput.netIncome ?? ''),
      jointEnabled,
      coIncome: jointEnabled ? String(rawInput.coIncome ?? '') : '0',
      age: String(rawInput.age ?? ''),
      coAge: jointEnabled ? String(rawInput.coAge ?? '') : String(rawInput.age ?? '31'),
      carLoan: String(rawInput.carLoan ?? ''),
      ptptnLoan: String(rawInput.ptptnLoan ?? ''),
      cardMin: String(rawInput.cardMin ?? ''),
      otherLoan: String(rawInput.otherLoan ?? ''),
      interestRate: String(rawInput.interestRate ?? ''),
      tenureYears: String(rawInput.tenureYears ?? ''),
      dsrCapPct: String(rawInput.dsrCapPct ?? ''),
      ltvPct: String(rawInput.ltvPct ?? ''),
      targetPrice: String(rawInput.targetPrice ?? '550000')
    };

    const res = engine.evaluate(engineInput, { evaluationDate: evalDate, now: baseDate });
    if (!res.actionsAllowed) {
      return {
        ok: false,
        status: res.status,
        errorField: res.errorField,
        reason: res.reason,
        actionsAllowed: false,
        snapshot: null
      };
    }

    const parseMoneyMinor = id => {
      const p = CK.parseFieldInput(INPUT_BY_ID.get(id), engineInput[id], DESC.format);
      return p.status === 'ok' ? toSafeNum(p.value) : 0;
    };
    const parseIntVal = id => {
      const p = CK.parseFieldInput(INPUT_BY_ID.get(id), engineInput[id], DESC.format);
      return p.status === 'ok' ? toSafeNum(p.value) : 0;
    };
    const rateParsed = CK.parseFieldInput(INPUT_BY_ID.get('interestRate'), engineInput.interestRate, DESC.format);

    return mapEngineOutputs(res, {
      mode: engineInput.mode,
      netIncomeSen: parseMoneyMinor('netIncome'),
      jointEnabled,
      coIncomeSen: parseMoneyMinor('coIncome'),
      age: parseIntVal('age'),
      coAge: parseIntVal('coAge'),
      carSen: parseMoneyMinor('carLoan'),
      ptptnSen: parseMoneyMinor('ptptnLoan'),
      cardSen: parseMoneyMinor('cardMin'),
      otherSen: parseMoneyMinor('otherLoan'),
      interestRate: rateParsed.status === 'ok' ? toSafeNum(rateParsed.value) / 100 : 0,
      dsrCapPct: parseIntVal('dsrCapPct'),
      ltvPct: parseIntVal('ltvPct'),
      targetPriceSen: parseMoneyMinor('targetPrice')
    }, baseDate);
  }

  function evaluateGrossStrict(raw = {}) {
    const gSpec = INPUT_BY_ID.get('grossSalary');
    const eSpec = INPUT_BY_ID.get('epfRatePct');
    const pSpec = INPUT_BY_ID.get('pcbRatePct');
    const aSpec = INPUT_BY_ID.get('age');

    const gStr = String(raw.grossSalary ?? '').trim();
    const eStr = String(raw.epfRatePct ?? '').trim();
    const pStr = String(raw.pcbRatePct ?? '').trim();
    const aStr = String(raw.age ?? '32').trim();

    const gP = CK.parseFieldInput({ ...gSpec, required: true }, gStr, DESC.format);
    if (gP.status !== 'ok') return { ok: false, errorField: 'grossSalary', reason: gP.reason };
    const eP = CK.parseFieldInput({ ...eSpec, required: true }, eStr, DESC.format);
    if (eP.status !== 'ok') return { ok: false, errorField: 'epfRatePct', reason: eP.reason };
    const pP = CK.parseFieldInput({ ...pSpec, required: true }, pStr, DESC.format);
    if (pP.status !== 'ok') return { ok: false, errorField: 'pcbRatePct', reason: pP.reason };
    const aP = CK.parseFieldInput(aSpec, aStr, DESC.format);
    const effAgeStr = aP.status === 'ok' ? aStr : '32';

    const res = engine.evaluate({
      grossSalary: gStr,
      epfRatePct: eStr,
      pcbRatePct: pStr,
      age: effAgeStr
    }, { evaluationDate: DEFAULT_EVAL_DATE });
    if (!res.actionsAllowed) {
      return { ok: false, errorField: res.errorField, reason: res.reason };
    }
    const o = res.snapshot.outputs;
    return {
      ok: true,
      grossSen: toSafeNum(gP.value),
      epfSen: toSafeNum(o.grossEpfSen),
      socsoSen: toSafeNum(o.grossSocsoSen),
      eisSen: toSafeNum(o.grossEisSen),
      taxSen: toSafeNum(o.grossTaxSen),
      totalDeductionsSen: toSafeNum(o.grossTotalDeductionsSen),
      netSen: toSafeNum(o.grossNetSen)
    };
  }

  // Legacy-compatible API wrappers routed strictly through calculator-kit engine.
  function normalizeConfig(input = {}) {
    const mode = input.mode === 'target' ? 'target' : 'estimate';
    const netIncomeSen = clampInt(input.netIncomeSen, 0, MAX_SEN, 650_000);
    const jointEnabled = Boolean(input.jointEnabled);
    const coIncomeSen = jointEnabled ? clampInt(input.coIncomeSen, 0, MAX_SEN, 0) : 0;
    const rawAge = input.age === undefined ? 32 : Number(input.age);
    const age = Number.isFinite(rawAge) ? Math.round(rawAge) : 32;
    const rawCoAge = jointEnabled ? (input.coAge === undefined ? 32 : Number(input.coAge)) : age;
    const coAge = Number.isFinite(rawCoAge) ? Math.round(rawCoAge) : age;
    const carSen = clampInt(input.carSen, 0, MAX_SEN, 55_000);
    const ptptnSen = clampInt(input.ptptnSen, 0, MAX_SEN, 15_000);
    const cardSen = clampInt(input.cardSen, 0, MAX_SEN, 10_000);
    const otherSen = clampInt(input.otherSen, 0, MAX_SEN, 0);
    const interestRate = Number(clampFloat(input.interestRate, 0, 15, 4.1).toFixed(2));
    const dsrCapPct = clampInt(input.dsrCapPct, 20, 85, 70);
    const ltvPct = clampInt(input.ltvPct, 10, 100, 90);
    const targetPriceSen = clampInt(input.targetPriceSen, 0, MAX_SEN, 55_000_000);

    const effAge = jointEnabled ? Math.max(age, coAge) : age;
    const capInfo = computeBnmMaxTenure(effAge);
    const tenureYears = capInfo.maxTenureYears > 0
      ? clampInt(input.tenureYears, 1, capInfo.maxTenureYears, capInfo.maxTenureYears)
      : 0;

    return {
      mode,
      netIncomeSen,
      jointEnabled,
      coIncomeSen,
      age,
      coAge,
      effectiveAgeForCap: effAge,
      bnmMaxTenureYears: capInfo.maxTenureYears,
      cappedByAge: capInfo.cappedByAge,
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

  function computeBnmMaxTenure(ageInput) {
    const raw = Number(ageInput);
    if (!Number.isFinite(raw) || !Number.isInteger(raw)) {
      return { age: ageInput, maxTenureYears: 0, cappedByAge: true, eligible: false };
    }
    const res = engine.evaluate({ age: String(raw), jointEnabled: false }, { evaluationDate: DEFAULT_EVAL_DATE });
    if (!res.actionsAllowed) {
      return { age: raw, maxTenureYears: 0, cappedByAge: true, eligible: false };
    }
    return {
      age: raw,
      maxTenureYears: toSafeNum(res.snapshot.outputs.bnmMaxTenureYears),
      cappedByAge: Boolean(res.snapshot.outputs.cappedByAge)
    };
  }

  function suggestDsrCapByIncomeSen(totalNetIncomeSen) {
    const sen = clampInt(totalNetIncomeSen, 0, MAX_SEN, 0);
    const res = engine.evaluate({ netIncome: senToDecimalStr(sen) }, { evaluationDate: DEFAULT_EVAL_DATE });
    return res.actionsAllowed ? toSafeNum(res.snapshot.outputs.suggestedDsrCap) : 60;
  }

  function estimateNetFromGrossSen(grossSenInput, ageInput = 32, epfRatePct = 11, extraTaxPct = 0) {
    const grossSen = clampInt(grossSenInput, 0, MAX_SEN, 0);
    const age = clampInt(ageInput, MIN_APPLICANT_AGE, MAX_APPLICANT_AGE, 32);
    const epfBps = Math.round(clampFloat(epfRatePct, 0, 20, age >= 60 ? 5.5 : 11) * 100);
    const pcbBps = Math.round(clampFloat(extraTaxPct, 0, 35, 0) * 100);
    const res = engine.evaluate({
      grossSalary: senToDecimalStr(grossSen),
      age: String(age),
      epfRatePct: bpsToDecimalStr(epfBps),
      pcbRatePct: bpsToDecimalStr(pcbBps)
    }, { evaluationDate: DEFAULT_EVAL_DATE });
    const o = res.snapshot.outputs;
    return {
      grossSen,
      epfSen: toSafeNum(o.grossEpfSen),
      socsoSen: toSafeNum(o.grossSocsoSen),
      eisSen: toSafeNum(o.grossEisSen),
      taxSen: toSafeNum(o.grossTaxSen),
      totalDeductionsSen: toSafeNum(o.grossTotalDeductionsSen),
      netSen: toSafeNum(o.grossNetSen)
    };
  }

  function maxLoanFromInstalment(instalmentSen, annualRatePct, tenureYears) {
    const pmt = Math.max(0, Math.round(Number(instalmentSen) || 0));
    if (pmt <= 0) return 0;
    const years = clampInt(tenureYears, 1, BNM_MAX_TENURE_YEARS, 35);
    const rateBps = Math.round(clampFloat(annualRatePct, 0, 25, 4.1) * 100);
    const clampedRateBps = Math.min(1500, Math.max(0, rateBps));
    if (pmt >= MAX_SEN) return MAX_SEN;
    // Choose DSR cap 100% equivalent? dsrCapPct max is 85, so for pmt > 8.5B sen return MAX_SEN (11+ mo always > MAX_SEN).
    if (pmt > 8_500_000_000) return MAX_SEN;
    const neededIncomeSen = Math.ceil((pmt * 100) / 85);
    const effPmtCheck = Math.floor((neededIncomeSen * 85) / 100);
    const res = engine.evaluate({
      mode: 'estimate',
      netIncome: senToDecimalStr(neededIncomeSen),
      jointEnabled: false,
      age: '32',
      carLoan: senToDecimalStr(Math.max(0, effPmtCheck - pmt)),
      ptptnLoan: '0',
      cardMin: '0',
      otherLoan: '0',
      interestRate: bpsToDecimalStr(clampedRateBps),
      tenureYears: String(years),
      dsrCapPct: '85',
      ltvPct: '100'
    }, { evaluationDate: DEFAULT_EVAL_DATE });
    return res.actionsAllowed ? toSafeNum(res.snapshot.outputs.maxLoanSen) : 0;
  }

  function instalmentFromLoan(loanSen, annualRatePct, tenureYears) {
    const principal = Math.min(MAX_SEN, Math.max(0, Math.round(Number(loanSen) || 0)));
    if (principal <= 0) return 0;
    const years = clampInt(tenureYears, 1, BNM_MAX_TENURE_YEARS, 35);
    const rateBps = Math.min(1500, Math.max(0, Math.round(clampFloat(annualRatePct, 0, 25, 4.1) * 100)));
    const res = engine.evaluate({
      mode: 'target',
      netIncome: '10000',
      jointEnabled: false,
      age: '32',
      carLoan: '0',
      ptptnLoan: '0',
      cardMin: '0',
      otherLoan: '0',
      interestRate: bpsToDecimalStr(rateBps),
      tenureYears: String(years),
      dsrCapPct: '70',
      ltvPct: '100',
      targetPrice: senToDecimalStr(principal)
    }, { evaluationDate: DEFAULT_EVAL_DATE });
    return res.actionsAllowed ? toSafeNum(res.snapshot.outputs.targetInstalmentSen) : 0;
  }

  function evaluateDsr(input = {}, baseDate = new Date()) {
    const cfg = normalizeConfig(input);
    const res = evaluateDsrStrict({
      mode: cfg.mode,
      netIncome: senToDecimalStr(cfg.netIncomeSen),
      jointEnabled: cfg.jointEnabled,
      coIncome: senToDecimalStr(cfg.coIncomeSen),
      age: String(cfg.age),
      coAge: String(cfg.coAge),
      carLoan: senToDecimalStr(cfg.carSen),
      ptptnLoan: senToDecimalStr(cfg.ptptnSen),
      cardMin: senToDecimalStr(cfg.cardSen),
      otherLoan: senToDecimalStr(cfg.otherSen),
      interestRate: bpsToDecimalStr(Math.round(cfg.interestRate * 100)),
      tenureYears: String(Math.max(1, Math.min(BNM_MAX_TENURE_YEARS, clampInt(input.tenureYears, 1, BNM_MAX_TENURE_YEARS, cfg.bnmMaxTenureYears || 35)))),
      dsrCapPct: String(cfg.dsrCapPct),
      ltvPct: String(cfg.ltvPct),
      targetPrice: senToDecimalStr(cfg.targetPriceSen)
    }, baseDate);

    if (!res.ok) {
      return {
        ok: false,
        config: cfg,
        status: 'invalid',
        errorField: res.errorField,
        reason: res.reason,
        totalIncomeSen: cfg.netIncomeSen + cfg.coIncomeSen,
        totalCommitmentsSen: cfg.carSen + cfg.ptptnSen + cfg.cardSen + cfg.otherSen,
        maxAllowableDebtSen: 0,
        maxInstalmentSen: 0,
        maxLoanSen: 0,
        maxPropertySen: 0,
        minDownpaymentSen: 0,
        targetLoanSen: 0,
        targetDownpaymentSen: 0,
        targetInstalmentSen: 0,
        targetTotalDebtSen: 0,
        targetDsrPct: 0,
        requiredIncomeSen: 0,
        incomeGapSen: 0,
        withinLimit: false,
        totalRepaymentSen: 0,
        totalInterestSen: 0,
        activeDsrPct: 0,
        currentDsrPct: 0,
        suggestedDsrCap: suggestDsrCapByIncomeSen(cfg.netIncomeSen + cfg.coIncomeSen),
        maturity: null,
        tierComparison: [],
        snapshot: null
      };
    }
    return res;
  }

  function isValidStateV2(candidate) {
    if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) return false;
    if (candidate.schemaVersion !== 2) return false;
    const d = candidate.data;
    if (!d || typeof d !== 'object' || Array.isArray(d)) return false;
    if (!['estimate', 'target'].includes(d.mode)) return false;
    const check = evaluateDsrStrict({
      mode: d.mode,
      netIncome: String(d.netIncomeRm ?? ''),
      jointEnabled: Boolean(d.jointEnabled),
      coIncome: String(d.coIncomeRm ?? '0'),
      age: String(d.age ?? ''),
      coAge: String(d.coAge ?? '31'),
      carLoan: String(d.carRm ?? '0'),
      ptptnLoan: String(d.ptptnRm ?? '0'),
      cardMin: String(d.cardRm ?? '0'),
      otherLoan: String(d.otherRm ?? '0'),
      interestRate: String(d.interestRate ?? ''),
      tenureYears: String(d.tenureYears ?? ''),
      dsrCapPct: String(d.dsrCapPct ?? ''),
      ltvPct: String(d.ltvPct ?? ''),
      targetPrice: String(d.targetPriceRm ?? '550000')
    });
    return check.ok === true;
  }

  function stateV1ToV2(v1) {
    if (!v1 || typeof v1 !== 'object' || Array.isArray(v1)) {
      throw new Error('invalid-v1-state');
    }
    return {
      schemaVersion: 2,
      revision: 1,
      data: {
        mode: v1.mode === 'target' ? 'target' : 'estimate',
        netIncomeRm: Number.isFinite(Number(v1.netIncomeRm)) ? Number(v1.netIncomeRm) : 6500,
        jointEnabled: Boolean(v1.jointEnabled),
        coIncomeRm: Number.isFinite(Number(v1.coIncomeRm)) ? Number(v1.coIncomeRm) : 0,
        age: Number.isFinite(Number(v1.age)) ? Number(v1.age) : 32,
        coAge: Number.isFinite(Number(v1.coAge)) ? Number(v1.coAge) : 31,
        carRm: Number.isFinite(Number(v1.carRm)) ? Number(v1.carRm) : 0,
        ptptnRm: Number.isFinite(Number(v1.ptptnRm)) ? Number(v1.ptptnRm) : 0,
        cardRm: Number.isFinite(Number(v1.cardRm)) ? Number(v1.cardRm) : 0,
        otherRm: Number.isFinite(Number(v1.otherRm)) ? Number(v1.otherRm) : 0,
        interestRate: Number.isFinite(Number(v1.interestRate)) ? Number(v1.interestRate) : 4.1,
        tenureYears: Number.isFinite(Number(v1.tenureYears)) ? Number(v1.tenureYears) : 35,
        dsrCapPct: Number.isFinite(Number(v1.dsrCapPct)) ? Number(v1.dsrCapPct) : 70,
        ltvPct: Number.isFinite(Number(v1.ltvPct)) ? Number(v1.ltvPct) : 90,
        targetPriceRm: Number.isFinite(Number(v1.targetPriceRm)) ? Number(v1.targetPriceRm) : 550000
      }
    };
  }

  function parseScenarioHashStrict(rawHash) {
    if (!rawHash || rawHash === '#') return { status: 'empty', kind: null, statePatch: null };
    const stripped = rawHash.startsWith('#') ? rawHash.slice(1) : rawHash;
    if (stripped.startsWith('?')) return { status: 'invalid', kind: null, reason: 'leading-question-mark' };
    const isV1Public = /(?:^|&)v=1(?:&|$)/.test(stripped);
    if (isV1Public) {
      const parsed = CK.parseStrictScenarioHash(rawHash, PUBLIC_SHARE_KEYS);
      if (parsed.status !== 'valid') return { status: 'invalid', kind: 'public', reason: parsed.reason };
      const p = parsed.params;
      if (p.v !== '1') return { status: 'invalid', kind: 'public', reason: 'unsupported-hash-version' };
      const patch = {};
      if (p.mode !== undefined) {
        if (!['estimate', 'target'].includes(p.mode)) return { status: 'invalid', kind: 'public', reason: 'invalid-mode' };
        patch.mode = p.mode;
      }
      for (const [hKey, sKey, specId] of [
        ['interestRate', 'interestRate', 'interestRate'],
        ['tenureYears', 'tenureYears', 'tenureYears'],
        ['dsrCapPct', 'dsrCapPct', 'dsrCapPct'],
        ['ltvPct', 'ltvPct', 'ltvPct']
      ]) {
        if (p[hKey] !== undefined) {
          const check = CK.parseFieldInput(INPUT_BY_ID.get(specId), p[hKey], DESC.format);
          if (check.status !== 'ok') return { status: 'invalid', kind: 'public', reason: `invalid-${hKey}` };
          patch[sKey] = Number(p[hKey]);
        }
      }
      return { status: 'valid', kind: 'public', statePatch: patch };
    }

    const legacy = CK.parseStrictScenarioHash(rawHash, LEGACY_SHARE_KEYS);
    if (legacy.status !== 'valid' || legacy.params.inc === undefined) {
      return { status: 'invalid', kind: 'legacy', reason: legacy.reason || 'missing-inc' };
    }
    const p = legacy.params;
    if (p.m !== undefined && !['estimate', 'target'].includes(p.m)) {
      return { status: 'invalid', kind: 'legacy', reason: 'invalid-m' };
    }
    const rawCandidate = {
      mode: p.m === 'target' ? 'target' : 'estimate',
      netIncome: p.inc,
      jointEnabled: p.j === '1',
      coIncome: p.j === '1' ? (p.co ?? '0') : '0',
      age: p.age ?? '32',
      coAge: p.j === '1' ? (p.cage ?? '31') : (p.age ?? '32'),
      carLoan: p.car ?? '0',
      ptptnLoan: p.pt ?? '0',
      cardMin: p.cc ?? '0',
      otherLoan: p.oth ?? '0',
      interestRate: p.r ?? '4.10',
      tenureYears: p.yr ?? '35',
      dsrCapPct: p.cap ?? '70',
      ltvPct: p.ltv ?? '90',
      targetPrice: p.tp ?? '550000'
    };
    const check = evaluateDsrStrict(rawCandidate);
    if (!check.ok) return { status: 'invalid', kind: 'legacy', reason: check.errorField || check.reason };
    return {
      status: 'valid',
      kind: 'legacy',
      statePatch: {
        mode: rawCandidate.mode,
        netIncomeRm: Number(rawCandidate.netIncome),
        jointEnabled: rawCandidate.jointEnabled,
        coIncomeRm: Number(rawCandidate.coIncome),
        age: Number(rawCandidate.age),
        coAge: Number(rawCandidate.coAge),
        carRm: Number(rawCandidate.carLoan),
        ptptnRm: Number(rawCandidate.ptptnLoan),
        cardRm: Number(rawCandidate.cardMin),
        otherRm: Number(rawCandidate.otherLoan),
        interestRate: Number(rawCandidate.interestRate),
        tenureYears: check.config.tenureYears,
        dsrCapPct: Number(rawCandidate.dsrCapPct),
        ltvPct: Number(rawCandidate.ltvPct),
        targetPriceRm: Number(rawCandidate.targetPrice)
      }
    };
  }

  return Object.freeze({
    LAW_META,
    DEFAULT_EVAL_DATE,
    STORAGE_KEYS,
    BNM_MAX_TENURE_YEARS,
    BNM_MAX_AGE,
    MIN_APPLICANT_AGE,
    MAX_APPLICANT_AGE,
    DSR_TIERS,
    LTV_PRESETS,
    toSen,
    fromSen,
    isReviewOverdue,
    checkReviewDueLocal,
    computeBnmMaxTenure,
    estimateMaturityUtc,
    suggestDsrCapByIncomeSen,
    estimateNetFromGrossSen,
    maxLoanFromInstalment,
    instalmentFromLoan,
    normalizeConfig,
    evaluateDsr,
    evaluateDsrStrict,
    evaluateGrossStrict,
    isValidStateV2,
    stateV1ToV2,
    parseScenarioHashStrict
  });
});
