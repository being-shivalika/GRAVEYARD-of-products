# Backup, Restore & Environment Guide

This project supports **two distinct backup levels**. Do not confuse them:

| Level | Scope | Format | Who uses it |
| --- | --- | --- | --- |
| **1. Personal Workspace Export / Import** | Single authenticated user's own records | JSON (via Settings UI or API) | End users migrating or backing up their personal workspace |
| **2. Full Database Backup / Restore** | Entire MongoDB database (all users, tokens, indexes) | BSON/archive (`mongodump` / `mongorestore`) | Administrators / disaster recovery |

---

## 1. Personal Workspace Export & Import

### Export
- **UI:** Go to **Settings → Personal Data Backup & Restore → Export Backup JSON**.
- **API:** `GET /api/archive/export` with header `Authorization: Bearer <token>`.
- Strictly exports only the authenticated user's records (`companies`, `projects`, `jobs`, `opportunities`, `skills`, `skillCategories`, `ideas`, `learningLogs`, `activities`, and workspace `settings`).
- Preserves internal relationships (`job.companyId`, `job.prep.relevantProjectIds`, `project.skillLinks[].skillId`).
- Any `userId` query parameter is ignored; a user can never export another user's records.

### Import
- **UI:** Go to **Settings → Personal Data Backup & Restore → Import Backup JSON**.
- **API:** `POST /api/archive/import` with header `Authorization: Bearer <token>` and JSON body.
- What import enforces:
  1. **Format & schema validation:** Checks `schemaVersion`, array types, record count limits, and required fields (`name` / `title`).
  2. **Ownership reassignment:** Strips any imported `_id`, `userId`, or `ownerId` and assigns every imported record strictly to the currently authenticated user.
  3. **Duplicate detection:** Never blindly overwrites existing records. Duplicates (matched by natural keys such as name/title/company) are skipped and reported.
  4. **Relationship validation & ID remapping:** Imports in dependency order (`skillCategories` → `skills` → `companies` → `projects` → `jobs` → `opportunities` → `ideas` → `learningLogs`), remapping old IDs to newly created MongoDB ObjectIds owned by the current user.
  5. **Structured reporting:** Returns `{ message, imported, skipped, errors }`.

---

## 2. Full MongoDB Database Backup & Restore

Install the [MongoDB Database Tools](https://www.mongodb.com/docs/database-tools/) (`mongodump` and `mongorestore`).

> Never commit backup archives containing real user data or credentials to Git. Always keep your connection string in `server/.env` or a secure environment variable (`$MONGODB_URI`).

### Backup the entire database (read-only on live DB)

```bash
# PowerShell
mongodump --uri="$env:MONGODB_URI" --db="graveyard" --archive="backups/graveyard-$(Get-Date -Format 'yyyy-MM-dd').archive.gz" --gzip

# bash / zsh
mongodump --uri="$MONGODB_URI" --db="graveyard" --archive="backups/graveyard-$(date +%F).archive.gz" --gzip
```

### Test restoration safely (NEVER overwrite the live database)

Restore into a **separate test database name** using `--nsFrom` / `--nsTo`:

```bash
# Restore into graveyard_restore_test without touching live "graveyard"
mongorestore \
  --uri="$MONGODB_URI" \
  --archive="backups/graveyard-YYYY-MM-DD.archive.gz" \
  --gzip \
  --nsFrom="graveyard.*" \
  --nsTo="graveyard_restore_test.*"
```

### Emergency full restore (only during planned recovery)

After verifying the backup in a staging/test database and taking a fresh snapshot of the current database:

```bash
mongorestore \
  --uri="$MONGODB_URI" \
  --archive="backups/graveyard-YYYY-MM-DD.archive.gz" \
  --gzip \
  --nsInclude="graveyard.*"
```

### Single-collection export (optional)

```bash
mongoexport --uri="$MONGODB_URI" --db="graveyard" --collection="projects" --out="backups/projects.json" --jsonArray
```

---

## 3. Environment Configuration Summary

- Backend: copy `server/.env.example` → `server/.env` and set `MONGODB_URI`, `MONGODB_DB_NAME`, `JWT_SECRET`, `SESSION_EXPIRES_IN`, and `FRONTEND_ORIGIN`.
- Frontend: copy `frontend/.env.example` → `frontend/.env.local` and set `VITE_API_BASE_URL`.
- Never place `MONGODB_URI`, `JWT_SECRET`, or any backend secret in `frontend/.env.local` or any `VITE_*` variable.
- Both `.env` and `.env.local` are ignored by `.gitignore`.

## 4. Legacy Local JSON Files

Legacy JSON files in `server/data/` (`graveyard-db.json` and `archive-store.json`) are **not deleted** and are **no longer used** by the running server. If you want to migrate a specific user's historical records from those files, extract that single user's records manually and import them via **Settings → Import Backup JSON** while signed into that user's account — do not arbitrarily assign legacy records to other users.
