# Backup & Recovery Guide

## PostgreSQL Backups (Production)

- Enable automated daily backups / point-in-time recovery (PITR) on the chosen PostgreSQL provider (Neon or Supabase).
- Keep the original local `twiggy.db` archived safely as a baseline backup.
- Test restoring a backup into a **separate disposable database** at least once before competition judging.

## Local SQLite Backup (Development)

Use SQLite's online backup API or copy `twiggy.db` only when the backend container is stopped:

```powershell
docker compose stop backend
docker cp aiopen2026-backend-1:/data/twiggy.db .\backup_twiggy.db
docker compose start backend
```

Never overwrite the live production database during a restore test.
