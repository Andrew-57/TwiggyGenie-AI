# Disaster Recovery Guide

## Active Databases
- **Authoritative Runtime DB:** Docker named volume `twiggy_data` mounted at `/data/twiggy.db` (`wal` mode, owned by `10001:10001`).
- **Host Dev / Eval DB:** `c:\AI OPEN 2026\twiggy.db` (`wal` mode).
- **Stale Host DB (do not deploy):** `c:\AI OPEN 2026\backend\twiggy.db` (`delete` mode).

## Verified Online Backup Procedure (Safe While Running)
Tested live on 2026-12-23 (`backup_integrity: ok`, `120` restaurants, `3,000` dishes, `7` orders):
```bash
docker exec aiopen2026-backend-1 python -c \
  "import sqlite3; src=sqlite3.connect('/data/twiggy.db'); dst=sqlite3.connect('/data/twiggy.backup.db'); src.backup(dst); dst.close(); src.close()"
docker cp aiopen2026-backend-1:/data/twiggy.backup.db ./backups/twiggy-$(date +%Y%m%d).db
```

## Verified Restore Drill Procedure
Tested live on 2026-12-23 into `/tmp/restored.db` (`restored_ok: ok`, `120` restaurants, `3,000` dishes, `7` orders):
1. Verify backup integrity BEFORE overwriting live data:
   ```bash
   python -c "import sqlite3; c=sqlite3.connect('./backups/twiggy.db'); print(c.execute('PRAGMA integrity_check').fetchone())"
   ```
2. Stop writers: `docker compose stop backend`.
3. Copy verified backup to `/data/twiggy.db`, remove stale `-wal`/`-shm` files, ensure `chown 10001:10001 /data/twiggy.db`.
4. Start backend: `docker compose start backend` and verify `GET /api/developer/health`.

## Note on Off-Host Backups
Schedule daily `backup.db` copies to encrypted off-host object storage (e.g., S3/GCS) before public production launch.
