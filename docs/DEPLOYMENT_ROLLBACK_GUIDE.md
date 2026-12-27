# Twiggy Genie — Deployment Rollback Guide

This procedure returns Twiggy Genie to a previous known-good Git commit **without deleting or overwriting** the persistent SQLite Docker volume (`twiggy_data`).

## 1. Identify Target Commit
```powershell
git log --oneline -n 15
```

## 2. Create a Backup of the SQLite Database First
```powershell
docker compose exec backend python -c "import sqlite3; src=sqlite3.connect('/data/twiggy.db'); dst=sqlite3.connect('/data/twiggy.backup.db'); src.backup(dst); dst.close(); src.close()"
```

## 3. Roll Back Application Code & Rebuild Containers
```powershell
git checkout <known-good-commit>
docker compose up -d --build
```

## 4. Verify Health
```powershell
docker compose ps
curl.exe -sS http://localhost:8080/health
```
Confirm all 4 services (`backend`, `genie`, `mcp_server`, `nginx`) report `healthy` and `http://localhost:8080/health` returns `{"status":"ok","service":"twiggy-genie-backend"}`.
