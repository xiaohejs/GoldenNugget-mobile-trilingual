#!/usr/bin/env python3
"""Build the Cyanide Terminus RepoTweaks JSON feed from tweaks/*.js metadata."""

from __future__ import annotations

import json
import os
import re
import sys
from pathlib import Path
from urllib.parse import quote

ROOT = Path(__file__).resolve().parent.parent
META_RE = re.compile(r"^\s*//\s*@repo-([A-Za-z][A-Za-z0-9]*)\s+(.+?)\s*$")
FIELDS = (
    "id",
    "name",
    "description",
    "version",
    "author",
    "symbol",
    "minIOS",
    "maxIOS",
    "compatibilityNote",
    "unsupportedMessage",
)
REQUIRED = ("id", "name", "description", "version")


def fail(message: str) -> None:
    print(f"error: {message}", file=sys.stderr)
    raise SystemExit(1)


def load_config() -> dict:
    path = ROOT / "source-config.json"
    if not path.is_file():
        fail(f"missing {path}")
    try:
        config = json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        fail(f"invalid source-config.json: {exc}")
    if not isinstance(config, dict):
        fail("source-config.json must contain an object")
    for key in ("repoName", "author"):
        if not isinstance(config.get(key), str) or not config[key].strip():
            fail(f"source-config.json needs a non-empty {key}")
    return config


def metadata_for(file: Path) -> dict:
    meta: dict[str, str] = {}
    for line in file.read_text(encoding="utf-8").splitlines():
        match = META_RE.match(line)
        if not match:
            continue
        key, value = match.groups()
        if key in FIELDS:
            meta[key] = value.strip()
    return meta


def main() -> None:
    config = load_config()
    tweaks_dir = ROOT / "tweaks"
    files = sorted(tweaks_dir.glob("*.js"))
    if not files:
        fail("tweaks/ contains no .js files")

    repository = os.environ.get("GITHUB_REPOSITORY", "").strip()
    branch = os.environ.get("GITHUB_REF_NAME", "").strip()
    if repository and branch:
        base_url = f"https://raw.githubusercontent.com/{repository}/refs/heads/{branch}"
    else:
        base_url = str(config.get("baseURL", "")).rstrip("/")
    if not base_url.startswith("https://"):
        fail("source-config.json baseURL must be an HTTPS URL")

    tweaks = []
    seen_ids: set[str] = set()
    for file in files:
        meta = metadata_for(file)
        stem = file.stem
        slug = re.sub(r"[^a-z0-9]+", "-", stem.lower()).strip("-") or "tweak"
        values = {
            "id": meta.get("id") or f"xiaohejs.{slug}",
            "name": meta.get("name") or stem,
            "description": meta.get("description") or "No description.",
            "version": meta.get("version") or "1.0.0",
        }
        for optional in FIELDS:
            if optional in meta:
                values[optional] = meta[optional]
        for required in REQUIRED:
            if not values[required].strip():
                fail(f"{file}: missing @repo-{required}")
        if values["id"] in seen_ids:
            fail(f"duplicate tweak id: {values['id']} ({file.name})")
        seen_ids.add(values["id"])
        values["scriptURL"] = f"{base_url}/tweaks/{quote(file.name)}"
        ordered = {}
        for key in FIELDS:
            if key in values and values[key]:
                ordered[key] = values[key]
        ordered["scriptURL"] = values["scriptURL"]
        tweaks.append(ordered)

    source = {
        "repoName": config["repoName"],
        "author": config["author"],
        "tweaks": tweaks,
    }
    output = ROOT / "repotweaks.json"
    output.write_text(json.dumps(source, indent=2, ensure_ascii=False) + "\n",
                      encoding="utf-8")
    print(f"wrote {output} with {len(tweaks)} tweak(s)")
    for tweak in tweaks:
        print(f"  {tweak['id']} {tweak['version']} -> {tweak['scriptURL']}")


if __name__ == "__main__":
    main()
