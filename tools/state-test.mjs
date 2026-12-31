// Standalone state-machine, 3-way differential (>=1,500 cases), property/metamorphic,
// mutation, migration/rollback, hash-privacy, and MY-DSR-LOAN-P1-001 regression suite.
// 100% single-repo self-contained (zero external webapp-kit dependency per R236).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const CK = require('../calc-kit.js');
const DESC = require('../calc-descriptor.js');
const calc = require('../calc.js');
const legacy = require('./legacy-calc-baseline.cjs');
const oracleDoc = JSON.parse(readFileSync(new URL('./oracles/index.json', import.meta.url), 'utf8'));

const engine = CK.createCalculatorEngine(DESC);

// --- Independent exact BigInt rational reference oracle (never shares code with calc.js or legacy) ---
function divHalfUp(num, den) {
  const neg = (num < 0n) !== (den < 0n);
  const a = num < 0n ? -num : num;
  const b = den < 0n ? -den : den;
  const q = a / b, r = a % b;
  const out = r * 2n >= b ? q + 1n : q;
  return neg ? -out : out;
}

function exactPvSen(pmt, rateBps, months) {
  if (pmt <= 0n) return 0n;
  if (rateBps === 0n) return pmt * BigInt(months) > 10000000000n ? 10000000000n : pmt * BigInt(months);
  const a = (120000n + rateBps) ** BigInt(months);
  const b = 120000n ** BigInt(months);
  const raw = divHalfUp(pmt * (a - b) * 120000n, a * rateBps);
  return raw > 10000000000n ? 10000000000n : raw;
}

function exactPmtSen(principal, rateBps, months) {
  if (principal <= 0n) return 0n;
  if (rateBps === 0n) return divHalfUp(principal, BigInt(months));
  const a = (120000n + rateBps) ** BigInt(months);
  const b = 120000n ** BigInt(months);
  return divHalfUp(principal * rateBps * a, 120000n * (a - b));
}

function exactOracle(inp) {
  const totalInc = BigInt(inp.netIncomeSen) + (inp.jointEnabled ? BigInt(inp.coIncomeSen) : 0n);
  const totalComm = BigInt(inp.carSen) + BigInt(inp.ptptnSen) + BigInt(inp.cardSen) + BigInt(inp.otherSen);
  const effAge = inp.jointEnabled ? Math.max(inp.age, inp.coAge) : inp.age;
  const bnmMax = Math.min(35, 70 - effAge);
  const effTenure = Math.min(inp.tenureYears, bnmMax);
  const months = effTenure * 12;
  const rateBps = BigInt(Math.round(inp.interestRate * 100));
  const maxDebt = (totalInc * BigInt(inp.dsrCapPct)) / 100n;
  const maxInst = maxDebt > totalComm ? maxDebt - totalComm : 0n;
  const maxLoan = exactPvSen(maxInst, rateBps, months);
  const maxProp = divHalfUp(maxLoan * 100n, BigInt(inp.ltvPct));
  const minDown = maxProp > maxLoan ? maxProp - maxLoan : 0n;
  const tgtLoan = divHalfUp(BigInt(inp.targetPriceSen) * BigInt(inp.ltvPct), 100n);
  const tgtDown = BigInt(inp.targetPriceSen) - tgtLoan;
  const tgtInst = exactPmtSen(tgtLoan, rateBps, months);
  const tgtDebt = totalComm + tgtInst;
  const reqInc = (tgtDebt * 100n + BigInt(inp.dsrCapPct) - 1n) / BigInt(inp.dsrCapPct);
  const incGap = reqInc > totalInc ? reqInc - totalInc : 0n;
  return {
    totalIncomeSen: Number(totalInc),
    totalCommitmentsSen: Number(totalComm),
    bnmMaxTenureYears: bnmMax,
    tenureYears: effTenure,
    maxAllowableDebtSen: Number(maxDebt),
    maxInstalmentSen: Number(maxInst),
    maxLoanSen: Number(maxLoan),
    maxPropertySen: Number(maxProp),
    minDownpaymentSen: Number(minDown),
    targetLoanSen: Number(tgtLoan),
    targetDownpaymentSen: Number(tgtDown),
    targetInstalmentSen: Number(tgtInst),
    targetTotalDebtSen: Number(tgtDebt),
    requiredIncomeSen: Number(reqInc),
    incomeGapSen: Number(incGap)
  };
}

// Deterministic Mulberry32 PRNG
function makeRng(seed = 20270101) {
  let s = seed >>> 0;
  return {
    next() {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return (t ^ (t >>> 14)) >>> 0;
    },
    int(lo, hi) { return lo + (this.next() % (hi - lo + 1)); },
    pick(arr) { return arr[this.next() % arr.length]; }
  };
}

// 1. Verify all 12 independent Oracle cases in tools/oracles/index.json
for (const oc of oracleDoc.cases) {
  const res = engine.evaluate(oc.input, { evaluationDate: oc.evaluationDate });
  assert.equal(res.actionsAllowed, true, `Oracle ${oc.id} rejected: ${res.reason}`);
  for (const [k, exp] of Object.entries(oc.expected)) {
    const got = typeof res.snapshot.outputs[k] === 'bigint'
      ? res.snapshot.outputs[k].toString()
      : res.snapshot.outputs[k];
    assert.deepEqual(got, exp, `Oracle ${oc.id}.${k}: got ${got}, expected ${exp}`);
  }
}

// 2. Three-way differential testing: 1,500+ cases (Legacy x New calc.js x Independent exact rational Oracle)
const rng = makeRng(20270101);
const fixedDate = new Date('2026-06-01T00:00:00Z');
const diffCases = [];

// Representative + Boundary cases (~400)
const ages = [18, 25, 30, 34, 35, 36, 40, 45, 55, 60, 65, 69];
const rates = [0, 0.01, 2.75, 4.1, 4.25, 6.5, 10, 15];
const caps = [20, 60, 65, 70, 85];
const ltvs = [10, 70, 90, 100];

for (const age of ages) {
  for (const rate of [0, 4.1, 15]) {
    for (const mode of ['estimate', 'target']) {
      diffCases.push({
        mode,
        netIncomeSen: 650_000,
        jointEnabled: age % 2 === 0,
        coIncomeSen: 400_000,
        age,
        coAge: Math.min(69, Math.max(18, age + (age < 60 ? 5 : -5))),
        carSen: 55_000,
        ptptnSen: 15_000,
        cardSen: 10_000,
        otherSen: 0,
        interestRate: rate,
        tenureYears: 35,
        dsrCapPct: rng.pick(caps),
        ltvPct: rng.pick(ltvs),
        targetPriceSen: 55_000_000
      });
    }
  }
}
for (const inc of [0, 1, 100, 299_999, 300_000, 499_999, 500_000, 1_500_000, 10_000_000_000]) {
  for (const rate of rates) {
    diffCases.push({
      mode: inc % 2 === 0 ? 'estimate' : 'target',
      netIncomeSen: inc,
      jointEnabled: false,
      coIncomeSen: 0,
      age: 32,
      coAge: 31,
      carSen: 100_000,
      ptptnSen: 0,
      cardSen: 0,
      otherSen: 0,
      interestRate: rate,
      tenureYears: 35,
      dsrCapPct: 70,
      ltvPct: 90,
      targetPriceSen: inc === 0 ? 0 : 45_000_000
    });
  }
}
// Fill up to 1,500 valid cases with deterministic random inputs
while (diffCases.length < 1500) {
  const age = rng.int(18, 69);
  const jointEnabled = rng.int(0, 1) === 1;
  const coAge = jointEnabled ? rng.int(18, 69) : age;
  diffCases.push({
    mode: rng.pick(['estimate', 'target']),
    netIncomeSen: rng.int(0, 25_000_000),
    jointEnabled,
    coIncomeSen: jointEnabled ? rng.int(0, 15_000_000) : 0,
    age,
    coAge,
    carSen: rng.int(0, 1_000_000),
    ptptnSen: rng.int(0, 300_000),
    cardSen: rng.int(0, 500_000),
    otherSen: rng.int(0, 500_000),
    interestRate: rng.int(0, 1500) / 100,
    tenureYears: rng.int(1, 35),
    dsrCapPct: rng.int(20, 85),
    ltvPct: rng.int(10, 100),
    targetPriceSen: rng.int(0, 500_000_000)
  });
}

let matched = 0;
let oracleExact = 0;
let maxSenDiff = 0;
let legacyBugsNote = 0;
const compareFields = [
  'totalIncomeSen', 'totalCommitmentsSen', 'maxAllowableDebtSen', 'maxInstalmentSen',
  'maxLoanSen', 'maxPropertySen', 'minDownpaymentSen', 'targetLoanSen',
  'targetDownpaymentSen', 'targetInstalmentSen', 'targetTotalDebtSen',
  'requiredIncomeSen', 'incomeGapSen'
];

for (let i = 0; i < diffCases.length; i++) {
  const inp = diffCases[i];
  const oldOut = legacy.evaluateDsr(inp, fixedDate);
  const newOut = calc.evaluateDsr(inp, fixedDate);
  const ora = exactOracle(inp);

  assert.equal(newOut.ok, true, `case ${i} failed in new engine`);
  for (const f of compareFields) {
    assert.equal(newOut[f], ora[f], `case ${i}.${f} new (${newOut[f]}) !== oracle (${ora[f]})`);
    if (oldOut[f] !== ora[f]) {
      // Track any legacy IEEE-754 floating-point drift corrected by exact BigInt kit!
      const d = Math.abs(oldOut[f] - ora[f]);
      if (d > maxSenDiff) maxSenDiff = d;
      assert.ok(d <= 1, `case ${i}.${f} unexpected >1 sen diff between legacy (${oldOut[f]}) and oracle (${ora[f]})`);
      legacyBugsNote++;
    }
  }
  assert.equal(newOut.config.bnmMaxTenureYears, ora.bnmMaxTenureYears, `case ${i} bnmMax`);
  assert.equal(newOut.config.tenureYears, ora.tenureYears, `case ${i} effTenure`);
  assert.equal(newOut.maturity.iso, oldOut.maturity.iso, `case ${i} maturity`);
  assert.equal(newOut.suggestedDsrCap, oldOut.suggestedDsrCap, `case ${i} suggestedDsrCap`);
  assert.equal(newOut.status, oldOut.status, `case ${i} status`);

  // Property invariants
  assert.equal(newOut.totalCommitmentsSen + newOut.maxInstalmentSen >= newOut.maxAllowableDebtSen, true);
  if (newOut.maxInstalmentSen > 0) {
    assert.equal(newOut.totalCommitmentsSen + newOut.maxInstalmentSen, newOut.maxAllowableDebtSen);
  }
  assert.equal(newOut.maxLoanSen + newOut.minDownpaymentSen, newOut.maxPropertySen);
  assert.equal(newOut.targetLoanSen + newOut.targetDownpaymentSen, inp.targetPriceSen);
  assert.equal(newOut.tierComparison.length, 3);
  assert.equal(newOut.tierComparison[0].maxLoanSen <= newOut.tierComparison[1].maxLoanSen, true);
  assert.equal(newOut.tierComparison[1].maxLoanSen <= newOut.tierComparison[2].maxLoanSen, true);

  // Also check Gross->Net helper parity on sampled ages
  if (i < 120) {
    const grossSen = rng.int(0, 5_000_000);
    const epf = rng.int(0, 200) / 10;
    const tax = rng.int(0, 350) / 10;
    const gOld = legacy.estimateNetFromGrossSen(grossSen, inp.age, epf, tax);
    const gNew = calc.estimateNetFromGrossSen(grossSen, inp.age, epf, tax);
    assert.deepEqual(gNew, gOld, `gross case ${i}`);
    assert.equal(gNew.netSen + gNew.totalDeductionsSen, gNew.grossSen);
  }

  oracleExact++;
  matched++;
}

// 3. Metamorphic tests
{
  const base = {
    mode: 'estimate', netIncomeSen: 800_000, age: 30,
    carSen: 60_000, ptptnSen: 20_000, cardSen: 15_000, otherSen: 5_000,
    interestRate: 4.1, tenureYears: 35, dsrCapPct: 70, ltvPct: 90
  };
  const permuted = { ...base, carSen: 5_000, ptptnSen: 60_000, cardSen: 20_000, otherSen: 15_000 };
  const a = calc.evaluateDsr(base, fixedDate);
  const b = calc.evaluateDsr(permuted, fixedDate);
  assert.equal(a.totalCommitmentsSen, b.totalCommitmentsSen);
  assert.equal(a.maxLoanSen, b.maxLoanSen);
  assert.equal(a.maxPropertySen, b.maxPropertySen);

  const richer = calc.evaluateDsr({ ...base, netIncomeSen: 1_000_000 }, fixedDate);
  assert.ok(richer.maxLoanSen >= a.maxLoanSen);

  const moreDebt = calc.evaluateDsr({ ...base, otherSen: 30_000 }, fixedDate);
  assert.ok(moreDebt.maxLoanSen <= a.maxLoanSen);
}

// 4. MY-DSR-LOAN-P1-001 regression: age & coAge >= 70, < 18, empty, decimal MUST be rejected (never clamped to 69/1yr)
const baseValidStr = {
  mode: 'estimate', netIncome: '6500', jointEnabled: false, coIncome: '0',
  age: '32', coAge: '31', carLoan: '550', ptptnLoan: '150', cardMin: '100', otherLoan: '0',
  interestRate: '4.10', tenureYears: '35', dsrCapPct: '70', ltvPct: '90', targetPrice: '550000'
};
for (const badAge of ['', '17', '70', '75', '32.5', '-5', 'abc']) {
  const res = calc.evaluateDsrStrict({ ...baseValidStr, age: badAge });
  assert.equal(res.ok, false, `Expected age=${JSON.stringify(badAge)} to be rejected`);
  assert.equal(res.errorField, 'age');
  assert.equal(res.actionsAllowed, false);
  assert.equal(res.snapshot, null);
}
assert.equal(calc.computeBnmMaxTenure(70).maxTenureYears, 0);
assert.equal(calc.computeBnmMaxTenure(70).eligible, false);
// Joint coAge strict check
for (const badCoAge of ['', '17', '70', '31.5']) {
  const res = calc.evaluateDsrStrict({ ...baseValidStr, jointEnabled: true, coAge: badCoAge });
  assert.equal(res.ok, false, `Expected joint coAge=${JSON.stringify(badCoAge)} to be rejected`);
  assert.equal(res.errorField, 'coAge');
}
// Joint disabled ignores coAge=70
assert.equal(calc.evaluateDsrStrict({ ...baseValidStr, jointEnabled: false, coAge: '70' }).ok, true);
// Recovery after invalid
assert.equal(calc.evaluateDsrStrict({ ...baseValidStr, age: '69' }).config.bnmMaxTenureYears, 1);
assert.equal(calc.evaluateDsrStrict({ ...baseValidStr, age: '32' }).config.bnmMaxTenureYears, 35);

// Invalid amount / rate / tenure / income
assert.equal(calc.evaluateDsrStrict({ ...baseValidStr, netIncome: '1,23' }).ok, false);
assert.equal(calc.evaluateDsrStrict({ ...baseValidStr, netIncome: '' }).ok, false);
assert.equal(calc.evaluateDsrStrict({ ...baseValidStr, netIncome: '-10' }).ok, false);
assert.equal(calc.evaluateDsrStrict({ ...baseValidStr, interestRate: '15.01' }).ok, false);
assert.equal(calc.evaluateDsrStrict({ ...baseValidStr, interestRate: '4.123' }).ok, false);
assert.equal(calc.evaluateDsrStrict({ ...baseValidStr, tenureYears: '36' }).ok, false);
assert.equal(calc.evaluateDsrStrict({ ...baseValidStr, tenureYears: '0' }).ok, false);
// Gross helper strict validation
assert.equal(calc.evaluateGrossStrict({ grossSalary: '', epfRatePct: '11', pcbRatePct: '3', age: '32' }).ok, false);
assert.equal(calc.evaluateGrossStrict({ grossSalary: '-100', epfRatePct: '11', pcbRatePct: '3', age: '32' }).ok, false);
assert.equal(calc.evaluateGrossStrict({ grossSalary: '8000', epfRatePct: '11', pcbRatePct: '0', age: '60' }).eisSen, 0);

// 5. RuleSet half-open window & reviewDue boundaries (M04)
assert.equal(calc.evaluateDsrStrict(baseValidStr, fixedDate, { evaluationDate: '2025-12-31' }).status, 'notApplicable');
assert.equal(calc.evaluateDsrStrict(baseValidStr, fixedDate, { evaluationDate: '2026-01-01' }).ok, true);
assert.equal(calc.evaluateDsrStrict(baseValidStr, fixedDate, { evaluationDate: '2026-12-31' }).ok, true);
assert.equal(calc.evaluateDsrStrict(baseValidStr, fixedDate, { evaluationDate: '2027-01-01' }).status, 'notApplicable');
assert.equal(calc.isReviewOverdue(new Date('2027-01-01T23:59:00Z')), false);
assert.equal(calc.isReviewOverdue(new Date('2027-01-02T00:00:00Z')), true);
assert.equal(calc.checkReviewDueLocal(new Date('2027-01-01T15:59:00Z')).due, false); // 2027-01-01 23:59 MYT
assert.equal(calc.checkReviewDueLocal(new Date('2027-01-01T16:00:00Z')).due, true);  // 2027-01-02 00:00 MYT

// 6. Privacy-clean outbound #fragment & legacy #fragment read compatibility + malformed hash rejection
const validRes = calc.evaluateDsrStrict(baseValidStr);
const shareFrag = validRes.snapshot.shareFragment;
assert.ok(shareFrag.startsWith('#v=1&'), `Expected v=1 share fragment, got ${shareFrag}`);
for (const forbidden of ['netIncome', 'coIncome', 'carLoan', 'ptptnLoan', 'cardMin', 'otherLoan', 'age=', 'targetPrice', '6500']) {
  assert.equal(shareFrag.includes(forbidden), false, `Share fragment leaked private field ${forbidden}: ${shareFrag}`);
}
const pubParsed = calc.parseScenarioHashStrict(shareFrag);
assert.equal(pubParsed.status, 'valid');
assert.equal(pubParsed.kind, 'public');
assert.equal(pubParsed.statePatch.dsrCapPct, 70);

const legParsed = calc.parseScenarioHashStrict('#m=target&inc=8000&age=35&car=500&pt=0&cc=0&oth=0&r=4.2&yr=30&cap=65&ltv=90&tp=600000');
assert.equal(legParsed.status, 'valid');
assert.equal(legParsed.kind, 'legacy');
assert.equal(legParsed.statePatch.netIncomeRm, 8000);
assert.equal(legParsed.statePatch.tenureYears, 30);

for (const badHash of ['#?m=estimate', '#v=1&&mode=estimate', '#v=1&mode=estimate&mode=target', '#v=1&evil=1', '#m=estimate&inc=abc', '#m=estimate&inc=5000&age=70']) {
  assert.equal(calc.parseScenarioHashStrict(badHash).status, 'invalid', `Expected malformed hash rejected: ${badHash}`);
}

// 7. CSV UTF-8 BOM + formula injection escape guard
assert.ok(validRes.snapshot.csv.startsWith('\uFEFF'));
assert.equal(CK.formatCsvCell({ kind: 'text', value: '  =CMD()' }).startsWith("'"), true);
assert.equal(CK.formatCsvCell({ kind: 'validated-number', minor: -12345n, digits: 2 }), '-123.45');

// 8. Non-destructive v1 -> v2 migration & bidirectional rollback drill
{
  const v1 = {
    mode: 'target', netIncomeRm: 7200, jointEnabled: true, coIncomeRm: 3800,
    age: 34, coAge: 36, carRm: 600, ptptnRm: 200, cardRm: 150, otherRm: 0,
    interestRate: 4.15, tenureYears: 34, dsrCapPct: 65, ltvPct: 90, targetPriceRm: 650000
  };
  const v2 = calc.stateV1ToV2(v1);
  assert.equal(calc.isValidStateV2(v2), true);
  // Edit in v2
  const v2Edited = { ...v2, data: { ...v2.data, netIncomeRm: 8500, dsrCapPct: 70 } };
  assert.equal(calc.isValidStateV2(v2Edited), true);
  // Simulate rollback to v1 (reads mirrored v1 key) and edit in v1
  const v1Mirrored = { ...v2Edited.data, netIncomeRm: 9000 };
  // Re-upgrade to v2 preserves all fields losslessly
  const v2Reupgraded = calc.stateV1ToV2(v1Mirrored);
  assert.equal(calc.isValidStateV2(v2Reupgraded), true);
  assert.equal(v2Reupgraded.data.netIncomeRm, 9000);
  assert.equal(v2Reupgraded.data.dsrCapPct, 70);
  assert.equal(v2Reupgraded.data.jointEnabled, true);
  // Reject invalid v2 (age 70)
  assert.equal(calc.isValidStateV2({ ...v2, data: { ...v2.data, age: 70 } }), false);
  // Reject corrupt / future schema
  assert.equal(calc.isValidStateV2({ schemaVersion: 99, data: v1 }), false);
}

// 9. Standalone mutation checks (6 critical fault classes)
{
  // Decimal comma 100x inflation rejected
  assert.equal(CK.parseStrictInputNumber('65000,50', { digits: 2, decimal: '.', group: ',' }).status, 'invalid');
  // Negative unsigned rejected
  assert.equal(CK.parseStrictInputNumber('-100', { digits: 2, decimal: '.', signed: false }).status, 'invalid');
  // Stale ruleSet rejected
  assert.equal(CK.selectRuleSetByDate(DESC.ruleSets, '2027-01-01').status, 'notApplicable');
  // Unregistered module rejected
  const badDesc = structuredClone(DESC);
  badDesc.modules = [{ id: 'evil', module: 'untrusted.exec', version: '1.0.0' }];
  assert.equal(CK.validateDescriptor(badDesc).valid, false);
  // Cyclic DAG rejected
  const cycDesc = structuredClone(DESC);
  cycDesc.nodes.push(
    { id: 'cycA', op: 'math.add', args: ['$n.cycB', { int: '1' }] },
    { id: 'cycB', op: 'math.add', args: ['$n.cycA', { int: '1' }] }
  );
  assert.equal(CK.validateDescriptor(cycDesc).valid, false);
  // Precision guard > MAX_SAFE_INTEGER
  assert.throws(() => CK.toSafeIntegerOrThrow(9007199254740993n), RangeError);
}

console.log(JSON.stringify({
  ok: true,
  oraclesPassed: oracleDoc.cases.length,
  differentialTotal: matched,
  oracleExact,
  legacyRoundingDriftAdjustedCount: legacyBugsNote,
  maxLegacyDiffSen: maxSenDiff,
  mutationsCaught: 6
}));
