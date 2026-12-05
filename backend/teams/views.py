from django.http import JsonResponse
from django.views.decorators.http import require_GET, require_POST
from main.api import api_login_required, serialize
from .models import Team
from players.models import *

def favorite(request):
    if request.POST.get("objectType") == "team":
        obj = Team.objects.get(abbreviation = request.POST.get("abbreviation"))
    elif request.POST.get("objectType") == "player":
        obj = Player.objects.get(id = request.POST.get("id"))
    elif request.POST.get("objectType") == "goalie":
        obj = Goalie.objects.get(id = request.POST.get("id"))

    userList = obj.users

    if userList == None:
        userList = []

    if request.user.id not in userList and "star" in request.POST:
        userList.append(request.user.id)
    if request.user.id in userList and "unstar" in request.POST:
        userList.remove(request.user.id)

    obj.users = userList
    obj.save()

def handlePost(request):
    if "star" in request.POST or "unstar" in request.POST:
        favorite(request)


# The star/unstar buttons post here (form-encoded, the same fields the old forms sent).
@require_POST
@api_login_required
def favoritesView(request):
    handlePost(request)
    return JsonResponse({"ok": True})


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
