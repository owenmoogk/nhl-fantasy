from django.http import JsonResponse
from django.views.decorators.http import require_GET
from main.api import api_login_required, serialize
from .models import *


@require_GET
@api_login_required
def playerView(request, **kwargs):

    playerId = kwargs["playerId"]

    player = None
    playerType = ""

    try:
        player = Player.objects.get(id = playerId)
        playerType = "player"
    except Player.DoesNotExist:
        try:
            player = Goalie.objects.get(id = playerId)
            playerType = "goalie"
        except Goalie.DoesNotExist:
            return JsonResponse({"error": "Player does not exist"}, status=404)

    playerDict = dict(player.__dict__)
    playerDict.pop("_state")
    playerDict.pop("users")

    return JsonResponse({
        "player": serialize(player, request.user),
        "playerType": playerType,
        # The "All Data" table: every field as Python's str(), so dicts look like
        # {'code': 'C'} and booleans like False.
        "allData": [[key, str(value)] for key, value in playerDict.items()],
    })
