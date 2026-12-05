"""
Replace the local database with the newest nightly backup on the NAS, for testing against
real data (`yarn db:pull`). The previous local database is kept next to it as
db.sqlite3.before-pull.

Reaches the NAS through the server over SSH (`ssh austin`, from your SSH config); set
DB_PULL_HOST or DB_PULL_DIR to look elsewhere. Stop `yarn dev` first: Django holds the
database open.
"""

import os
import shutil
import subprocess
import sys
import tarfile
import tempfile
from pathlib import Path

HOST = os.environ.get("DB_PULL_HOST", "austin")
DIR = os.environ.get("DB_PULL_DIR", "/mnt/nas/minecraft/server-state/nhl-fantasy")
BACKEND = Path(__file__).resolve().parent.parent
LOCAL = Path(os.environ.get("DATA_DIR", BACKEND / ".data")) / "db.sqlite3"


def run(*args):
    return subprocess.run(args, check=True, capture_output=True, text=True).stdout


def main():
    newest = run("ssh", HOST, f"ls -1t {DIR}/nhl-fantasy_*.tar.gz | head -n 1").strip()
    if not newest:
        sys.exit(f"No backups found in {HOST}:{DIR}")
    print(f"Newest backup: {newest}")

    with tempfile.TemporaryDirectory(prefix="nhl-fantasy-pull-") as work:
        archive = Path(work) / "backup.tar.gz"
        run("scp", "-q", f"{HOST}:{newest}", str(archive))
        # The archive holds backup/data/snapshot/db.sqlite3 (and pre-migration/ copies),
        # as the backup container sees them.
        with tarfile.open(archive) as tar:
            member = next(
                (m for m in tar.getmembers() if m.name.endswith("snapshot/db.sqlite3")), None
            )
            if member is None:
                sys.exit(f"No snapshot/db.sqlite3 in {newest}")
            member.name = "db.sqlite3"
            tar.extract(member, work, filter="data")

        LOCAL.parent.mkdir(parents=True, exist_ok=True)
        try:
            if LOCAL.exists():
                os.replace(LOCAL, LOCAL.with_name("db.sqlite3.before-pull"))
            shutil.copyfile(Path(work) / "db.sqlite3", LOCAL)
        except PermissionError:
            sys.exit("The database is in use: stop `yarn dev` and try again.")
    print(f"Replaced {LOCAL} (the old one is db.sqlite3.before-pull).")
    print("Django applies any newer migrations when `yarn dev` starts.")


if __name__ == "__main__":
    main()
