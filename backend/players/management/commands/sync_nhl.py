"""
Refresh the NHL data: teams, then every rostered player.

    manage.py sync_nhl              refresh now
    manage.py sync_nhl --schedule   run forever, refreshing daily at SYNC_HOUR_UTC

In production the scheduler service in backend/deploy/compose.yaml runs --schedule. On
start it refreshes straight away if the latest daily slot (SYNC_HOUR_UTC today, or
yesterday if that hasn't come yet) passed without a good refresh, e.g. on a new server
or after downtime. A refresh that fails is retried an hour later.

The time of the last good refresh is the one row of NhlSync (visible in the Django admin).
"""

import logging
import time
from datetime import datetime, timedelta, timezone

from django.conf import settings
from django.core.management.base import BaseCommand
from django.db import connection
from django.db.migrations.executor import MigrationExecutor

from players.helpers import updatePlayers
from players.models import NhlSync
from teams.helpers import updateTeams

log = logging.getLogger("sync_nhl")

RETRY_AFTER = timedelta(hours=1)


def sync():
    """Refresh teams, then players (which goes through each team's roster). Raises on failure."""
    started = time.monotonic()
    log.info("Refreshing NHL data")
    updateTeams()
    updatePlayers()
    status = NhlSync.get()
    status.last_success = datetime.now(timezone.utc)
    status.save()
    log.info("Refreshed NHL data in %.0f s", time.monotonic() - started)


def next_slot(now):
    """The next SYNC_HOUR_UTC:00 after `now`."""
    slot = now.replace(hour=settings.SYNC_HOUR_UTC, minute=0, second=0, microsecond=0)
    return slot if slot > now else slot + timedelta(days=1)


def is_due(now):
    """Whether the latest daily slot has passed without a good refresh since."""
    last = NhlSync.get().last_success
    latest_slot = next_slot(now) - timedelta(days=1)
    return last is None or last < latest_slot


def wait_for_migrations():
    """The web container migrates on start; don't touch the tables until it has."""
    while True:
        executor = MigrationExecutor(connection)
        if not executor.migration_plan(executor.loader.graph.leaf_nodes()):
            return
        log.info("Waiting for migrations to be applied")
        connection.close()
        time.sleep(5)


class Command(BaseCommand):
    help = "Refresh teams and players from the NHL API (once, or daily with --schedule)."

    def add_arguments(self, parser):
        parser.add_argument(
            "--schedule",
            action="store_true",
            help=f"run forever, refreshing daily at SYNC_HOUR_UTC (now {settings.SYNC_HOUR_UTC}:00 UTC)",
        )

    def handle(self, *args, schedule=False, **options):
        if schedule:
            self.run_schedule()
        else:
            sync()

    def run_schedule(self):
        wait_for_migrations()
        now = datetime.now(timezone.utc)
        next_run = now if is_due(now) else next_slot(now)
        connection.close()

        while True:
            wait = (next_run - datetime.now(timezone.utc)).total_seconds()
            if wait > 0:
                log.info("Next refresh at %s", next_run.strftime("%Y-%m-%d %H:%M UTC"))
                time.sleep(wait)
            try:
                sync()
            except Exception:
                log.exception("Refresh failed; retrying in %s", RETRY_AFTER)
                next_run = datetime.now(timezone.utc) + RETRY_AFTER
            else:
                next_run = next_slot(datetime.now(timezone.utc))
            finally:
                # Don't hold a database connection while sleeping for a day.
                connection.close()
