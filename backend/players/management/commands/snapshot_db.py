"""
Copy the database into DATA_DIR/snapshot/ for the backup (see main/snapshot.py).

    manage.py snapshot_db                  snapshot/db.sqlite3 (the scheduler does this nightly)
    manage.py snapshot_db --pre-migration  snapshot/pre-migration/, only if migrate has work to do
                                           (entrypoint.sh runs this before migrate)
"""

from django.core.management.base import BaseCommand

from main.snapshot import nightly_snapshot, pre_migration_snapshot


class Command(BaseCommand):
    help = "Copy the database to DATA_DIR/snapshot/ for the NAS backup."

    def add_arguments(self, parser):
        parser.add_argument(
            "--pre-migration",
            action="store_true",
            help="copy to snapshot/pre-migration/, and only if there are migrations to apply",
        )

    def handle(self, *args, pre_migration=False, **options):
        if pre_migration:
            pre_migration_snapshot()
        else:
            nightly_snapshot()
