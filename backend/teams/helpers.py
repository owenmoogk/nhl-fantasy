import logging

from main.nhl import get_json
from .models import Team

log = logging.getLogger(__name__)


def updateTeams():
    """Pull every team's record from the standings. Run daily by `manage.py sync_nhl`."""

    # Current teams and their records are exposed by the NHL Web API's
    # standings endpoint. Team abbreviations are the API's stable key.
    standings_data = get_json("/standings/now").get("standings", [])

    updated = 0
    for item in standings_data:
        team_abbreviation = item.get("teamAbbrev", {})
        if isinstance(team_abbreviation, dict):
            team_abbreviation = team_abbreviation.get("default")
        if not team_abbreviation:
            continue

        team_data = {
            "name": item.get("teamName", {}).get("default", ""),
            "gamesPlayed": item.get("gamesPlayed", 0),
            "wins": item.get("wins", 0),
            "losses": item.get("losses", 0),
            "ot": item.get("otLosses", 0),
            "pts": item.get("points", 0),
        }

        instance, created = Team.objects.get_or_create(abbreviation=team_abbreviation)
        for attr, value in team_data.items():
            setattr(instance, attr, value)
        # Only the fields fetched here, never `users`: a star added while this ran stays.
        instance.save(update_fields=list(team_data))
        updated += 1

    if not updated:
        raise RuntimeError("The standings had no teams; the NHL API may have changed")
    log.info("Teams: updated %d", updated)
