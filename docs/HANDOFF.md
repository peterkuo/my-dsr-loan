# 交接紀錄（HANDOFF）

- **專案名稱**：`my-dsr-loan`（MY Mortgage DSR & Limit / 馬來西亞房貸 DSR 與額度）
- **地區分類**：**(A) 類硬法規／硬格式地區限定 App**，`data-region="MY"`（Malaysia）
- **版本標記**：`v001 · Beta`（`version.js` = `'v001'`，頁首純文字 `v001 · Beta by TaiOne`）
- **發布狀態**：已完成全部硬防線、獨立唯讀評審團 2.1 驗收與乾淨本機 `git commit`；**待 GH 發布員統一建倉、推送、啟用 Pages 與投遞 `directory-queue`**（依 R162 / R181 單線解耦，本對話未執行 `gh repo create` 或 `git push`）。

## 驗收與品質分數

- **評審團 2.1 實看截圖評分**：**92 / 100**（零 P0、零 P1；合規底線 R105 / R110 / R099 / R053 / R127 / R130 / R203 全數 Pass）
- **順手完成之 P2 打磨**：
  1. `#toast` 改錨定頂部安全區防遮擋底部動作鍵，並將 `#undoBtn` 最小高度調為 `44px`（R137）。
  2. 修正 `ms` 馬來文下 `#heroOutput`（`unitMo: /bln`）與 `#prTerms`（`printTermsTpl`）單位字尾在地化，並補上 `.preset-btn[aria-pressed="true"]` 選中態高亮。
  3. 桌機 `1280×800` 左欄間距收斂（`shRatio = 1.15`），手機 `390×844` `<header>` `44px`、`Inputs shRatio = 1.31`、`Results shRatio = 1.04`、零溢位與零小鈕。
- **硬防線（最終編修後全綠複驗）**：
  - `node tools/prepare-preview.mjs` → `Preview v001`
  - `node --test tools/verify.mjs` → `19/19 pass, 0 fail, 0 skipped`
  - `node C:\projects\webApp\webapp-kit\tools\stability-lint.mjs my-dsr-loan --strict` → `0 error(s), 0 warn(s)`
  - `node C:\projects\webApp\webapp-kit\tools\stability-smoke.mjs my-dsr-loan` → `8/8 gates PASS`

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

## GitHub 發布紀錄（GH 發布員）
- **發布時間**：2026-12-27T13:09:38.429Z
- **GitHub 儲存庫**：https://github.com/peterkuo/my-dsr-loan（Public，分支 `main`）
- **Pages 來源**：`main` 根目錄（`/`）
- **正式網址**：https://peterkuo.github.io/my-dsr-loan/
- **發布版號**：v001
- **公關佇列**：已透過 `publish-app.mjs my-dsr-loan --sync --queue` 投遞至 `webApps` 待合批收錄。
