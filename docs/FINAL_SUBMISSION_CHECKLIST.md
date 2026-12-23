# Final Submission Checklist — Twiggy Genie

**Updated:** 2026-12-23

## Completed & Verified
- [x] Dataset validated (`120` restaurants, `3,000` dishes, `6` cities, `9` closed, `8` injected descriptions, `40` intents, `0` orphans/duplicates).
- [x] All 4 baseline high-priority bugs fixed & regression tested (`dev_health` URL, ambiguous follow-up cart mutation, total-budget math, Hinglish `"bina {allergen}"`).
- [x] Atomic conditional `UPDATE` confirmation consumption + concurrent replay test (`1` ok / `1` `400`).
- [x] Upgraded `evals/run_evals.py`: PII-free per-intent records, explicit `vacuous_count: 1` (Intent #5), 10-scenario non-vacuous extended suite (`10/10`), mounted `:ro` into Docker (`/api/developer/evals` `available: true`).
- [x] LangGraph unknown-tool guard + `usage_metadata` token tracking (mocked tests passing).
- [x] MCP `/mcp` parity (`veg_only`, `max_price`, `max_eta`) + sanitized `ToolError` details verified live through Nginx.
- [x] Frontend completed: safe Markdown in `/genie`, `Your Usual` (`G2`) + `Time-of-Day Picks` (`Bonus`) on `/`, fetch-based SSE (`G3`) on `/orders`, compact eval grid on `/developer`.
- [x] Docker hardened: non-root users (`10001`/`1001`), `ENVIRONMENT=production`, `ALLOW_EVAL_PRIVILEGED_ROLES=false`, strong `JWT_SECRET` required, Nginx SSE proxy buffering disabled, `genie/.dockerignore` added.
- [x] DB backup & restore drill verified (`integrity_check: ok`, `7` prior orders preserved).
- [x] Tests green: `pytest tests/` (`17/17`), `evals/run_evals.py` (`40/40` + `10/10`), `tsc --noEmit` (`0`), `next build` (`12/12`), `docker compose config --quiet` (`0`), isolated headless Chrome QA (`10/10` routes, `0` overflow across 4 viewports).
- [x] All 16 canonical documents updated cleanly.

## Remaining User Actions (External Dependencies Only)
- [ ] **Create public GitHub repo & push** (local Git repo initialized & committed after secret scan; no remote pushed without approval).
- [ ] **Resolve OpenRouter `$0.00` spending limit**, re-run `evals/run_evals.py --live`, and add live LLM metrics to `README.md`.
- [ ] **Deploy publicly over HTTPS** with real domain + TLS certificates (`nginx/nginx.tls.conf.template`).
- [ ] **Optional pre-launch hygiene:** install/run `pip-audit`, plan migration from `next@15.5.31` to `next@16` for bundled `postcss` CVEs, set up scheduled off-host SQLite backups, migrate rate limiting to Redis for multi-worker deployments.
