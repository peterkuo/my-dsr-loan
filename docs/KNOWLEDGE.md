# 專案知識庫（KNOWLEDGE）

## 🎯 願景、憲法與真人原話

- **最高原則（真人原話，2026-12-27）**：「真人比評審團更貴。減少真人的介入」——新 App 出廠前於 AI 內部完成硬防線與獨立唯讀評審團 2.1（≥ 90 分且零 P0/P1）閉環，直接交付精品。
- **地區限定定位（`data-region="MY"`）**：(A) 類馬來西亞專用房貸 DSR 與額度試算器（`v002 · Beta`），遵循 Bank Negara Malaysia (BNM) Responsible Financing 規範：DSR 常見 60%–70% 上限、貸款年限上限 `min(35 年, 70 − 年齡)`、LTV（90% 首/二套、70% 第三套、100% SJKP），並確保 100% 本機離線運算與零上傳隱私底線。

## 💡 給人看的技術真相與決策依據

- **單一引擎 `calculator-kit` v1.1.0 同位取代（`v002`）**：核心規則與計算全面收斂至 `tools/calculator-kit/descriptor.json`（編譯出單庫自足 `calc-kit.js`／`calc-descriptor.js`），`calc.js` 僅保留薄轉接層並對齊所有舊版匯出；`tools/legacy-calc-baseline.cjs` 保留自 `v001` 作為 CI 永久三方對拍基準（1,500 組與獨立有理數 Oracle 0 sen 差異）。
- **整數 `sen` 運算與精確年金反推（`finance.amortization@1.0.0`）**：金額統一以 `BigInt` 整數 `sen` 計算；`calculator-kit` v1.1.0 尚未內建原生 `finance.annuityPv` 原語，本案於 `descriptor.json` 以參考本金 `P_REF = 10^18` 呼叫 `finance.amortization@1.0.0` 一次求得 `unitPmt` 並共用至主額度與 `60%/65%/70%` 比較表（3,000 組壓測 0 sen 誤差、`0.26 ms`），同時已免詢問投遞 `R318` 建議母版 v1.2 補齊原生原語。
- **嚴格拒收與即時撤回（完整關閉 `MY-DSR-LOAN-P1-001`）**：取消舊版對 `age >= 70` 或 `< 18` 靜默夾回 `69/18` 的行為；主申請人 `age` 與聯名 `coAge`（啟用時）、收入、負債、利率（0–15%）、年限（1–35）任一非法／空值／超界即撤回 `#heroCard`／`#tierCard`／`#printSheet` 並停用 `Copy`/`Print`/`Share`/`tabResults`。聯名借款人合法年齡（18–69）下則維持保守口徑：取較年長者計算 `bnmMaxTenureYears` 並自動夾緊 `tenureInput.max`。
- **隱私分層與無損遷移**：`my-dsr-loan.state.v1` 無損遷移至 `state.v2`（遇損壞或更高版本 `v2` 絕不覆寫，並同步鏡像 `v1` 支援安全回退）。對外分享連結改用 `privacy.share: "allowlist"` `v=1` 僅含非個資條件（`mode, interestRate, tenureYears, dsrCapPct, ltvPct`），不夾帶收入／負債且 `file://` 不外洩本機路徑；讀取端仍嚴格相容舊版 `#m=...&inc=...` 連結。
- **雙時區覆核旗標（`LAW_META.reviewDue: '2027-01-01'`）**：`descriptor.json` 規則窗採半開區間 `[2026-01-01, 2027-01-01)`，前端顯式傳入釘選基準日 `'2026-06-01'` 並另以 `checkReviewDueLocal()`（`Asia/Kuala_Lumpur`）控制低調黃條，跨年後警示但不鎖死歷史試算；舊 `isReviewOverdue()` 維持 UTC 日期判斷以相容 `verify.mjs`。
- **PERKESO / EIS 薪資上限（RM 6,000）**：可折疊 Gross→Net 幫手走同一 DAG（僱員 EPF 11%/自訂＋PERKESO 0.5%／EIS 0.2% RM 6,000 上限＋60 歲免 EIS＋PCB%），獨立驗證不干擾主試算。

## ⭐ 核心決策與踩坑解法

- **錯誤訊息撐高鄰欄輸入框**：`.grid-2-asym` 預設 `align-items: stretch` 會讓多行 `.field-warning` 把鄰欄 `Primary Net Income` 拉高；加 `align-items: start` 與 `.field { align-content: start; }` 即保持兩欄高度齊平。
- **全域 `[hidden]` 列印防護（`R202`）**：移除 `@media screen` 限制改為全域 `[hidden] { display: none !important; }`（`#printSheet` 本身以 `.print-sheet` 控制而非 `hidden` 屬性），既消除 `css-print-hidden-guard` 警告又保住任意分頁直印 A4 報表。
- **390px 手機表格與 `#toast` 頂部錨定**：保留兩欄 `minmax(0, 1fr)`＋`<input size="1">`（`shRatio = 1.31`、`tinyButtons = []`）；`popover="manual"` `#toast` 錨定頂部安全區防遮擋底部操作鍵。

## 📥 近期收件區

- （轉正摘 `Beta` 前待辦）補齊全 18 語系完整介面翻譯，並視需求執行 `PERSONA-QA`。
- （母版追蹤）`R318`：`calculator-kit` v1.2 新增原生 L2 `finance.annuityPv` 與 `date.addYears`（取代 `P_REF=10^18` 呼叫技巧）。
