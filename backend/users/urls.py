from django.urls import path
from .views import *

urlpatterns = [
    path("csrf", csrfView),
    path("me", meView),
    path("auth/login", loginView),
    path("auth/logout", logoutView),
    path("auth/register", register),
    path("account", account),
    path("account/password", changePassword),
]
