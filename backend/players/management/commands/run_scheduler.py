"""
The scheduler container's process (backend/deploy/compose.yaml): runs forever, doing two
daily jobs at a fixed hour (UTC):

    refresh   SYNC_HOUR_UTC (9)       the NHL refresh (sync_nhl). On start it also runs at once
                                      if the latest 9:00 passed without a good refresh (a new
                                      server, or downtime). A failure is retried an hour later.
    snapshot  SNAPSHOT_HOUR_UTC (3)   a consistent copy of the database in snapshot/, which the
                                      backup container archives to the NAS at 03:50 UTC.
"""

import logging
import time
from datetime import datetime, timedelta, timezone

from django.conf import settings
from django.core.management.base import BaseCommand
from django.db import connection
from django.db.migrations.executor import MigrationExecutor

from main.snapshot import nightly_snapshot
from players.management.commands.sync_nhl import sync
from players.models import NhlSync

log = logging.getLogger("scheduler")

RETRY_AFTER = timedelta(hours=1)


def next_slot(now, hour):
    """The next hour:00 UTC after `now`."""
    slot = now.replace(hour=hour, minute=0, second=0, microsecond=0)
    return slot if slot > now else slot + timedelta(days=1)


def refresh_due(now):
    """Whether the latest daily refresh slot has passed without a good refresh since."""
    last = NhlSync.get().last_success
    latest_slot = next_slot(now, settings.SYNC_HOUR_UTC) - timedelta(days=1)
    return last is None or last < latest_slot


def wait_for_migrations():
    """The backend container migrates on start; don't touch the tables until it has."""
    while True:
        executor = MigrationExecutor(connection)
        if not executor.migration_plan(executor.loader.graph.leaf_nodes()):
            return
        log.info("Waiting for migrations to be applied")
        connection.close()
        time.sleep(5)


class Job:
    def __init__(self, name, run, hour, retry_after=None):
        self.name, self.run, self.hour, self.retry_after = name, run, hour, retry_after
        self.next_run = None


class Command(BaseCommand):
    help = "Run the daily NHL refresh and database snapshot, forever."

    def handle(self, *args, **options):
        wait_for_migrations()
        now = datetime.now(timezone.utc)
        refresh = Job("refresh", sync, settings.SYNC_HOUR_UTC, retry_after=RETRY_AFTER)
        snapshot = Job("snapshot", nightly_snapshot, settings.SNAPSHOT_HOUR_UTC)
        refresh.next_run = now if refresh_due(now) else next_slot(now, refresh.hour)
        snapshot.next_run = next_slot(now, snapshot.hour)
        jobs = [refresh, snapshot]
        connection.close()

        while True:
            job = min(jobs, key=lambda j: j.next_run)
            wait = (job.next_run - datetime.now(timezone.utc)).total_seconds()
            if wait > 0:
                log.info("Next: %s at %s", job.name, job.next_run.strftime("%Y-%m-%d %H:%M UTC"))
                time.sleep(wait)
            try:
                job.run()
            except Exception:
                if job.retry_after:
                    log.exception("%s failed; retrying in %s", job.name, job.retry_after)
                    job.next_run = datetime.now(timezone.utc) + job.retry_after
                else:
                    log.exception("%s failed; trying again at its next time", job.name)
                    job.next_run = next_slot(datetime.now(timezone.utc), job.hour)
            else:
                job.next_run = next_slot(datetime.now(timezone.utc), job.hour)
            finally:
                # Don't hold a database connection while sleeping.
                connection.close()
