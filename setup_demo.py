"""Generate local credentials once, then build and run just this Compose project."""
import os
from pathlib import Path
import secrets
import subprocess
import sys

ROOT = Path(__file__).resolve().parent


def configure():
    path = ROOT / ".env"
    if path.exists():
        if "=replace_" in path.read_text():
            raise SystemExit("Complete the placeholders in .env before starting.")
        return
    content = (ROOT / ".env.example").read_text()
    for key in ("db_password", "admin_password", "api_key", "api_secret"):
        content = content.replace("replace_" + key, secrets.token_hex(16))
    with os.fdopen(os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600), "w") as handle:
        handle.write(content)
    print("Created .env. Keep it private and retain it with these local volumes.", flush=True)


if __name__ == "__main__":
    os.chdir(ROOT)
    configure()
    if "--configure-only" not in sys.argv:
        subprocess.run(["docker", "compose", "up", "-d", "--build", "--wait",
                        "--wait-timeout", "900"], check=True)
        subprocess.run(["docker", "compose", "ps"], check=True)
