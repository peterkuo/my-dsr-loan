'use strict';

const el = id => document.getElementById(id);
const langStorageKey = 'my-dsr-loan.language';
const stateStorageKey = 'my-dsr-loan.state.v1';

const language = el('language');
const dialog = document.querySelector('dialog');
const toast = el('toast');
const toastText = el('toastText');
const undoBtn = el('undoBtn');

let toastTimer = 0;
let undoHandler = null;

function hideToast() {
  clearTimeout(toastTimer);
  toast.classList.remove('show', 'has-action');
  if (typeof toast.hidePopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
  }
  undoBtn.hidden = true;
  undoHandler = null;
}

function showToast(message, onUndo = null, durationMs = 2400) {
  if (!toast) return;
  clearTimeout(toastTimer);
  toastText.textContent = String(message ?? '');
  if (typeof onUndo === 'function') {
    undoHandler = onUndo;
    undoBtn.hidden = false;
    toast.classList.add('has-action');
  } else {
    undoHandler = null;
    undoBtn.hidden = true;
    toast.classList.remove('has-action');
  }
  if (typeof toast.showPopover === 'function') {
    try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
    try { toast.showPopover(); } catch {}
  }
  toast.classList.add('show');
  toastTimer = setTimeout(hideToast, typeof onUndo === 'function' ? 4000 : durationMs);
}

undoBtn.onclick = () => {
  const fn = undoHandler;
  hideToast();
  if (typeof fn === 'function') fn();
};

const SAMPLE_STATE = Object.freeze({
  mode: 'estimate',
  netIncomeRm: 6500,
  jointEnabled: false,
  coIncomeRm: 4000,
  age: 32,
  coAge: 31,
  carRm: 550,
  ptptnRm: 150,
  cardRm: 100,
  otherRm: 0,
  interestRate: 4.10,
  tenureYears: 35,
  dsrCapPct: 70,
  ltvPct: 90,
  targetPriceRm: 550000
});

const EMPTY_STATE = Object.freeze({
  mode: 'estimate',
  netIncomeRm: 0,
  jointEnabled: false,
  coIncomeRm: 0,
  age: 32,
  coAge: 32,
  carRm: 0,
  ptptnRm: 0,
  cardRm: 0,
  otherRm: 0,
  interestRate: 4.10,
  tenureYears: 35,
  dsrCapPct: 70,
  ltvPct: 90,
  targetPriceRm: 450000
});

let state = { ...SAMPLE_STATE };
let activeMobileTab = 'inputs';
let latestEval = null;

function formatRm(senVal, withDecimals = false) {
  const rm = (Number(senVal) || 0) / 100;
  return 'RM ' + rm.toLocaleString('en-MY', {
    minimumFractionDigits: withDecimals ? 2 : 0,
    maximumFractionDigits: withDecimals ? 2 : 0
  });
}

function getCurrentLang() {
  return choice || detectLanguage(navigator.languages, navigator.language);
}

function getDict() {
  return messages[getCurrentLang()] || messages.en;
}

function tpl(str, vars) {
  let out = String(str ?? '');
  for (const [k, v] of Object.entries(vars)) {
    out = out.replaceAll('{' + k + '}', String(v));
  }
  return out;
}

function parseHashState() {
  if (!location.hash || location.hash.length < 2) return null;
  const params = new URLSearchParams(location.hash.slice(1));
  if (!params.has('inc')) return null;
  const num = (key, fb) => {
    const raw = params.get(key);
    if (raw === null) return fb;
    const n = Number(raw);
    return Number.isFinite(n) ? n : fb;
  };
  return {
    mode: params.get('m') === 'target' ? 'target' : 'estimate',
    netIncomeRm: Math.max(0, num('inc', SAMPLE_STATE.netIncomeRm)),
    jointEnabled: params.get('j') === '1',
    coIncomeRm: Math.max(0, num('co', SAMPLE_STATE.coIncomeRm)),
    age: num('age', SAMPLE_STATE.age),
    coAge: num('cage', SAMPLE_STATE.coAge),
    carRm: Math.max(0, num('car', 0)),
    ptptnRm: Math.max(0, num('pt', 0)),
    cardRm: Math.max(0, num('cc', 0)),
    otherRm: Math.max(0, num('oth', 0)),
    interestRate: num('r', SAMPLE_STATE.interestRate),
    tenureYears: num('yr', SAMPLE_STATE.tenureYears),
    dsrCapPct: num('cap', SAMPLE_STATE.dsrCapPct),
    ltvPct: num('ltv', SAMPLE_STATE.ltvPct),
    targetPriceRm: Math.max(0, num('tp', SAMPLE_STATE.targetPriceRm))
  };
}

function buildShareUrl() {
  if (!/^https?:$/.test(location.protocol)) return '';
  const p = new URLSearchParams();
  p.set('m', state.mode);
  p.set('inc', String(state.netIncomeRm));
  if (state.jointEnabled) {
    p.set('j', '1');
    p.set('co', String(state.coIncomeRm));
    p.set('cage', String(state.coAge));
  }
  p.set('age', String(state.age));
  p.set('car', String(state.carRm));
  p.set('pt', String(state.ptptnRm));
  p.set('cc', String(state.cardRm));
  p.set('oth', String(state.otherRm));
  p.set('r', String(state.interestRate));
  p.set('yr', String(state.tenureYears));
  p.set('cap', String(state.dsrCapPct));
  p.set('ltv', String(state.ltvPct));
  if (state.mode === 'target') p.set('tp', String(state.targetPriceRm));
  return location.origin + location.pathname + '#' + p.toString();
}

function saveState() {
  try {
    localStorage.setItem(stateStorageKey, JSON.stringify(state));
  } catch {}
}

function loadInitialState() {
  const fromHash = parseHashState();
  if (fromHash) {
    state = { ...SAMPLE_STATE, ...fromHash };
    return;
  }
  try {
    const raw = localStorage.getItem(stateStorageKey);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        state = {
          mode: parsed.mode === 'target' ? 'target' : 'estimate',
          netIncomeRm: Number.isFinite(Number(parsed.netIncomeRm)) ? Math.max(0, Number(parsed.netIncomeRm)) : SAMPLE_STATE.netIncomeRm,
          jointEnabled: Boolean(parsed.jointEnabled),
          coIncomeRm: Number.isFinite(Number(parsed.coIncomeRm)) ? Math.max(0, Number(parsed.coIncomeRm)) : SAMPLE_STATE.coIncomeRm,
          age: Number.isFinite(Number(parsed.age)) ? Number(parsed.age) : SAMPLE_STATE.age,
          coAge: Number.isFinite(Number(parsed.coAge)) ? Number(parsed.coAge) : SAMPLE_STATE.coAge,
          carRm: Number.isFinite(Number(parsed.carRm)) ? Math.max(0, Number(parsed.carRm)) : SAMPLE_STATE.carRm,
          ptptnRm: Number.isFinite(Number(parsed.ptptnRm)) ? Math.max(0, Number(parsed.ptptnRm)) : SAMPLE_STATE.ptptnRm,
          cardRm: Number.isFinite(Number(parsed.cardRm)) ? Math.max(0, Number(parsed.cardRm)) : SAMPLE_STATE.cardRm,
          otherRm: Number.isFinite(Number(parsed.otherRm)) ? Math.max(0, Number(parsed.otherRm)) : SAMPLE_STATE.otherRm,
          interestRate: Number.isFinite(Number(parsed.interestRate)) ? Number(parsed.interestRate) : SAMPLE_STATE.interestRate,
          tenureYears: Number.isFinite(Number(parsed.tenureYears)) ? Number(parsed.tenureYears) : SAMPLE_STATE.tenureYears,
          dsrCapPct: [60, 65, 70].includes(Number(parsed.dsrCapPct)) ? Number(parsed.dsrCapPct) : SAMPLE_STATE.dsrCapPct,
          ltvPct: [70, 90, 100].includes(Number(parsed.ltvPct)) ? Number(parsed.ltvPct) : SAMPLE_STATE.ltvPct,
          targetPriceRm: Number.isFinite(Number(parsed.targetPriceRm)) ? Math.max(0, Number(parsed.targetPriceRm)) : SAMPLE_STATE.targetPriceRm
        };
      }
    }
  } catch {}
}

function syncInputsFromState() {
  el('netIncomeInput').value = String(state.netIncomeRm);
  el('ageInput').value = String(state.age);
  el('jointToggle').checked = state.jointEnabled;
  el('jointFields').hidden = !state.jointEnabled;
  el('coIncomeInput').value = String(state.coIncomeRm);
  el('coAgeInput').value = String(state.coAge);
  el('carInput').value = String(state.carRm);
  el('ptptnInput').value = String(state.ptptnRm);
  el('cardInput').value = String(state.cardRm);
  el('otherInput').value = String(state.otherRm);
  el('rateInput').value = String(state.interestRate);
  el('tenureInput').value = String(state.tenureYears);
  el('ltvSelect').value = String(state.ltvPct);
  el('targetPriceInput').value = String(state.targetPriceRm);
  el('targetPriceRow').hidden = state.mode !== 'target';

  el('modeEstimateBtn').setAttribute('aria-pressed', String(state.mode === 'estimate'));
  el('modeTargetBtn').setAttribute('aria-pressed', String(state.mode === 'target'));
  for (const btn of document.querySelectorAll('.seg-btn[data-dsr]')) {
    btn.setAttribute('aria-pressed', String(Number(btn.dataset.dsr) === state.dsrCapPct));
  }
  for (const btn of document.querySelectorAll('.preset-btn[data-income]')) {
    btn.setAttribute('aria-pressed', String(Number(btn.dataset.income) === state.netIncomeRm));
  }
}

function renderGrossHelper() {
  const t = getDict();
  const grossSen = toSen(el('grossSalaryInput').value, 0);
  const epfPct = Number(el('epfRateInput').value);
  const pcbPct = Number(el('pcbRateInput').value);
  const res = estimateNetFromGrossSen(grossSen, state.age, Number.isFinite(epfPct) ? epfPct : 11, Number.isFinite(pcbPct) ? pcbPct : 0);
  el('grossBreakdownText').textContent = tpl(t.grossBreakdown, {
    epf: formatRm(res.epfSen),
    ins: formatRm(res.socsoSen + res.eisSen),
    tax: formatRm(res.taxSen),
    net: formatRm(res.netSen)
  });
  return res;
}

function updateGauge(res) {
  const income = res.totalIncomeSen;
  const maxW = 400;
  const commitRatio = income > 0 ? Math.min(1, res.totalCommitmentsSen / income) : 0;
  const loanSen = res.config.mode === 'target' ? res.targetInstalmentSen : res.maxInstalmentSen;
  const loanRatio = income > 0 ? Math.min(1 - commitRatio, loanSen / income) : 0;

  const commitW = Math.round(commitRatio * maxW);
  const loanW = Math.round(loanRatio * maxW);
  const capX = Math.round((res.config.dsrCapPct / 100) * maxW);

  el('gaugeCommitBar').setAttribute('width', String(commitW));
  el('gaugeLoanBar').setAttribute('x', String(commitW));
  el('gaugeLoanBar').setAttribute('width', String(loanW));
  el('gaugeLoanBar').setAttribute('fill', res.status === 'exceeded' ? '#942b2b' : res.status === 'near' ? '#9a5b13' : '#2f5746');
  el('gaugeCapLine').setAttribute('x1', String(capX));
  el('gaugeCapLine').setAttribute('x2', String(capX));

  el('gaugePctText').textContent = `${res.activeDsrPct.toFixed(1)}% / ${res.config.dsrCapPct}%`;
  el('legCommit').textContent = formatRm(res.totalCommitmentsSen);
  el('legLoan').textContent = formatRm(loanSen);
  el('legCapLabel').textContent = tpl(getDict().gaugeCap, { cap: res.config.dsrCapPct });
  el('legCap').textContent = formatRm(res.maxAllowableDebtSen);
}

function render() {
  const t = getDict();
  const res = evaluateDsr({
    mode: state.mode,
    netIncomeSen: toSen(state.netIncomeRm, 0),
    jointEnabled: state.jointEnabled,
    coIncomeSen: toSen(state.coIncomeRm, 0),
    age: state.age,
    coAge: state.coAge,
    carSen: toSen(state.carRm, 0),
    ptptnSen: toSen(state.ptptnRm, 0),
    cardSen: toSen(state.cardRm, 0),
    otherSen: toSen(state.otherRm, 0),
    interestRate: state.interestRate,
    tenureYears: state.tenureYears,
    dsrCapPct: state.dsrCapPct,
    ltvPct: state.ltvPct,
    targetPriceSen: toSen(state.targetPriceRm, 0)
  });
  latestEval = res;

  // Enforce clamped tenure max on input
  el('tenureInput').max = String(res.config.bnmMaxTenureYears);
  if (state.tenureYears > res.config.bnmMaxTenureYears) {
    state.tenureYears = res.config.bnmMaxTenureYears;
    el('tenureInput').value = String(res.config.bnmMaxTenureYears);
  }

  // Review due banner check (R130)
  const overdue = isReviewOverdue();
  el('lawReviewBanner').hidden = !overdue;
  if (overdue) {
    el('lawReviewText').textContent = tpl(t.reviewBanner, { reviewDue: LAW_META.reviewDue });
  }

  // Commitments summary
  const commitPct = res.totalIncomeSen > 0 ? ((res.totalCommitmentsSen / res.totalIncomeSen) * 100).toFixed(1) : '0.0';
  el('commitmentsTotalText').textContent = formatRm(res.totalCommitmentsSen) + ` (${commitPct}%)`;

  // Tenure & DSR hints
  el('tenureCapHint').textContent = tpl(t.tenureCapHint, {
    max: res.config.bnmMaxTenureYears,
    date: res.maturity.iso
  });
  el('dsrSuggestHint').textContent = tpl(t.dsrSuggestHint, {
    income: formatRm(res.totalIncomeSen),
    suggested: res.suggestedDsrCap
  });

  // Status badge
  const badge = el('statusBadge');
  badge.className = 'status-badge is-' + res.status;
  badge.textContent = res.status === 'healthy' ? t.statusHealthy
    : res.status === 'near' ? t.statusNear
    : res.status === 'exceeded' ? t.statusExceeded
    : t.statusEmpty;

  // Hero output & breakdown
  const isTarget = res.config.mode === 'target';
  el('heroLabel').textContent = isTarget ? t.heroLabelTarget : t.heroLabelEstimate;

  if (res.totalIncomeSen <= 0) {
    el('heroOutput').textContent = isTarget ? formatRm(res.targetInstalmentSen) : 'RM 0';
    el('heroSub').textContent = t.heroSubEmpty;
  } else if (isTarget) {
    el('heroOutput').textContent = formatRm(res.targetInstalmentSen) + t.unitMo;
    if (res.targetDsrPct <= res.config.dsrCapPct + 0.05) {
      const bufSen = Math.max(0, res.maxAllowableDebtSen - res.targetTotalDebtSen);
      el('heroSub').textContent = tpl(t.heroSubTargetPass, {
        dsr: res.targetDsrPct.toFixed(1),
        cap: res.config.dsrCapPct,
        buf: formatRm(bufSen)
      });
    } else {
      el('heroSub').textContent = tpl(t.heroSubTargetFail, {
        dsr: res.targetDsrPct.toFixed(1),
        cap: res.config.dsrCapPct,
        gap: formatRm(res.incomeGapSen)
      });
    }
  } else {
    el('heroOutput').textContent = formatRm(res.maxLoanSen);
    el('heroSub').textContent = tpl(t.heroSubEstimate, {
      ltv: res.config.ltvPct,
      prop: formatRm(res.maxPropertySen),
      pmt: formatRm(res.maxInstalmentSen)
    });
  }

  // Mobile live chip
  el('mobileChipLabel').textContent = isTarget ? t.mobileLiveTarget : t.mobileLiveMax;
  el('mobileChipVal').textContent = isTarget ? `${res.targetDsrPct.toFixed(1)}%` : formatRm(res.maxLoanSen);
  el('mobileChipDsr').textContent = `${res.activeDsrPct.toFixed(1)}% DSR`;

  // Breakdown 4 cells
  const activeInstalment = isTarget ? res.targetInstalmentSen : res.maxInstalmentSen;
  const activeLoan = isTarget ? res.targetLoanSen : res.maxLoanSen;
  const activeProp = isTarget ? res.config.targetPriceSen : res.maxPropertySen;
  const activeDown = isTarget ? res.targetDownpaymentSen : res.minDownpaymentSen;

  el('bdInstalment').textContent = formatRm(activeInstalment);
  el('bdLoan').textContent = formatRm(activeLoan);
  el('bdProperty').textContent = formatRm(activeProp);
  el('bdDownpayment').textContent = formatRm(activeDown);

  updateGauge(res);

  // Tier comparison table (60%, 65%, 70%)
  const tbody = el('tierTableBody');
  tbody.textContent = '';
  for (const row of res.tierComparison) {
    const tr = document.createElement('tr');
    if (row.capPct === res.config.dsrCapPct) tr.className = 'is-active';
    const td1 = document.createElement('td');
    td1.textContent = row.capPct === res.config.dsrCapPct ? `${row.capPct}% (${t.tierActive})` : `${row.capPct}%`;
    const td2 = document.createElement('td');
    td2.textContent = formatRm(row.maxInstalmentSen);
    const td3 = document.createElement('td');
    td3.textContent = formatRm(row.maxLoanSen);
    const td4 = document.createElement('td');
    td4.textContent = formatRm(row.maxPropertySen);
    tr.append(td1, td2, td3, td4);
    tbody.append(tr);
  }

  // Print sheet
  el('prIncome').textContent = formatRm(res.totalIncomeSen);
  el('prCommit').textContent = formatRm(res.totalCommitmentsSen);
  el('prTerms').textContent = tpl(t.printTermsTpl, {
    yrs: res.config.tenureYears,
    rate: res.config.interestRate.toFixed(2),
    ltv: res.config.ltvPct
  });
  el('prMaturity').textContent = res.maturity.iso;
  el('prDsr').textContent = `${res.activeDsrPct.toFixed(1)}% / ${res.config.dsrCapPct}%`;
  el('prPmt').textContent = formatRm(activeInstalment);
  el('prLoan').textContent = formatRm(activeLoan);
  el('prProp').textContent = formatRm(activeProp);
  el('prDown').textContent = formatRm(activeDown);

  for (const btn of document.querySelectorAll('.preset-btn[data-income]')) {
    btn.setAttribute('aria-pressed', String(Number(btn.dataset.income) === state.netIncomeRm));
  }
  renderGrossHelper();
}

function buildSummaryText() {
  const t = getDict();
  const res = latestEval || evaluateDsr();
  if (res.config.mode === 'target') {
    return tpl(t.shareLineTarget, {
      prop: formatRm(res.config.targetPriceSen),
      pmt: formatRm(res.targetInstalmentSen),
      dsr: res.targetDsrPct.toFixed(1),
      cap: res.config.dsrCapPct
    });
  }
  return tpl(t.shareLineEstimate, {
    dsr: res.config.dsrCapPct,
    loan: formatRm(res.maxLoanSen),
    prop: formatRm(res.maxPropertySen),
    ltv: res.config.ltvPct,
    yrs: res.config.tenureYears,
    rate: res.config.interestRate.toFixed(2)
  });
}

async function copyTextSafe(text, okMsg, failMsg) {
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text);
      showToast(okMsg);
      return true;
    } catch {}
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.append(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    showToast(ok ? okMsg : failMsg);
    return ok;
  } catch {
    showToast(failMsg);
    return false;
  }
}

function setMobileTab(tab) {
  activeMobileTab = tab === 'results' ? 'results' : 'inputs';
  el('tabInputs').setAttribute('aria-selected', String(activeMobileTab === 'inputs'));
  el('tabResults').setAttribute('aria-selected', String(activeMobileTab === 'results'));
  el('panelInputs').classList.toggle('is-active', activeMobileTab === 'inputs');
  el('panelResults').classList.toggle('is-active', activeMobileTab === 'results');
}

// Language setup
let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
try { choice ||= matchLanguage(localStorage.getItem(langStorageKey)); } catch {}
el('version').textContent = RELEASE;
language.add(new Option('', 'auto'));
for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));

function translate() {
  const code = getCurrentLang();
  const t = messages[code];
  document.documentElement.lang = code;
  document.documentElement.dir = 'ltr';
  document.title = t.appTitle;
  language.options[0].textContent = t.auto;
  language.value = choice || 'auto';
  for (const id of ['language', 'help', 'close']) el(id).setAttribute('aria-label', t[id]);
  for (const node of document.querySelectorAll('[data-text]')) {
    const key = node.dataset.text;
    if (t[key]) node.textContent = t[key];
  }
  const moreApps = el('moreApps');
  if (moreApps) moreApps.setAttribute('aria-label', t.moreAppsAria);
  const fb = el('feedback');
  if (fb) {
    const ver = typeof RELEASE === 'string' ? RELEASE : '';
    const params = new URLSearchParams({ app: 'my-dsr-loan', v: ver, lang: code });
    fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
  }
  render();
}

language.onchange = () => {
  choice = matchLanguage(language.value);
  try {
    if (choice) localStorage.setItem(langStorageKey, choice);
    else localStorage.removeItem(langStorageKey);
  } catch {}
  if (location.protocol !== 'file:') {
    const url = new URL(location.href);
    url.searchParams.delete('lang');
    history.replaceState(null, '', url);
  }
  translate();
};
window.addEventListener('languagechange', () => { if (!choice) translate(); });

// Event bindings
el('help').onclick = () => dialog.showModal();
el('tabInputs').onclick = () => setMobileTab('inputs');
el('tabResults').onclick = () => setMobileTab('results');
el('mobileSummaryChip').onclick = () => setMobileTab('results');

el('modeEstimateBtn').onclick = () => {
  state.mode = 'estimate';
  syncInputsFromState();
  saveState();
  render();
};
el('modeTargetBtn').onclick = () => {
  state.mode = 'target';
  syncInputsFromState();
  saveState();
  render();
};

const bindNumeric = (id, key, minVal = 0) => {
  el(id).oninput = () => {
    const v = Number(el(id).value);
    state[key] = Number.isFinite(v) ? Math.max(minVal, v) : minVal;
    saveState();
    render();
  };
};
bindNumeric('netIncomeInput', 'netIncomeRm', 0);
bindNumeric('ageInput', 'age', 18);
bindNumeric('coIncomeInput', 'coIncomeRm', 0);
bindNumeric('coAgeInput', 'coAge', 18);
bindNumeric('carInput', 'carRm', 0);
bindNumeric('ptptnInput', 'ptptnRm', 0);
bindNumeric('cardInput', 'cardRm', 0);
bindNumeric('otherInput', 'otherRm', 0);
bindNumeric('rateInput', 'interestRate', 0);
bindNumeric('tenureInput', 'tenureYears', 1);
bindNumeric('targetPriceInput', 'targetPriceRm', 0);

el('jointToggle').onchange = () => {
  state.jointEnabled = el('jointToggle').checked;
  el('jointFields').hidden = !state.jointEnabled;
  saveState();
  render();
};

el('ltvSelect').onchange = () => {
  state.ltvPct = Number(el('ltvSelect').value) || 90;
  saveState();
  render();
};

for (const btn of document.querySelectorAll('.preset-btn[data-income]')) {
  btn.onclick = () => {
    state.netIncomeRm = Number(btn.dataset.income) || 0;
    el('netIncomeInput').value = String(state.netIncomeRm);
    saveState();
    render();
  };
}

for (const btn of document.querySelectorAll('.seg-btn[data-dsr]')) {
  btn.onclick = () => {
    state.dsrCapPct = Number(btn.dataset.dsr) || 70;
    syncInputsFromState();
    saveState();
    render();
  };
}

for (const id of ['grossSalaryInput', 'epfRateInput', 'pcbRateInput']) {
  el(id).oninput = () => renderGrossHelper();
}

el('applyNetBtn').onclick = () => {
  const prev = { ...state };
  const res = renderGrossHelper();
  state.netIncomeRm = Math.round(res.netSen / 100);
  el('netIncomeInput').value = String(state.netIncomeRm);
  saveState();
  render();
  showToast(getDict().netApplied, () => {
    state = prev;
    syncInputsFromState();
    saveState();
    render();
    showToast(getDict().restored);
  });
};

el('loadSampleBtn').onclick = () => {
  const prev = { ...state };
  state = { ...SAMPLE_STATE };
  syncInputsFromState();
  saveState();
  render();
  showToast(getDict().sampleLoaded, () => {
    state = prev;
    syncInputsFromState();
    saveState();
    render();
    showToast(getDict().restored);
  });
};

el('resetBtn').onclick = () => {
  const prev = { ...state };
  state = { ...EMPTY_STATE };
  syncInputsFromState();
  saveState();
  render();
  showToast(getDict().resetDone, () => {
    state = prev;
    syncInputsFromState();
    saveState();
    render();
    showToast(getDict().restored);
  });
};

el('share').onclick = async () => {
  const t = getDict();
  const url = buildShareUrl();
  const summary = buildSummaryText();
  const payloadText = url ? `${summary}\n${url}` : summary;
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share(url ? { title: t.appTitle, text: summary, url } : { title: t.appTitle, text: summary });
      return;
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
  }
  await copyTextSafe(payloadText, t.shareCopied, t.shareFailed);
};

el('copySummary').onclick = async () => {
  const t = getDict();
  await copyTextSafe(buildSummaryText(), t.copied, t.copyFallback);
};

el('printBtn').onclick = () => {
  if (typeof window.print === 'function') window.print();
};

loadInitialState();
syncInputsFromState();
translate();
