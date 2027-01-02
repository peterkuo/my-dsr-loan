'use strict';

const el = id => document.getElementById(id);
const langStorageKey = STORAGE_KEYS.lang;
const legacyStateKey = STORAGE_KEYS.legacyV1;
const stateV2Key = STORAGE_KEYS.stateV2;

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
let v2StorageBlocked = false;

const FIELD_TO_INPUT_ID = Object.freeze({
  netIncome: 'netIncomeInput',
  coIncome: 'coIncomeInput',
  age: 'ageInput',
  coAge: 'coAgeInput',
  carLoan: 'carInput',
  ptptnLoan: 'ptptnInput',
  cardMin: 'cardInput',
  otherLoan: 'otherInput',
  interestRate: 'rateInput',
  tenureYears: 'tenureInput',
  targetPrice: 'targetPriceInput'
});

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

function getErrorText(errorField) {
  const t = getDict();
  switch (errorField) {
    case 'age': return t.errAge;
    case 'coAge': return t.errCoAge;
    case 'netIncome':
    case 'coIncome': return t.errIncome;
    case 'carLoan':
    case 'ptptnLoan':
    case 'cardMin':
    case 'otherLoan': return t.errAmount;
    case 'interestRate': return t.errRate;
    case 'tenureYears': return t.errTenure;
    case 'dsrCapPct': return t.errDsrCap;
    case 'ltvPct': return t.errLtv;
    case 'targetPrice': return t.errTargetPrice;
    default: return t.errRetractedBody;
  }
}

function clearAllFieldWarnings() {
  for (const inputId of Object.values(FIELD_TO_INPUT_ID)) {
    const inp = el(inputId);
    if (!inp) continue;
    inp.removeAttribute('aria-invalid');
    inp.parentElement?.classList.remove('is-invalid');
  }
  for (const node of document.querySelectorAll('[data-field-warning]')) {
    node.remove();
  }
}

function showFieldWarning(errorField, message) {
  const inputId = FIELD_TO_INPUT_ID[errorField];
  const inp = inputId ? el(inputId) : null;
  if (!inp) return;
  inp.setAttribute('aria-invalid', 'true');
  inp.parentElement?.classList.add('is-invalid');
  const warn = document.createElement('small');
  warn.className = 'field-warning';
  warn.setAttribute('role', 'alert');
  warn.dataset.fieldWarning = inputId;
  warn.textContent = message;
  inp.parentElement.after(warn);
}

function setResultsSuspended(suspended, errorField = null) {
  const t = getDict();
  el('retractedCard').hidden = !suspended;
  el('heroCard').hidden = suspended;
  el('tierCard').hidden = suspended;
  el('printSheet').classList.toggle('is-suspended', suspended);
  el('mobileSummaryChip').classList.toggle('is-invalid', suspended);

  for (const btnId of ['copySummary', 'printBtn', 'share', 'tabResults']) {
    const btn = el(btnId);
    if (btn) btn.disabled = suspended;
  }

  if (suspended) {
    const msg = getErrorText(errorField);
    el('retractedBody').textContent = msg;
    el('mobileChipLabel').textContent = t.errRetractedTitle;
    el('mobileChipVal').textContent = '—';
    el('mobileChipDsr').textContent = t.mobileInvalidChip;
    clearAllFieldWarnings();
    showFieldWarning(errorField, msg);
  } else {
    clearAllFieldWarnings();
  }
}

function buildShareUrl() {
  if (!/^https?:$/.test(location.protocol)) return '';
  const frag = latestEval?.ok && latestEval.snapshot?.shareFragment
    ? latestEval.snapshot.shareFragment
    : '';
  if (!frag) return '';
  return location.origin + location.pathname + frag;
}

function saveState() {
  if (v2StorageBlocked) return;
  const v2Candidate = { schemaVersion: 2, revision: 1, data: { ...state } };
  if (!isValidStateV2(v2Candidate)) return;
  try {
    localStorage.setItem(stateV2Key, JSON.stringify(v2Candidate));
    // Keep legacy v1 key losslessly mirrored so any rollback to v001 preserves user data.
    localStorage.setItem(legacyStateKey, JSON.stringify(state));
  } catch {}
}

function migrateAndLoadStoredState() {
  try {
    const existingV2Raw = localStorage.getItem(stateV2Key);
    if (existingV2Raw !== null) {
      let parsedV2;
      try {
        parsedV2 = JSON.parse(existingV2Raw);
      } catch {
        // Corrupt v2 preserved untouched — never overwrite from v1!
        v2StorageBlocked = true;
        return null;
      }
      if (typeof parsedV2?.schemaVersion === 'number' && parsedV2.schemaVersion > 2) {
        // Future schema preserved untouched.
        v2StorageBlocked = true;
        return null;
      }
      if (isValidStateV2(parsedV2)) {
        return { ...SAMPLE_STATE, ...parsedV2.data };
      }
      v2StorageBlocked = true;
      return null;
    }

    const legacyRaw = localStorage.getItem(legacyStateKey);
    if (legacyRaw !== null) {
      let parsedV1;
      try {
        parsedV1 = JSON.parse(legacyRaw);
      } catch {
        return null;
      }
      const candidateV2 = stateV1ToV2(parsedV1);
      if (!isValidStateV2(candidateV2)) {
        // Never overwrite invalid legacy data; keep sample loaded safely.
        return null;
      }
      const serialized = JSON.stringify(candidateV2);
      localStorage.setItem(stateV2Key, serialized);
      if (localStorage.getItem(stateV2Key) === serialized) {
        return { ...SAMPLE_STATE, ...candidateV2.data };
      }
    }
  } catch {}
  return null;
}

function loadInitialState() {
  if (location.hash && location.hash.length > 1) {
    const hashRes = parseScenarioHashStrict(location.hash);
    if (hashRes.status === 'valid' && hashRes.statePatch) {
      const stored = migrateAndLoadStoredState();
      state = { ...(stored || SAMPLE_STATE), ...hashRes.statePatch };
      return;
    }
  }
  const stored = migrateAndLoadStoredState();
  if (stored) state = stored;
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

function readRawInputs() {
  return {
    mode: state.mode,
    netIncome: el('netIncomeInput').value,
    jointEnabled: el('jointToggle').checked,
    coIncome: el('coIncomeInput').value,
    age: el('ageInput').value,
    coAge: el('coAgeInput').value,
    carLoan: el('carInput').value,
    ptptnLoan: el('ptptnInput').value,
    cardMin: el('cardInput').value,
    otherLoan: el('otherInput').value,
    interestRate: el('rateInput').value,
    tenureYears: el('tenureInput').value,
    dsrCapPct: String(state.dsrCapPct),
    ltvPct: el('ltvSelect').value,
    targetPrice: el('targetPriceInput').value
  };
}

function renderGrossHelper() {
  const t = getDict();
  const res = evaluateGrossStrict({
    grossSalary: el('grossSalaryInput').value,
    epfRatePct: el('epfRateInput').value,
    pcbRatePct: el('pcbRateInput').value,
    age: el('ageInput').value
  });
  const btn = el('applyNetBtn');
  if (!res.ok) {
    el('grossBreakdownText').textContent = t.errGrossHelper;
    btn.disabled = true;
    return null;
  }
  btn.disabled = false;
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

function render(options = {}) {
  const t = getDict();
  const overdue = checkReviewDueLocal().due;
  el('lawReviewBanner').hidden = !overdue;
  if (overdue) {
    el('lawReviewText').textContent = tpl(t.reviewBanner, { reviewDue: LAW_META.reviewDue });
  }

  const raw = readRawInputs();
  const res = evaluateDsrStrict(raw);
  if (!res.ok) {
    latestEval = null;
    setResultsSuspended(true, res.errorField);
    el('commitmentsTotalText').textContent = '—';
    el('tenureCapHint').textContent = '';
    el('dsrSuggestHint').textContent = '';
    renderGrossHelper();
    return false;
  }

  latestEval = res;
  setResultsSuspended(false);

  // Keep tenure input synced with BNM age-70 cap when age changes.
  el('tenureInput').max = String(res.config.bnmMaxTenureYears);
  if (options.clampTenureToAge && Number(raw.tenureYears) > res.config.bnmMaxTenureYears) {
    state.tenureYears = res.config.bnmMaxTenureYears;
    el('tenureInput').value = String(res.config.bnmMaxTenureYears);
  }

  // Persist validated state only when invoked after user edits.
  if (options.persist) {
    state = {
      mode: res.config.mode,
      netIncomeRm: fromSen(res.config.netIncomeSen),
      jointEnabled: res.config.jointEnabled,
      coIncomeRm: options.keepCoIncome ? state.coIncomeRm : fromSen(res.config.coIncomeSen),
      age: res.config.age,
      coAge: options.keepCoAge ? state.coAge : res.config.coAge,
      carRm: fromSen(res.config.carSen),
      ptptnRm: fromSen(res.config.ptptnSen),
      cardRm: fromSen(res.config.cardSen),
      otherRm: fromSen(res.config.otherSen),
      interestRate: res.config.interestRate,
      tenureYears: res.config.tenureYears,
      dsrCapPct: res.config.dsrCapPct,
      ltvPct: res.config.ltvPct,
      targetPriceRm: fromSen(res.config.targetPriceSen)
    };
    saveState();
  }

  const commitPct = res.totalIncomeSen > 0 ? ((res.totalCommitmentsSen / res.totalIncomeSen) * 100).toFixed(1) : '0.0';
  el('commitmentsTotalText').textContent = formatRm(res.totalCommitmentsSen) + ` (${commitPct}%)`;

  el('tenureCapHint').textContent = tpl(t.tenureCapHint, {
    max: res.config.bnmMaxTenureYears,
    date: res.maturity.iso
  });
  el('dsrSuggestHint').textContent = tpl(t.dsrSuggestHint, {
    income: formatRm(res.totalIncomeSen),
    suggested: res.suggestedDsrCap
  });

  const badge = el('statusBadge');
  badge.className = 'status-badge is-' + res.status;
  badge.textContent = res.status === 'healthy' ? t.statusHealthy
    : res.status === 'near' ? t.statusNear
    : res.status === 'exceeded' ? t.statusExceeded
    : t.statusEmpty;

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

  el('mobileChipLabel').textContent = isTarget ? t.mobileLiveTarget : t.mobileLiveMax;
  el('mobileChipVal').textContent = isTarget ? `${res.targetDsrPct.toFixed(1)}%` : formatRm(res.maxLoanSen);
  el('mobileChipDsr').textContent = `${res.activeDsrPct.toFixed(1)}% DSR`;

  const activeInstalment = isTarget ? res.targetInstalmentSen : res.maxInstalmentSen;
  const activeLoan = isTarget ? res.targetLoanSen : res.maxLoanSen;
  const activeProp = isTarget ? res.config.targetPriceSen : res.maxPropertySen;
  const activeDown = isTarget ? res.targetDownpaymentSen : res.minDownpaymentSen;

  el('bdInstalment').textContent = formatRm(activeInstalment);
  el('bdLoan').textContent = formatRm(activeLoan);
  el('bdProperty').textContent = formatRm(activeProp);
  el('bdDownpayment').textContent = formatRm(activeDown);

  updateGauge(res);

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
    btn.setAttribute('aria-pressed', String(Number(btn.dataset.income) === res.config.netIncomeSen / 100));
  }
  renderGrossHelper();
  return true;
}

function buildSummaryText() {
  if (!latestEval?.ok) return '';
  const t = getDict();
  const res = latestEval;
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
  if (!text) return false;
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
  if (tab === 'results' && !latestEval?.ok) return;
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
  render({ clampTenureToAge: true });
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
  render({ persist: true, clampTenureToAge: true });
};
el('modeTargetBtn').onclick = () => {
  state.mode = 'target';
  syncInputsFromState();
  render({ persist: true, clampTenureToAge: true });
};

for (const id of [
  'netIncomeInput', 'ageInput', 'coIncomeInput', 'coAgeInput',
  'carInput', 'ptptnInput', 'cardInput', 'otherInput',
  'rateInput', 'tenureInput', 'targetPriceInput'
]) {
  const isAgeField = id === 'ageInput' || id === 'coAgeInput';
  el(id).oninput = () => render({
    persist: true,
    clampTenureToAge: isAgeField,
    keepCoIncome: !el('jointToggle').checked,
    keepCoAge: !el('jointToggle').checked
  });
}

el('jointToggle').onchange = () => {
  state.jointEnabled = el('jointToggle').checked;
  el('jointFields').hidden = !state.jointEnabled;
  render({ persist: true, clampTenureToAge: true });
};

el('ltvSelect').onchange = () => {
  render({ persist: true, clampTenureToAge: true });
};

for (const btn of document.querySelectorAll('.preset-btn[data-income]')) {
  btn.onclick = () => {
    el('netIncomeInput').value = String(Number(btn.dataset.income) || 0);
    render({ persist: true, clampTenureToAge: true });
  };
}

for (const btn of document.querySelectorAll('.seg-btn[data-dsr]')) {
  btn.onclick = () => {
    state.dsrCapPct = Number(btn.dataset.dsr) || 70;
    for (const seg of document.querySelectorAll('.seg-btn[data-dsr]')) {
      seg.setAttribute('aria-pressed', String(Number(seg.dataset.dsr) === state.dsrCapPct));
    }
    render({ persist: true, clampTenureToAge: true });
  };
}

for (const id of ['grossSalaryInput', 'epfRateInput', 'pcbRateInput']) {
  el(id).oninput = () => renderGrossHelper();
}

el('applyNetBtn').onclick = () => {
  const res = renderGrossHelper();
  if (!res?.ok) return;
  const prev = { ...state };
  el('netIncomeInput').value = String(Math.round(res.netSen / 100));
  render({ persist: true, clampTenureToAge: true });
  showToast(getDict().netApplied, () => {
    state = prev;
    syncInputsFromState();
    saveState();
    render({ clampTenureToAge: true });
    showToast(getDict().restored);
  });
};

el('loadSampleBtn').onclick = () => {
  const prev = { ...state };
  state = { ...SAMPLE_STATE };
  syncInputsFromState();
  saveState();
  render({ clampTenureToAge: true });
  showToast(getDict().sampleLoaded, () => {
    state = prev;
    syncInputsFromState();
    saveState();
    render({ clampTenureToAge: true });
    showToast(getDict().restored);
  });
};

el('resetBtn').onclick = () => {
  const prev = { ...state };
  state = { ...EMPTY_STATE };
  syncInputsFromState();
  saveState();
  render({ clampTenureToAge: true });
  showToast(getDict().resetDone, () => {
    state = prev;
    syncInputsFromState();
    saveState();
    render({ clampTenureToAge: true });
    showToast(getDict().restored);
  });
};

el('share').onclick = async () => {
  if (!latestEval?.ok) return;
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
  if (!latestEval?.ok) return;
  const t = getDict();
  await copyTextSafe(buildSummaryText(), t.copied, t.copyFallback);
};

el('printBtn').onclick = () => {
  if (!latestEval?.ok) return;
  if (typeof window.print === 'function') window.print();
};

loadInitialState();
syncInputsFromState();
translate();

;(() => {
  const b = typeof document !== 'undefined' && document.getElementById('helpShareApp');
  if (!b || b.dataset.boundShareApp) return;
  b.dataset.boundShareApp = '1';
  b.addEventListener('click', async () => {
    const u = (location.protocol === 'http:' || location.protocol === 'https:') ? (location.origin + location.pathname) : location.href;
    const title = document.title || '';
    try {
      if (navigator.share) { await navigator.share({ title, url: u }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(u); } catch { window.prompt('URL', u); }
  });
})();

/* taione-share-result-v1 */
;(function () {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  function getFields() {
    var form = document.querySelector('main form') || document.querySelector('form') || document.querySelector('main') || document.body;
    if (!form) return [];
    var out = [];
    var nodes = form.querySelectorAll('input, select');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      if (!el.id || el.id === 'langSelect' || el.id === 'manualCopyArea' || el.id === 'manualCopyInput') continue;
      if (el.type === 'hidden' || el.type === 'file' || el.type === 'button' || el.type === 'submit' || el.type === 'reset') continue;
      out.push(el);
    }
    return out;
  }
  function encodeState() {
    var fields = getFields();
    var obj = {};
    for (var i = 0; i < fields.length; i++) {
      var el = fields[i];
      if (el.type === 'checkbox') obj[el.id] = el.checked ? 1 : 0;
      else if (el.type === 'radio') { if (el.checked) obj[el.id] = 1; }
      else if (el.value !== '') obj[el.id] = el.value;
    }
    try { return encodeURIComponent(JSON.stringify(obj)); } catch (_) { return ''; }
  }
  function applyHashState() {
    var h = location.hash || '';
    if (h.indexOf('#s=') !== 0) return;
    var raw = h.slice(3);
    if (!raw || raw.length > 4096) return;
    var data;
    try { data = JSON.parse(decodeURIComponent(raw)); } catch (_) { return; }
    if (!data || typeof data !== 'object' || Array.isArray(data)) return;
    var fields = getFields();
    var changed = false;
    for (var i = 0; i < fields.length; i++) {
      var el = fields[i];
      if (!Object.prototype.hasOwnProperty.call(data, el.id)) continue;
      var val = data[el.id];
      if (el.type === 'checkbox') {
        el.checked = Boolean(val);
        el.dispatchEvent(new Event('change', { bubbles: true }));
        changed = true;
      } else if (el.type === 'radio') {
        if (val) { el.checked = true; el.dispatchEvent(new Event('change', { bubbles: true })); changed = true; }
      } else if (typeof val === 'string' || typeof val === 'number') {
        el.value = String(val);
        el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
        changed = true;
      }
    }
    if (changed && typeof window.recalc === 'function') { try { window.recalc(); } catch (_) {} }
  }
  function buildSummary() {
    var lines = [document.title || 'TaiOne'];
    for (var i = 0; i < 4; i++) {
      var v = document.getElementById('kpi' + i + 'Val');
      if (!v) continue;
      var txt = (v.textContent || '').trim();
      if (!txt || txt === '—' || txt === '-') continue;
      var card = v.closest('.kpi, .kpi-card, .metric, div');
      var lblEl = card ? card.querySelector('.kpi-label, .label, dt, small, span') : null;
      var lbl = lblEl && lblEl !== v ? (lblEl.textContent || '').trim() : '';
      lines.push(lbl ? (lbl + ': ' + txt) : txt);
    }
    if (lines.length === 1) {
      var dts = document.querySelectorAll('main dt');
      for (var j = 0; j < Math.min(4, dts.length); j++) {
        var dd = dts[j].nextElementSibling;
        if (dd && dd.tagName === 'DD' && (dd.textContent || '').trim() && (dd.textContent || '').trim() !== '—') {
          lines.push((dts[j].textContent || '').trim() + ': ' + (dd.textContent || '').trim());
        }
      }
    }
    var isHttp = /^https?:$/.test(location.protocol);
    var url = '';
    if (isHttp) {
      var enc = encodeState();
      url = location.origin + location.pathname + (location.search || '') + (enc ? '#s=' + enc : '');
      lines.push(url);
    }
    return { title: document.title || 'TaiOne', text: lines.join('\n'), url: url };
  }
  function getMsg(key, fallback) {
    var lang = document.documentElement.lang || 'en';
    var M = (typeof messages === 'object' && messages) ? messages : (window.messages || null);
    if (M) {
      var d = M[lang] || M[lang.split('-')[0]] || M.en;
      if (d && d[key]) return d[key];
    }
    return fallback;
  }
  function initShareResult() {
    applyHashState();
    var btn = document.getElementById('shareResultBtn');
    if (!btn) return;
    var copyBtn = document.getElementById('copyBtn');
    if (copyBtn && typeof MutationObserver !== 'undefined') {
      btn.disabled = !!copyBtn.disabled;
      new MutationObserver(function () { btn.disabled = !!copyBtn.disabled; })
        .observe(copyBtn, { attributes: true, attributeFilter: ['disabled'] });
    }
    btn.addEventListener('click', function () {
      var payload = buildSummary();
      if (navigator.share) {
        var shareData = payload.url ? { title: payload.title, text: payload.text, url: payload.url } : { title: payload.title, text: payload.text };
        navigator.share(shareData).catch(function (err) {
          if (err && err.name === 'AbortError') return;
          fallbackCopy(payload.text, btn);
        });
        return;
      }
      fallbackCopy(payload.text, btn);
    });
  }
  function fallbackCopy(text, btn) {
    var orig = btn.textContent;
    var okMsg = getMsg('shareCopied', 'Copied');
    var showOk = function () {
      btn.textContent = okMsg;
      setTimeout(function () { btn.textContent = getMsg('shareResult', orig); }, 1800);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(showOk).catch(function () { showManual(text); });
    } else {
      showManual(text);
    }
  }
  function showManual(text) {
    var box = document.getElementById('manualCopyBox');
    var area = document.getElementById('manualCopyArea') || document.getElementById('manualCopyInput');
    if (box && area) {
      area.value = text;
      box.hidden = false;
      area.focus();
      area.select();
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(initShareResult, 0); });
  else setTimeout(initShareResult, 0);
})();
