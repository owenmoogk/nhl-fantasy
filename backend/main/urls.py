"""URL configuration: the JSON API used by the frontend, the Django admin, and /healthz."""
from django.conf import settings
from django.contrib import admin
from django.http import JsonResponse
from django.urls import include, path


def healthz(request):
    return JsonResponse({"ok": True, "version": settings.APP_VERSION})


urlpatterns = [
    path('admin/', admin.site.urls),
    path('healthz', healthz),
    # login, register and account stuff is here
    path('api/', include("users.urls")),
    path('api/', include("teams.urls")),
    path('api/', include("players.urls")),
    path('api/', include("dashboard.urls")),
]
