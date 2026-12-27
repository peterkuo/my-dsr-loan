# MY Mortgage DSR & Limit

Offline-first Malaysia home loan Debt Service Ratio (DSR) and maximum affordability estimator aligned with Bank Negara Malaysia (BNM) Responsible Financing guidelines.

## Features

- **Max Loan & Property Estimator**: Calculates maximum eligible monthly mortgage instalment, principal, and affordable property price (90% / 70% / 100% LTV) from net monthly income and CCRIS/CTOS commitments.
- **Target Property Check**: Evaluates a specific property price against your DSR cap (60% / 65% / 70%) and shows any monthly net income gap if over limit.
- **BNM Tenure Cap**: Enforces the statutory 35-year or age-70 cap (`min(35, 70 - age)`), including conservative older-age capping for optional joint applicants.
- **Gross-to-Net Helper**: Optional collapsible estimator for Malaysian employee statutory deductions (EPF 11%, PERKESO/SOCSO & EIS with RM 6,000 wage ceiling, and estimated PCB tax).
- **60% · 65% · 70% Tier Matrix & A4 Print**: Side-by-side bank DSR comparison, one-line share link (`#` fragment), and clean A4 printable summary.

## Privacy & Local Execution

All calculations run 100% locally in your browser using integer sen (`1 RM = 100 sen`) for zero rounding drift. No personal financial data is uploaded or transmitted.

*Disclaimer: For local estimation and reference only — not formal banking, financial, or legal advice. Actual DSR limits and approval depend on individual bank underwriting and CCRIS/CTOS records.*

Repository: `my-dsr-loan` · License: MIT (`© 2026 TaiOne`)
