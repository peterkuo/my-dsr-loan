# 專案知識庫（KNOWLEDGE）

## 🎯 願景、憲法與真人原話

- **最高原則（真人原話，2026-12-27）**：「真人比評審團更貴。減少真人的介入」——新 App 出廠前於 AI 內部完成硬防線與獨立唯讀評審團 2.1（≥ 90 分且零 P0/P1）閉環，直接交付精品。
- **地區限定定位（`data-region="MY"`）**：(A) 類馬來西亞專用房貸 DSR 與額度試算器（`v001 · Beta`），遵循 Bank Negara Malaysia (BNM) Responsible Financing 規範：DSR 常見 60%–70% 上限、貸款年限上限 `min(35 年, 70 − 年齡)`、LTV（90% 首/二套、70% 第三套、100% SJKP），並確保 100% 本機離線運算與零上傳隱私底線。

## 💡 給人看的技術真相與決策依據

- **整數 `sen` 運算與守恆（R132）**：所有金額統一換算為整數 `sen`（`1 RM = 100 sen`），確保 `totalCommitmentsSen + maxInstalmentSen === maxAllowableDebtSen` 與 `loanSen + downpaymentSen === propertyPriceSen` 零尾差，避免浮點誤差誤導購屋預算。
- **聯名借款人保守年限口徑**：啟用 Joint Applicant 時，BNM 70 歲年限上限以較年長借款人計算（保守可通過口徑），使用者可再手動調低期望年限。
- **PERKESO / EIS 薪資上限（2024 年 10 月起 RM 6,000）**：可折疊 Gross→Net 幫手預設採用僱員 EPF 11%（60 歲以上 5.5%）＋ PERKESO 0.5% / EIS 0.2%（RM 6,000 上限）＋ 自訂 PCB 稅率，並標明為近似估算且不覆寫使用者手動輸入，須按「Apply Net to Income」才套用（附 Undo）。
- **Beta 雙語與跨年度黃條（R127 / R130）**：Beta 期先支援馬來文 `ms` 與英文 `en`（其餘語系回退 `en`），`#language` 收進「？」頂端以維持手機 `<header>` `44px` 單行；`calc.js` 導出 `LAW_META` 並以 `Date.UTC()` 比對 `reviewDue: '2027-01-01'`，跨過期限自動顯示低調黃色警示條但保持試算開放。

## ⭐ 核心決策與踩坑解法

- **390px 手機表格與雙欄表單密度**：`390×844` 若把 `.grid-2` 強制折成單欄會把 `shRatio` 拉到 `1.75`；保留兩欄 `minmax(0, 1fr)`＋`<input size="1">` 後降至 `1.31`。DSR 比較表欄位標題精簡為 `DSR / Instalment / Max Loan / Max Property` 與 `70% (Now)`，在 `390px` 內 4 欄完整顯露不裁切。
- **`#toast` 避開底部拇指操作區（R137）**：將 `popover="manual"` `#toast` 改錨定於頂部安全區並設 `#undoBtn` `min-height: 44px`，避免按「重設 / 套用 / 分享」時被底部提示條遮住按鈕。

## 📥 近期收件區

- （轉正摘 `Beta` 前待辦）補齊全 18 語系完整介面翻譯，並視需求執行 `PERSONA-QA`。
