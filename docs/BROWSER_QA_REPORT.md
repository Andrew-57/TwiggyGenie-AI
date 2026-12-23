# Browser QA Report

**Method:** Isolated headless Google Chrome (`C:\Program Files\Google\Chrome\Application\chrome.exe`, `--headless=new`, temporary `--user-data-dir`, CDP on `127.0.0.1:9333`/`9334` — user's normal Chrome session untouched)  
**Target:** `http://localhost:8080` (live Docker Compose stack via Nginx)  
**Date:** 2026-12-23

## 1. Visual & Layout Findings (All 10 Routes, 4 Viewports)
- **Design System Preserved:** Background `#F8F8FC` (`rgb(248, 248, 252)`), font `Inter, sans-serif`, Primary `#6A1B9A`, Orchid `#8E44AD`, Tangerine `#FF8A3D`, crisp `#EAE8EF` hairline borders, `260px` desktop sidebar, `64px` topbar.
- **Zero Runtime Errors:** `hasError: false` on every route; zero horizontal overflow across all tested viewports:

| Viewport | Home `/` | Genie `/genie` | Admin `/admin` |
|---|---|---|---|
| `1440×900` (desktop) | **PASS** (1440px, no overflow) | **PASS** (1440px, no overflow) | **PASS** (1425px, no overflow) |
| `1280×800` (laptop) | **PASS** (1265px, no overflow) | **PASS** (1280px, no overflow) | **PASS** (1265px, no overflow) |
| `768×1024` (tablet) | **PASS** (768px, no overflow) | **PASS** (768px, no overflow) | **PASS** (753px, no overflow) |
| `375×812` (mobile) | **PASS** (375px, no overflow) | **PASS** (375px, no overflow) | **PASS** (375px, no overflow) |

### Route Render Checks (`1440×900`)
- `/login`, `/`, `/genie`, `/restaurants`, `/restaurants/R001`, `/cart`, `/orders`, `/profile`, `/admin`, `/developer` → all **PASS** (correct `<h1>`, rendered content, no Next.js error boundary).

## 2. Real UI Defects Found in Screenshots & Fixed
1. **Privileged Sidebar Flash (`DashboardShell.tsx`):** `menu_1440.png` caught `Admin Console` and `Developer Ops` briefly visible to a customer while `/api/auth/profile` was loading. **Fixed** by defaulting the pre-load role filter to `item.roles.includes("customer")`. Re-verified in `menu_fixed_1440.png`.
2. **Raw Markdown Asterisks in Genie Welcome (`genie/app/genie/page.tsx`):** `genie_1440.png` displayed literal `**Genie**` and `*"..."*`. **Fixed** to clean plain text. Re-verified in `genie_fixed_1440.png`.
3. **Developer Dashboard Overview Blocked on Slow `/health` (`genie/app/developer/page.tsx`):** `developer_1440.png` waited on `Promise.all` across overview/health/evals. **Fixed** to fetch all three independently so overview, model status, and trace filters render immediately. Re-verified in `dev_fixed_1440.png` (`API / DB / MCP: HEALTHY`, `MCP Tools: 8 / 8`, `Total Tool Calls: 1`, `Blocked / Error Calls: 1`, `Configured Model: google/gemini-3.8-flash`).

## 3. Honest Remaining Notes
- Initial automated CDP assertion for Genie chat reply (`genie_interaction`) was `false` because `.env` has `OPENROUTER_API_KEY` set with `$0.00` limit, causing the live container to return the safe provider-error message (recorded in Developer Ops trace `TRC-bff9b09f: openrouter_llm error 1490 ms OpenAIPermissionDeniedError`) instead of an LLM response.
- Initial `add_to_cart_toast` ran before the slow first menu load completed (`menu_1440.png` showed skeleton). Re-capture (`menu_fixed_1440.png`) confirmed `Chaat Hub 1` loads all safe dishes cleanly with Veg/Jain tags, allergen warning, and `+ Add` buttons.
- `OpenRouter Key Present: —` in `dev_fixed_1440.png` remained `—` during the 3s snapshot window while `/api/developer/health` finished; overview & traces rendered cleanly.
- Manual human keyboard-only tab audit and screen-reader (NVDA/VoiceOver) pass were **NOT TESTED**; automated focus rings (`:focus-visible`), `aria-label`s, `role="dialog"` / `role="alert"` / `role="status"`, Escape-key drawer close, and `prefers-reduced-motion` are implemented in code.
