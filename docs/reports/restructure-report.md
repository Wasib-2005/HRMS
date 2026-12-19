# HRMS Monorepo Restructure Report

## Phase 2 — Docs, Root Files & Repo Standards

- **API Collections location:** Moved `HRMS-Server/API_TEST/HRMS/*` to `docs/api/collections/`.
- **Deleted tracked obsoletes (recovered first):**
  - `backend/doc/API-documentation.md` → recovered & updated into `docs/api/API-documentation.md`
  - `docs/safin.md` → recovered into `docs/modules/employee-module.md`
  - `HRMS-Server/doc/API-documentation.md` → consolidated into `docs/api/API-documentation.md`
  - `CHANGELOG-FIXES.md` + `FIXES-LOG.md` → merged into `docs/CHANGELOG.md` and originals removed

### File Mapping Table (Phase 2)

| Old Path | New Path | Action |
| --- | --- | --- |
| `HRMS-Server/DOCS/Wasib/17 Oct 2026.txt` | `docs/notes/2026-10-17-error-handler-and-qol.txt` | `git mv` |
| `HRMS-Server/DOCS/Wasib/18 Oct 2026.txt` | `docs/notes/2026-10-18-permission-control.txt` | `git mv` |
| `HRMS-Server/DOCS/Wasib/21 Oct 2026.txt` | `docs/notes/2026-10-21-holiday-module.txt` | `git mv` |
| `HRMS-Server/DOCS/Wasib/06 Nov 2026.txt` | `docs/notes/2026-11-06-user-creation-script.txt` | `git mv` |
| `HRMS-Server/DOCS/Wasib/08 Nov 2026.txt` | `docs/notes/2026-11-08-frontend-page-titles.txt` | `git mv` |
| `HRMS-Server/API_TEST/HRMS/*` (54 files) | `docs/api/collections/*` | `git mv` |
| `HRMS-Server/doc/security-regression-checks.md` | `docs/security/security-regression-checks.md` | Moved |
| `SECURITY-REVIEW.md` | `docs/reports/SECURITY-REVIEW.md` | Moved |
| `UI-UX-REVIEW.md` | `docs/reports/UI-UX-REVIEW.md` | Moved |
| `PERFORMANCE-REVIEW.md` | `docs/reports/PERFORMANCE-REVIEW.md` | Moved |
| `docs/safin.md` | `docs/modules/employee-module.md` | Recovered & renamed by topic |
| `backend/doc/API-documentation.md` + `HRMS-Server/doc/API-documentation.md` | `docs/api/API-documentation.md` | Recovered & updated from route files |
| `CHANGELOG-FIXES.md` + `FIXES-LOG.md` | `docs/CHANGELOG.md` | Merged & originals deleted |
| *(New)* | `docs/README.md`, `.editorconfig`, `.gitattributes`, `.nvmrc`, `HRMS-Server/.env.example`, `HRMS-Ui/.env.example`, `.github/copilot-instructions.md`, `.github/workflows/ci.yml` | Added |
