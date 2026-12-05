from django.urls import path
from .views import *

urlpatterns = [
    path("teams", teamsView),
    path("teams/<str:teamId>", teamView),
    path("favorites", favoritesView),
]
