# /// script
# requires-python = ">=3.15"
# dependencies = [
#     "httpx2>=2.18.1",
# ]
# ///
"""Aktualisiert repos.json aus der GitHub-API (öffentliche Repos ohne Forks)."""

import json
import os
import sys
from pathlib import Path

import httpx2

USER = "wlanboy"
OUTPUT = Path(__file__).parent / "repos.json"
# Abbruch, wenn weniger Repos als dieser Anteil der bisherigen Datei übrig bleiben.
MIN_REPO_RATIO = 2 / 3


def fetch_repos(user: str) -> list[dict]:
    headers = {"Accept": "application/vnd.github+json"}
    if token := os.getenv("GITHUB_TOKEN"):
        headers["Authorization"] = f"Bearer {token}"

    repos: list[dict] = []
    page = 1
    with httpx2.Client(headers=headers, timeout=15) as client:
        while True:
            response = client.get(
                f"https://api.github.com/users/{user}/repos",
                params={"per_page": 100, "type": "public", "page": page},
            )
            response.raise_for_status()
            data = response.json()
            repos.extend(data)
            if len(data) < 100:
                return repos
            page += 1


def to_entry(repo: dict) -> dict:
    return {
        "d": repo["description"] or "",
        "l": repo["language"] or "",
        "n": repo["name"],
        # Monat des letzten Push (JJJJ-MM); Monatsgenauigkeit hält die täglichen Commits klein.
        "p": (repo["pushed_at"] or "")[:7],
        "s": repo["size"],
        "st": repo["stargazers_count"],
        "y": int(repo["created_at"][:4]),
    }


def main() -> None:
    entries = sorted(
        (to_entry(r) for r in fetch_repos(USER) if not r["fork"]),
        key=lambda e: e["n"].lower(),
    )

    if OUTPUT.exists():
        old = len(json.loads(OUTPUT.read_text(encoding="utf-8")))
        if len(entries) < old * MIN_REPO_RATIO:
            sys.exit(f"[ERROR] Nur {len(entries)} statt bisher {old} Repos, schreibe nichts.")

    text = "[\n" + ",\n".join(json.dumps(e, ensure_ascii=False) for e in entries) + "\n]\n"
    if OUTPUT.exists() and OUTPUT.read_text(encoding="utf-8") == text:
        print("Keine Änderungen")
        return
    OUTPUT.write_text(text, encoding="utf-8")
    print(f"{len(entries)} Repos nach {OUTPUT.name} geschrieben")


if __name__ == "__main__":
    main()
