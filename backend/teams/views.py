from django.db import transaction
from django.http import JsonResponse
from django.views.decorators.http import require_GET, require_POST
from main.api import api_login_required, serialize
from .models import Team
from players.models import *


def bad_request(message):
    return JsonResponse({"error": message}, status=400)


# The star/unstar buttons post here, form-encoded: objectType (team, player or goalie),
# abbreviation (teams) or id (players and goalies), and a field named star or unstar.
@require_POST
@api_login_required
def favoritesView(request):
    post = request.POST
    objectType = post.get("objectType")
    star, unstar = "star" in post, "unstar" in post
    if star == unstar:
        return bad_request("Send exactly one of star or unstar")

    if objectType == "team":
        key = post.get("abbreviation", "")
        if not key:
            return bad_request("Missing abbreviation")
        model, lookup = Team, {"abbreviation": key}
    elif objectType in ("player", "goalie"):
        try:
            key = int(post.get("id", ""))
        except ValueError:
            return bad_request("id must be a number")
        model, lookup = (Player if objectType == "player" else Goalie), {"id": key}
    else:
        return bad_request("objectType must be team, player or goalie")

    # One transaction, which takes SQLite's write lock up front (transaction_mode
    # IMMEDIATE in settings), so two people starring the same thing at once can't
    # overwrite each other's change to the users list.
    with transaction.atomic():
        obj = model.objects.filter(**lookup).first()
        if obj is None:
            return JsonResponse({"error": f"{objectType.capitalize()} not found"}, status=404)
        users = list(obj.users or [])
        if star and request.user.id not in users:
            users.append(request.user.id)
        if unstar and request.user.id in users:
            users.remove(request.user.id)
        obj.users = users
        obj.save(update_fields=["users"])
    return JsonResponse({"ok": True, "starred": star})


@require_GET
@api_login_required
def teamsView(request):

    data = Team.objects.all()
    return JsonResponse({
        "teams": [serialize(team, request.user) for team in data],
    })


@require_GET
@api_login_required
def teamView(request, **kwargs):

    team_id = kwargs["teamId"]

    try:
        team = Team.objects.get(pk=team_id)
    except Team.DoesNotExist:
        return JsonResponse({"error": "The team could not be found"}, status=404)

    def belongs_to_team(player):
        current_team = player.currentTeam or {}
        return (
            current_team.get("abbreviation") == team.abbreviation
            or current_team.get("teamAbbrev") == team.abbreviation
        )

    players = list(Player.objects.all())
    teamPlayers = [player for player in players if belongs_to_team(player)]

    goalies = list(Goalie.objects.all())
    teamGoalies = [goalie for goalie in goalies if belongs_to_team(goalie)]

    return JsonResponse({
        "team": serialize(team, request.user),
        "players": [serialize(p, request.user) for p in teamPlayers],
        "goalies": [serialize(g, request.user) for g in teamGoalies],
    })
