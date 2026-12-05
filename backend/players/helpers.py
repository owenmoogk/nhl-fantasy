import logging

import requests

from main.nhl import get_json, localized
from teams.models import Team
from .models import *

log = logging.getLogger(__name__)

# A run with more failed players than this share counts as failed, so it's retried soon
# rather than in a day. A few failures (e.g. one player's page erroring) are just logged.
MAX_FAILED_SHARE = 0.1


def updatePlayers():
    """
    Pull every rostered player's details and stats. Run daily by `manage.py sync_nhl`.

    1. Gets the ids for all active players, team by team
    2. For each player, gets their landing page once: metadata and stats, joined together
    3. Puts that into a Player or Goalie and saves it

    Raises if a roster can't be fetched or too many players fail.
    """

    playerIds = []
    for team in Team.objects.all():
        playerIds += getTeamRosterIds(team.abbreviation)

    updated = 0
    failed = []
    for playerId in playerIds:
        try:
            payload = get_json(f"/player/{playerId}/landing")
        except (requests.RequestException, ValueError) as error:
            log.warning("Player %s: %s", playerId, error)
            failed.append(playerId)
            continue

        playerData = getPlayerMetadata(payload, playerId) | getPlayerStats(payload)

        if playerData.get("primaryPosition", {}).get("code") != "G":
            instance, created = Player.objects.get_or_create(id=playerId)
        else:
            instance, created = Goalie.objects.get_or_create(id=playerId)
        for attr, value in playerData.items():
            setattr(instance, attr, value)
        # Only the fields fetched here, never `users`: a star added while this ran stays.
        instance.save(update_fields=[attr for attr in playerData if attr != "id"])
        updated += 1

    log.info("Players: updated %d, failed %d", updated, len(failed))
    if not playerIds:
        raise RuntimeError("No rostered players found; sync the teams first")
    if len(failed) > MAX_FAILED_SHARE * len(playerIds):
        raise RuntimeError(f"{len(failed)} of {len(playerIds)} players failed")


# The player's stats from their landing page. Empty if they have none this season.
def getPlayerStats(payload):
    stats = (payload.get("featuredStats") or {}).get("regularSeason", {}).get("subSeason") or {}
    if not stats:
        return {}

    # Keep the old model field names while adapting the current API names.
    return {
        "timeOnIce": stats.get("timeOnIce", ""),
        "assists": stats.get("assists", 0),
        "goals": stats.get("goals", 0),
        "pim": stats.get("pim", 0),
        "shots": stats.get("shots", 0),
        "games": stats.get("gamesPlayed", 0),
        "powerPlayGoals": stats.get("powerPlayGoals", 0),
        "powerPlayPoints": stats.get("powerPlayPoints", 0),
        "shortHandedGoals": stats.get("shorthandedGoals", stats.get("shortHandedGoals", 0)),
        "shortHandedPoints": stats.get("shorthandedPoints", stats.get("shortHandedPoints", 0)),
        "shotPct": stats.get("shootingPctg", stats.get("shotPct", 0)),
        "plusMinus": stats.get("plusMinus", 0),
        "points": stats.get("points", 0),
        "wins": stats.get("wins", 0),
        "losses": stats.get("losses", 0),
        "ot": stats.get("otLosses", 0),
        "shutouts": stats.get("shutouts", 0),
        "saves": stats.get("saves", 0),
        "savePercentage": stats.get("savePctg", stats.get("savePercentage", 0)),
        "goalsAgainst": stats.get("goalsAgainst", 0),
        "goalAgainstAverage": stats.get("goalsAgainstAvg", stats.get("goalAgainstAverage", 0)),
    } | goalieTotals(payload)


def goalieTotals(payload):
    """
    Goalie stats that featuredStats leaves out, from the same season's NHL regular-season
    row of seasonTotals. Skaters' rows have no shotsAgainst, so this returns {} for them.

    The API has no saves figure. Shots against - goals against is sometimes one short,
    because goals against includes the odd goal that wasn't on a recorded shot (e.g. an
    own goal). The row's save % is exact (saves / shots against), so saves come from that.
    """
    season = (payload.get("featuredStats") or {}).get("season")
    rows = [
        row for row in payload.get("seasonTotals") or []
        if row.get("season") == season and row.get("gameTypeId") == 2
        and row.get("leagueAbbrev") == "NHL" and "shotsAgainst" in row
    ]
    if not rows:
        return {}
    # A goalie traded mid-season has a row per team: add them up.
    shotsAgainst = sum(row.get("shotsAgainst", 0) for row in rows)
    goalsAgainst = sum(row.get("goalsAgainst", 0) for row in rows)
    saves = sum(rowSaves(row) for row in rows)
    return {
        "shotsAgainst": shotsAgainst,
        "goalsAgainst": goalsAgainst,
        "saves": saves,
        "gamesStarted": sum(row.get("gamesStarted", 0) for row in rows),
    }


def rowSaves(row):
    shots = row.get("shotsAgainst", 0)
    if row.get("savePctg") is None:
        return shots - row.get("goalsAgainst", 0)
    return round(row["savePctg"] * shots)


# The player's details from their landing page.
def getPlayerMetadata(player, id):
    if not player:
        return {}

    team_id = player.get("currentTeamId", 0)
    team_abbreviation = player.get("currentTeamAbbrev", "")
    position = player.get("position") or player.get("positionCode")

    # Translate the new landing payload into the field names used by the
    # existing Player and Goalie models.
    return {
        "id": player.get("playerId", id),
        "firstName": localized(player.get("firstName", "")),
        "lastName": localized(player.get("lastName", "")),
        "number": player.get("sweaterNumber", 0),
        "birthDate": player.get("birthDate", ""),
        "birthCity": localized(player.get("birthCity", "")),
        "birthCountry": player.get("birthCountry", ""),
        "nationality": player.get("birthCountry", ""),
        "height": str(player.get("heightInInches", "")),
        "weight": player.get("weightInPounds", 0),
        "shootsCatches": player.get("shootsCatches", ""),
        "currentTeam": {
            "id": team_id,
            "abbreviation": team_abbreviation,
            "name": localized(player.get("fullTeamName", "")),
        },
        "teamId": team_id,
        "primaryPosition": {"code": position},
    }

# getting the ids of all the players on a given team
# helper function
def getTeamRosterIds(teamId):
    team_abbreviation = getattr(teamId, "abbreviation", teamId)
    roster = get_json(f"/roster/{team_abbreviation}/current")
    ids = []
    for position in ("forwards", "defensemen", "goalies"):
        ids.extend(player["id"] for player in roster.get(position, []))
    return ids
