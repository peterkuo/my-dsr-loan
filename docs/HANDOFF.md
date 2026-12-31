# 交接紀錄（HANDOFF）

- **專案名稱**：`my-dsr-loan`（MY Mortgage DSR & Limit / 馬來西亞房貸 DSR 與額度）
- **地區分類**：**(A) 類硬法規／硬格式地區限定 App**，`data-region="MY"`（Malaysia）
- **版本標記**：`v002 · Beta`（`version.js` = `'v002'`，頁首純文字 `v002 · Beta by TaiOne`，`feedback ?v=v002`）
- **架構**：已完成 `calculator-kit` v1.1.0 **A 軌同位取代**（單庫自足 `calc-kit.js` + `calc-descriptor.js` + `tools/calculator-kit/*` + 單一引擎轉接 `calc.js` + 獨立 Oracle `tools/oracles/index.json` + R230 `tools/batch-profile.json` / `tools/batch-probes.mjs` + `tools/state-test.mjs`），完整承接並收斂 `MY-DSR-LOAN-P1-001`（主／聯名年齡 18–69 嚴格拒收與即時撤回）。
- **發布狀態**：`v002` 已通過全部硬防線、1,500 組三方對拍、雙端截圖自評與 `git commit & push`（含 `v001` 封存），並已透過 `publish-app.mjs my-dsr-loan --sync --queue` 投遞 `directory-queue` 待合批收錄。

## Parity Matrix（零功能閹割）

| ID | 既有功能 / 保護項 | 處置 | 驗證證據 |
| --- | --- | --- | --- |
| MY-01 | Estimate Max Loan（淨月薪、負債、利率、年限、DSR 上限、LTV → 最高貸款／房價／月付／頭期／總利息） | `preserved` | `finance.amortization@1.0.0`（`P_REF=10^18` 精確 PV）＋ 1,500 組三方對拍 0 sen 誤差 |
| MY-02 | Check Target Property（目標房價 → 貸款／頭期／月付／DSR／所需月薪／收入缺口／健康狀態） | `preserved` | `calculator-kit` DAG＋1,500 組三方對拍＋`LAW-SPEC.md` 5 筆獨立抽驗全過 |
| MY-03 | BNM 35 年／70 歲上限＋聯名較年長借款人保守上限＋`Date.UTC()` 閏年 2/29 到期日 | `improved` | `age`／聯名 `coAge` 嚴格拒收 `<18`／`>=70`／小數／空值（完整關閉 `MY-DSR-LOAN-P1-001`） |
| MY-04 | 銀行 DSR 上限 60%／65%／70% 比較表與依收入建議上限（`<3k→60`、`<5k→65`、`>=5k→70`） | `preserved` | `tier60/65/70*` 節點＋1,500 組三方對拍 |
| MY-05 | 可折疊 Gross→Net 幫手（EPF、SOCSO 0.5%／EIS 0.2% RM 6,000 上限、60 歲以上免 EIS、PCB%）＋Undo | `preserved` | 單一 DAG 運算＋獨立 `evaluateGrossStrict` 驗證（不影響主 DSR 試算） |
| MY-06 | `LAW_META`＋半開區間 `[2026-01-01, 2027-01-01)` 選版＋過 `reviewDue: 2027-01-01` 黃條（保持開放） | `improved` | `selectRuleSetByDate` 邊界（M04）＋`isReviewOverdue`（UTC）＋`checkReviewDueLocal`（MYT） |
| MY-07 | Beta 雙語（`ms`/`en`、`zsm→ms`、他語回退 `en`）、18 語 `directory-names.json`、`#moreApps`、`R053`、A4 列印 | `preserved` | `verify.mjs` 19/19＋`stability-lint --strict` 0 err / 0 warn＋`stability-smoke` 8/8 |
| MY-08 | 全欄位非法／空值／超界即時撤回（隱藏結果／比較表／列印頁、停用 Copy/Print/Share/Results 頁籤） | `improved` | `desktop-age70.png`／`mobile-age70.png` 實測撤回＋恢復＋鄰欄對齊不拉伸 |
| MY-09 | `my-dsr-loan.state.v1 → state.v2` 無損遷移與回退鏡像、相容讀取舊 `#m=&inc=`、對外 `v=1` 隱私白名單分享連結 | `improved` | `state-test.mjs` 遷移／回退演練＋瀏覽器重載實測＋`offline` 零 `file://` 外洩 |
| MY-10 | 全域 `[hidden] { display: none !important; }` 列印防護（`R202`） | `improved` | 消除基線 `css-print-hidden-guard` 警告 → `0 error / 0 warn` |
| MY-11 | R203 最短路徑、KL 真實範例開箱即見、Toast `popover="manual"` Undo、手機雙頁籤 | `preserved` | 桌機 `1280×800` `shRatio=1.15`、手機 `390×844` `<header>` `44px`、`tinyButtons=[]` |

## 驗收與品質分數（v002）

- **R0 法規書檢查**：`node tools/check-law-spec.mjs my-dsr-loan --require-r0-verified` → `ok: true`（`R0-VERIFIED`，2 來源 URL、5 獨立抽驗、2 稽核紀錄）
- **三方對拍與狀態測試（`node tools/state-test.mjs`）**：
  - `oraclesPassed: 12`（含 `LAW-SPEC.md` Case 1–5）、`differentialTotal: 1500`、`oracleExact: 1500`、`maxLegacyDiffSen: 0`、`mutationsCaught: 6`
- **靜態與單庫驗證**：
  - `node --test tools/verify.mjs` → `19/19 pass, 0 fail, 0 skipped`
  - `node tools/verify-calc-app.mjs my-dsr-loan --require-law-spec --smoke` → `ok: true`、`oracleCount: 12`、`r230Checks: 8`
  - `stability-lint.mjs my-dsr-loan --strict` → **`0 error(s), 0 warn(s), 3 info`**
  - `stability-smoke.mjs my-dsr-loan` → **`8/8 gates PASS`**
- **雙端截圖自評（評審團 2.1 規準）**：**自評 94 / 100**（零 P0、零 P1；`v001` 獨立評審團基準為 92/100）
  - 桌機 `1280×800`：`headerH=44px`、`overflow=false`、`shRatio=1.15`、`age=70` 即時撤回且鄰欄高度不拉伸。
  - 手機 `390×844`：`headerH=44px`、`overflow=false`、`Inputs shRatio=1.31`、`Results shRatio=1.04`、`tinyButtons=[]`。
  - 實機狀態：聯名 `coAge=70` 撤回、`coAge=45` 年限自動夾至 `25` 年、`state.v1→v2` 瀏覽器無損遷移並保留 `v1`、舊 `#m=estimate&inc=10000...` 正常載入（`RM 1,448,330`）、`offline.html` `file://` 正常運算且 `buildShareUrl()` 回傳空字串防本機路徑外洩。
- **跨專案母版提案**：已透過 `audit.mjs submit` 投遞 `R318`（建議 `calculator-kit` v1.2 補齊原生 L2 `finance.annuityPv` 與 `date.addYears`）。

## 18 語系一句話公開清單簡介草稿（R040）

- **en**: Estimate Malaysia BNM mortgage DSR (60%–70%), max 35-year / age-70 tenure, and max home loan affordability offline.
- **zh-TW**: 離線試算馬來西亞 BNM 房貸 DSR（60%–70% 上限）、35 年／70 歲年限限制與最高可貸額度及房價。
- **zh-CN**: 离线试算马来西亚 BNM 房贷 DSR（60%–70% 上限）、35 年／70 岁年限限制与最高可贷额度及房价。
- **ja**: マレーシアBNMの住宅ローンDSR（60%〜70%）・最長35年/70歳上限・借入可能額をオフライン試算。
- **ko**: 말레이시아 BNM 주담대 DSR(60%~70%)·최대 35년/70세 상한·대출 한도를 오프라인으로 계산합니다.
- **es**: Calcula sin conexión el DSR hipotecario BNM de Malasia (60%–70%), límite 35 años/70 edad y préstamo máximo.
- **pt**: Estime offline o DSR imobiliário BNM da Malásia (60%–70%), teto de 35 anos/idade 70 e financiamento máximo.
- **fr**: Estimez hors ligne le DSR immobilier BNM en Malaisie (60%–70%), la durée max 35 ans/70 ans et le prêt maximal.
- **de**: Berechnet offline die malaysische BNM-Hypotheken-DSR (60%–70%), 35-Jahre-/Alter-70-Grenze und max. Kredithöhe.
- **it**: Stima offline il DSR ipotecario BNM della Malesia (60%–70%), limite 35 anni/70 anni e mutuo massimo.
- **ru**: Офлайн-расчёт DSR ипотеки BNM Малайзии (60%–70%), лимита 35 лет / 70 лет и макс. суммы кредита.
- **tr**: Malezya BNM konut kredisi DSR (%60–%70), 35 yıl / 70 yaş sınırı ve azami kredi tutarını çevrimdışı hesaplayın.
- **ar**: احسب دون اتصال نسبة خدمة الدين العقاري (60%–70%) وحد 35 عامًا/عمر 70 وأقصى قرض سكني في ماليزيا.
- **hi**: मलेशिया BNM होम लोन DSR (60%–70%), 35 वर्ष / 70 आयु सीमा और अधिकतम ऋण क्षमता ऑफ़लाइन जांचें।
- **bn**: মালয়েশিয়া BNM হোম লোন DSR (60%–70%), ৩৫ বছর / ৭০ বয়স সীমা ও সর্বোচ্চ ঋণ অফলাইনে হিসাব করুন।
- **id**: Hitung DSR KPR BNM Malaysia (60%–70%), batas 35 tahun / usia 70, dan plafon kredit maksimum secara luring.
- **vi**: Tính ngoại tuyến DSR vay mua nhà BNM Malaysia (60%–70%), giới hạn 35 năm / 70 tuổi và hạn mức vay tối đa.
- **th**: คำนวณ DSR สินเชื่อบ้าน BNM มาเลเซีย (60%–70%) เกณฑ์ 35 ปี / อายุ 70 และวงเงินกู้สูงสุดแบบออฟไลน์

## GitHub 發布紀錄
- **v001（首發，GH 發布員）**：2026-12-27T13:09:38.429Z，https://github.com/peterkuo/my-dsr-loan ，正式網址：https://peterkuo.github.io/my-dsr-loan/
- **v002（A 軌 `calculator-kit` 同位取代，本對話 R162 自動交付）**：2027-01-01，單一引擎 `calculator-kit` v1.1.0＋`MY-DSR-LOAN-P1-001` 完整收斂＋1,500 組三方對拍全綠；待發布步驟完成後補寫 commit SHA（依 `tools/publish.mjs` 同步封存 `v001`）。
