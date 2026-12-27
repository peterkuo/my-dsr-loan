# my-dsr-loan — Project Instructions

- **Category**: **(A) Region-Locked Legal/Regulatory App** — ISO 3166-1 alpha-2 `data-region="MY"` (Malaysia).
- **Domain & Constants**: Malaysia Bank Negara (BNM) Debt Service Ratio (DSR, typical 60%–70% bank cap), maximum 35-year / age-70 residential mortgage tenure cap, LTV 90%/70%/100% presets, and maximum home loan & property affordability estimation.
- **Languages**: Beta release (`v001 · Beta`) supports bilingual UI (`ms` Bahasa Melayu, `en` English) with unsupported primary languages falling back to `en`. Public `tools/directory-names.json` covers all 18 languages.
- **Privacy & Offline**: 100% local in-browser computation using integer sen (`1 RM = 100 sen`) and `Date.UTC()` for DST-safe maturity & `LAW_META.reviewDue` checks. Zero uploads, zero runtime external CDNs.
- **Rules**: Inherit `C:\projects\webApp\webapp-kit` (`NEW-APP-PLAYBOOK.md`, `languages.md`, `docs/TASTE.md`, `docs/KNOWLEDGE-CALC-FINANCE.md`).
