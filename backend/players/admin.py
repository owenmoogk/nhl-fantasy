from django.contrib import admin
from .models import *

# Register your models here.
admin.site.register(Player)
admin.site.register(Goalie)


@admin.register(NhlSync)
class NhlSyncAdmin(admin.ModelAdmin):
    """Read-only: shows when the scheduler last refreshed the NHL data."""

    readonly_fields = ("last_success",)

    def has_add_permission(self, request):
        return False

    def has_delete_permission(self, request, obj=None):
        return False
