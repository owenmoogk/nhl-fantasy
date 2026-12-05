"""
Consistent copies of the SQLite database, for the nightly NAS backup.

The backup container (backend/deploy/compose.yaml) archives only DATA_DIR/snapshot/, never
the live db.sqlite3, which could be mid-write:

    snapshot/db.sqlite3            written nightly by the scheduler (run_scheduler)
    snapshot/pre-migration/*.sqlite3   written before migrate changes anything (entrypoint.sh)

Each copy is SQLite's VACUUM INTO, written under a temporary name and renamed into place,
so a backup never picks up a half-written file.
"""

import logging
import os
from datetime import datetime, timezone
from pathlib import Path

from django.conf import settings
from django.db import connection
from django.db.migrations.executor import MigrationExecutor

log = logging.getLogger(__name__)

SNAPSHOT_DIR = settings.DATA_DIR / "snapshot"
PRE_MIGRATION_DIR = SNAPSHOT_DIR / "pre-migration"
# Pre-migration copies to keep (they only pile up with releases that add migrations).
KEEP_PRE_MIGRATION = 5


def copy_database(dest: Path) -> Path:
    dest.parent.mkdir(parents=True, exist_ok=True)
    partial = dest.with_name(dest.name + ".partial")
    partial.unlink(missing_ok=True)
    connection.ensure_connection()
    connection.connection.execute("VACUUM INTO ?", (str(partial),))
    os.replace(partial, dest)
    return dest


def nightly_snapshot() -> Path:
    dest = copy_database(SNAPSHOT_DIR / "db.sqlite3")
    log.info("Snapshot: %s (%d KB)", dest, dest.stat().st_size // 1024)
    return dest


def pre_migration_snapshot() -> Path | None:
    """A copy of the database before migrate applies anything. Skipped if there's nothing
    to apply, or no database yet (a new server)."""
    db_file = Path(settings.DATABASES["default"]["NAME"])
    if not db_file.exists() or db_file.stat().st_size == 0:
        return None
    executor = MigrationExecutor(connection)
    pending = executor.migration_plan(executor.loader.graph.leaf_nodes())
    if not pending:
        return None

    stamp = datetime.now(timezone.utc).strftime("%Y-%m-%d_%H-%M-%S")
    dest = copy_database(PRE_MIGRATION_DIR / f"db_{stamp}.sqlite3")
    log.info("Pre-migration snapshot (%d migrations to apply): %s", len(pending), dest)
    for old in sorted(PRE_MIGRATION_DIR.glob("db_*.sqlite3"))[:-KEEP_PRE_MIGRATION]:
        old.unlink()
    return dest
