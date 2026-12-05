"""
Refresh the NHL data now: teams, then every rostered player (`yarn sync` locally).

In production the scheduler container (manage.py run_scheduler) runs this daily. The time
of the last good refresh is the one row of NhlSync (visible in the Django admin).
"""

import logging
import time
from datetime import datetime, timezone

from django.core.management.base import BaseCommand

from players.helpers import updatePlayers
from players.models import NhlSync
from teams.helpers import updateTeams

log = logging.getLogger("sync_nhl")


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


class Command(BaseCommand):
    help = "Refresh teams and players from the NHL API now."

    def handle(self, *args, **options):
        sync()
