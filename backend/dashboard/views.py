from django.http import JsonResponse
from django.views.decorators.http import require_GET
from main.api import api_login_required, serialize
from teams.models import Team
from players.models import *


@require_GET
@api_login_required
def dashboardView(request):

    teams = list(Team.objects.all())
    userTeams = []
    for team in teams:
        if team.users and request.user.id in team.users:
            userTeams.append(team)

    players = list(Player.objects.all())
    userPlayers = []
    for player in players:
        if player.users and request.user.id in player.users:
            userPlayers.append(player)

    goalies = list(Goalie.objects.all())
    userGoalies = []
    for goalie in goalies:
        if goalie.users and request.user.id in goalie.users:
            userGoalies.append(goalie)

    return JsonResponse({
        "teams": [serialize(t, request.user) for t in userTeams],
        "players": [serialize(p, request.user) for p in userPlayers],
        "goalies": [serialize(g, request.user) for g in userGoalies],
    })
