"""
Flow B — Manual GitHub & LeetCode Sync Script (Runs in GitHub Actions)
======================================================================
Reads the existing `portfolio.json` directly from AWS S3, fetches live:
  1. ONLY the explicitly allowlisted GitHub repositories in `TRACKED_REPOS`
     (supports BOTH public and private repos when `GH_PAT` has `repo` scope).
  2. LeetCode Public GraphQL API stats (`LEETCODE_USERNAME`).

Updates ONLY GitHub & LeetCode fields directly in `s3://<bucket>/portfolio.json`:
  - Matches `featuredProjects` deterministically via their explicit `github` /
    `githubRepo` URLs or `TRACKED_REPOS` mapping (NO LLM/OpenRouter or fuzzy matching).
  - Never deletes existing `featuredProjects` from `portfolio.json`.
  - Sets `otherRepos` strictly to allowlisted repos in `TRACKED_REPOS` that are
    not mapped to any featured project.
  - Updates GitHub primary languages in `skills` and `leetcode` stats.

Validates with Pydantic v2 (`schemas.PortfolioData`) and writes `portfolio.json`
EXCLUSIVELY back to S3 — no duplicate copy is stored in the Git repository.

Never invokes AWS Textract or Bedrock (those run only inside Lambda Flow A).

Required Environment Variables:
  - AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, AWS_REGION
  - S3_BUCKET_NAME
  - GH_PAT              (classic PAT with `repo` scope to read private repos too)
  - LEETCODE_USERNAME

Optional Environment Variables:
  - S3_PORTFOLIO_KEY    (default: "portfolio.json")
  - CLOUDFRONT_DOMAIN   (default: "https://d2ngt11nqy98uh.cloudfront.net")
"""

from __future__ import annotations

import json
import logging
import os
import re
import sys
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
from urllib.parse import urlparse

import boto3
import requests
from botocore.exceptions import ClientError

from schemas import PortfolioData

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
)
logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Explicit GitHub Repository Allowlist & Project Mapping
# ---------------------------------------------------------------------------
# Add/remove repositories here to control which repos are synced into
# portfolio.json (works for BOTH public and private repos if GH_PAT allows).
#
# Each key is "owner/repo".
# Each value maps the repo to:
#   - "headings": list of exact `heading` values in `featuredProjects` that
#                 belong to this repo (leave empty [] to include in `otherRepos`).
#
TRACKED_REPOS: Dict[str, Dict[str, List[str]]] = {
    "goyal-Dushi/docsdrive": {
        "headings": ["Docs Drive"],
    },
    "goyal-Dushi/block-maps": {
        "headings": ["Block Maps"],
    },
    "goyal-Dushi/style-compare": {
        "headings": ["LibCompare"],
    },
    "goyal-Dushi/frontend-designs": {
        "headings": ["Splitter", "Rock, Paper & Scissor", "Advice Generator"],
    },
}

# Configuration
S3_BUCKET_NAME = os.environ["S3_BUCKET_NAME"]
S3_PORTFOLIO_KEY = os.environ.get("S3_PORTFOLIO_KEY", "portfolio.json")
CLOUDFRONT_DOMAIN = os.environ.get(
    "CLOUDFRONT_DOMAIN", "https://d2ngt11nqy98uh.cloudfront.net"
).rstrip("/")
GH_PAT = os.environ.get("GH_PAT", "")
LEETCODE_USERNAME = os.environ.get("LEETCODE_USERNAME", "")

s3_client = boto3.client("s3")


def _normalize(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "", text.lower())


def extract_repo_slug(value: Any) -> Optional[str]:
    """
    Extracts canonical `owner/repo` slug from:
      - "owner/repo"
      - "https://github.com/owner/repo"
      - "https://github.com/owner/repo/tree/main/src/pages/TipGenerator"
      - {"repoUrl": "https://github.com/owner/repo", ...}
    """
    raw = ""
    if isinstance(value, str):
        raw = value.strip()
    elif isinstance(value, dict):
        raw = str(value.get("repoUrl") or "").strip()

    if not raw:
        return None

    if raw.startswith(("http://", "https://")):
        parsed = urlparse(raw)
        if "github.com" not in parsed.netloc.lower():
            return None
        parts = [p for p in parsed.path.strip("/").split("/") if p]
        if len(parts) >= 2:
            return f"{parts[0]}/{parts[1].removesuffix('.git')}"
        return None

    parts = [p for p in raw.strip("/").split("/") if p]
    if len(parts) == 2:
        return f"{parts[0]}/{parts[1].removesuffix('.git')}"
    return None


# ---------------------------------------------------------------------------
# 1. S3 Read / Write (Single Source of Truth)
# ---------------------------------------------------------------------------

def load_portfolio_from_s3() -> Dict[str, Any]:
    logger.info("Reading s3://%s/%s", S3_BUCKET_NAME, S3_PORTFOLIO_KEY)
    try:
        resp = s3_client.get_object(Bucket=S3_BUCKET_NAME, Key=S3_PORTFOLIO_KEY)
        return json.loads(resp["Body"].read().decode("utf-8"))
    except ClientError as exc:
        logger.error("Failed to read portfolio.json from S3: %s", exc)
        sys.exit(1)


def list_icon_keys() -> List[str]:
    keys: List[str] = []
    try:
        paginator = s3_client.get_paginator("list_objects_v2")
        for page in paginator.paginate(Bucket=S3_BUCKET_NAME, Prefix="icons/"):
            for obj in page.get("Contents", []):
                key = obj.get("Key", "")
                if key and not key.endswith("/"):
                    keys.append(key)
    except ClientError as exc:
        logger.warning("Could not list icons/ prefix in S3: %s", exc)
    return keys


def match_icon_url(name: str, icon_keys: List[str]) -> Optional[str]:
    target = _normalize(name)
    for key in icon_keys:
        base = os.path.splitext(os.path.basename(key))[0]
        norm = _normalize(base)
        if norm and (target == norm or target in norm or norm in target):
            return f"{CLOUDFRONT_DOMAIN}/{key}"
    return None


def write_portfolio_to_s3(data: Dict[str, Any]) -> None:
    # Validate schema strictly before overwriting the live production JSON
    validated = PortfolioData.model_validate(data)
    payload = json.dumps(validated.model_dump(), indent=2, ensure_ascii=False).encode("utf-8")

    s3_client.put_object(
        Bucket=S3_BUCKET_NAME,
        Key=S3_PORTFOLIO_KEY,
        Body=payload,
        ContentType="application/json",
        CacheControl="max-age=300",
    )
    logger.info("Updated s3://%s/%s (%d bytes)", S3_BUCKET_NAME, S3_PORTFOLIO_KEY, len(payload))


# ---------------------------------------------------------------------------
# 2. GitHub GraphQL API (Explicit Allowlist Only — Supports Private Repos)
# ---------------------------------------------------------------------------

def _build_repos_query(slugs: List[str]) -> str:
    """
    Builds a single GraphQL query fetching ONLY the specified `owner/repo`
    repositories using aliases. Supports private repos when GH_PAT has `repo` scope.
    """
    fields: List[str] = []
    for idx, slug in enumerate(slugs):
        owner, name = slug.split("/", 1)
        fields.append(
            f"""
            repo_{idx}: repository(owner: "{owner}", name: "{name}") {{
              nameWithOwner
              name
              description
              url
              homepageUrl
              isPrivate
              stargazerCount
              forkCount
              pushedAt
              primaryLanguage {{ name }}
              repositoryTopics(first: 8) {{
                nodes {{ topic {{ name }} }}
              }}
            }}
            """
        )
    return "query {\n" + "\n".join(fields) + "\n}"


def fetch_tracked_github_repos(slugs: List[str]) -> List[Dict[str, Any]]:
    if not GH_PAT:
        logger.warning("GH_PAT not set; skipping GitHub fetch.")
        return []
    if not slugs:
        logger.warning("No repositories listed in TRACKED_REPOS; skipping GitHub fetch.")
        return []

    query = _build_repos_query(slugs)
    resp = requests.post(
        "https://api.github.com/graphql",
        headers={
            "Authorization": f"Bearer {GH_PAT}",
            "Accept": "application/vnd.github+json",
        },
        json={"query": query},
        timeout=30,
    )
    resp.raise_for_status()
    payload = resp.json()
    if payload.get("errors"):
        logger.warning("GitHub GraphQL returned errors (check GH_PAT scope for private repos): %s", payload["errors"])

    data = payload.get("data") or {}
    repos: List[Dict[str, Any]] = []
    for repo in data.values():
        if not repo or not repo.get("nameWithOwner"):
            continue
        topics = [
            n["topic"]["name"]
            for n in (repo.get("repositoryTopics") or {}).get("nodes") or []
            if n and n.get("topic")
        ]
        repos.append({
            "nameWithOwner": repo["nameWithOwner"],
            "name": repo.get("name", ""),
            "description": repo.get("description"),
            "url": repo.get("url", ""),
            "homepageUrl": repo.get("homepageUrl") or None,
            "isPrivate": bool(repo.get("isPrivate", False)),
            "stargazerCount": int(repo.get("stargazerCount") or 0),
            "forkCount": int(repo.get("forkCount") or 0),
            "primaryLanguage": (repo.get("primaryLanguage") or {}).get("name"),
            "pushedAt": repo.get("pushedAt"),
            "topics": topics,
        })

    logger.info("Fetched %d of %d tracked GitHub repositories", len(repos), len(slugs))
    return repos


# ---------------------------------------------------------------------------
# 3. LeetCode Public GraphQL API (graceful failure on rate limits)
# ---------------------------------------------------------------------------

LEETCODE_QUERY = """
query($username: String!) {
  matchedUser(username: $username) {
    submitStatsGlobal {
      acSubmissionNum {
        difficulty
        count
      }
    }
    badges {
      displayName
    }
  }
  userContestRanking(username: $username) {
    rating
  }
}
"""


def fetch_leetcode_stats() -> Optional[Dict[str, Any]]:
    if not LEETCODE_USERNAME:
        logger.warning("LEETCODE_USERNAME not set; skipping LeetCode fetch.")
        return None

    try:
        resp = requests.post(
            "https://leetcode.com/graphql",
            headers={
                "Content-Type": "application/json",
                "Referer": f"https://leetcode.com/{LEETCODE_USERNAME}/",
                "User-Agent": "dgwebdex-portfolio-sync/1.0",
            },
            json={"query": LEETCODE_QUERY, "variables": {"username": LEETCODE_USERNAME}},
            timeout=20,
        )
        if resp.status_code != 200:
            logger.warning("LeetCode returned HTTP %d; preserving existing stats.", resp.status_code)
            return None

        data = (resp.json() or {}).get("data") or {}
        user = data.get("matchedUser")
        if not user:
            logger.warning("LeetCode user %s not found; preserving existing stats.", LEETCODE_USERNAME)
            return None

        counts = {"All": 0, "Easy": 0, "Medium": 0, "Hard": 0}
        for entry in (user.get("submitStatsGlobal") or {}).get("acSubmissionNum") or []:
            diff = entry.get("difficulty")
            if diff in counts:
                counts[diff] = int(entry.get("count") or 0)

        rating = (data.get("userContestRanking") or {}).get("rating")
        badges = [b.get("displayName", "") for b in (user.get("badges") or []) if b.get("displayName")]

        stats = {
            "username": LEETCODE_USERNAME,
            "totalSolved": counts["All"],
            "easy": counts["Easy"],
            "medium": counts["Medium"],
            "hard": counts["Hard"],
            "contestRating": float(rating) if rating is not None else None,
            "badges": badges,
        }
        logger.info("Fetched LeetCode stats: %d total solved", stats["totalSolved"])
        return stats
    except Exception as exc:
        logger.warning("LeetCode fetch failed gracefully (%s); preserving existing stats.", exc)
        return None


# ---------------------------------------------------------------------------
# 4. Deterministic Merge (Allowlisted Repos + LeetCode Fields Only)
# ---------------------------------------------------------------------------

def merge_stats(
    portfolio: Dict[str, Any],
    repos: List[Dict[str, Any]],
    leetcode: Optional[Dict[str, Any]],
    icon_keys: List[str],
) -> Dict[str, Any]:
    # Case-insensitive lookup for fetched repos
    repo_by_slug = {r["nameWithOwner"].lower(): r for r in repos}
    matched_slugs: set[str] = set()

    # Build reverse lookup from normalized project heading -> tracked repo slug
    heading_to_slug: Dict[str, str] = {}
    for slug, cfg in TRACKED_REPOS.items():
        for heading in cfg.get("headings", []):
            heading_to_slug[_normalize(heading)] = slug.lower()

    # Enrich existing featuredProjects deterministically without removing any
    for proj in portfolio.get("featuredProjects", []):
        norm_heading = _normalize(proj.get("heading", ""))
        slug = (
            extract_repo_slug(proj.get("githubRepo"))
            or extract_repo_slug(proj.get("github"))
            or heading_to_slug.get(norm_heading)
        )

        if slug and slug.lower() in repo_by_slug:
            repo = repo_by_slug[slug.lower()]
            matched_slugs.add(slug.lower())
            # Preserve deep subfolder link in `githubRepo` if already provided
            if not proj.get("githubRepo"):
                proj["githubRepo"] = repo["nameWithOwner"]
            proj["source"] = "both"
            proj["github"] = {
                "repoUrl": repo["url"],
                "liveUrl": repo.get("homepageUrl"),
                "stars": repo["stargazerCount"],
                "forks": repo.get("forkCount", 0),
                "primaryLanguage": repo.get("primaryLanguage"),
                "lastPushedAt": repo.get("pushedAt"),
            }
        # If no match was fetched, keep existing project fields intact

    # Only include allowlisted repos from TRACKED_REPOS not already mapped to featuredProjects
    portfolio["otherRepos"] = [
        r for r in repos if r["nameWithOwner"].lower() not in matched_slugs
    ]

    # Merge GitHub primary languages from tracked repos into skills
    gh_languages = {r["primaryLanguage"] for r in repos if r.get("primaryLanguage")}
    skills = portfolio.get("skills", [])
    skills_by_norm = {_normalize(s["name"]): s for s in skills}

    for lang in sorted(gh_languages):
        norm = _normalize(lang)
        if norm in skills_by_norm:
            skills_by_norm[norm]["source"] = "both"
        else:
            skills_by_norm[norm] = {
                "name": lang,
                "pillar": "Backend & AI",
                "imgSrc": match_icon_url(lang, icon_keys),
                "source": "github",
            }
    portfolio["skills"] = list(skills_by_norm.values())

    # Update LeetCode only if fetch succeeded
    if leetcode is not None:
        portfolio["leetcode"] = leetcode

    portfolio["lastUpdated"] = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    return portfolio


def main() -> None:
    portfolio = load_portfolio_from_s3()
    icon_keys = list_icon_keys()
    repos = fetch_tracked_github_repos(list(TRACKED_REPOS.keys()))
    leetcode = fetch_leetcode_stats()

    updated = merge_stats(portfolio, repos, leetcode, icon_keys)
    write_portfolio_to_s3(updated)
    logger.info("GitHub & LeetCode sync complete.")


if __name__ == "__main__":
    main()
