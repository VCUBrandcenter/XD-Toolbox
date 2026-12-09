#!/usr/bin/env python3
"""Generate docs/index.md and llms.txt from README.md.

README.md is the single source of truth. Run this after editing it:

    python3 scripts/build_site.py

A GitHub Action (.github/workflows/sync-site.yml) also runs it on every push.
Standard library only, so it runs anywhere Python 3.8+ is installed.
"""
from __future__ import annotations

import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
README = ROOT / "README.md"
SITE_URL = "https://vcubrandcenter.github.io/XD-Toolbox"
REPO_URL = "https://github.com/VCUBrandcenter/XD-Toolbox"

ENTRY = re.compile(r"^\s*- \[(?P<name>.+?)\]\((?P<url>https?://[^)\s]+)\)\s*-?\s*(?P<desc>.*)$")


def parse(readme: str):
    """Return (intro_lines, stages) where stages = [(stage, blurb, [(category, blurb, [entries])])]."""
    stages = []
    lines = readme.splitlines()
    start = next(i for i, l in enumerate(lines) if l.startswith("## ") and l != "## Contents"
                 and i > next(j for j, m in enumerate(lines) if m == "## Contents"))
    for line in lines[start:]:
        if line.startswith("## "):
            stages.append([line[3:].strip(), "", []])
        elif line.startswith("### "):
            stages[-1][2].append([line[4:].strip(), "", []])
        elif re.match(r"^\*[^*].*\*$", line.strip()):
            target = stages[-1][2][-1] if stages[-1][2] else stages[-1]
            target[1] = line.strip().strip("*")
        else:
            m = ENTRY.match(line)
            if m and stages and stages[-1][2]:
                stages[-1][2][-1][2].append(m.groupdict())
    return lines[:start], stages, "\n".join(lines[start:])


def build_index(body: str) -> str:
    front = (
        "---\n"
        "layout: default\n"
        "title: XD Toolbox\n"
        "image: /assets/img/og.png\n"
        "# GENERATED FILE: edit README.md, then run `python3 scripts/build_site.py`.\n"
        "---\n\n"
    )
    return front + body.strip() + "\n"


def plain(text: str) -> str:
    """Strip markdown links/emphasis for llms.txt descriptions."""
    text = re.sub(r"\[([^\]]+)\]\(([^)]+)\)", r"\1 (\2)", text)
    return text.replace("__", "").replace("**", "").strip()


def build_llms(stages) -> str:
    total = sum(len(c[2]) for s in stages for c in s[2])
    out = [
        "# XD Toolbox",
        "",
        "> A curated, human-maintained list of tools and resources for experience design (XD), "
        "UX research, strategy, prototyping and advertising, organized by the Lean UX stages "
        "Research, Strategy, Design and Evaluate. Maintained for VCU Brandcenter students.",
        "",
        f"There are {total} resources. Links were last checked in December 2026. Tools that are "
        "not free are marked (Paid) or (Freemium). Each entry reads: `[Name](url): description`. "
        f"The human-readable, searchable version is at {SITE_URL}/ and the source is README.md in {REPO_URL}.",
        "",
    ]
    for stage, blurb, cats in stages:
        if stage == "Extras":
            continue
        out += _llms_stage(stage, blurb, cats)
    out += ["## Optional", ""]
    extras = next((s for s in stages if s[0] == "Extras"), None)
    if extras:
        for cat, cblurb, entries in extras[2]:
            for e in entries:
                out.append(f"- [{e['name']}]({e['url']}): {plain(e['desc'])} (Extras / {cat})")
    out += [
        f"- [README source]({REPO_URL.replace('github.com', 'raw.githubusercontent.com')}/master/README.md): Raw markdown of the full list",
        f"- [Contribution guidelines]({REPO_URL}/blob/master/CONTRIBUTING.md): How to suggest or remove a resource",
        "",
    ]
    return "\n".join(out)


def _llms_stage(stage, blurb, cats):
    out = [f"## {stage}", ""]
    if blurb:
        out += [blurb, ""]
    for cat, cblurb, entries in cats:
        out.append(f"### {cat}")
        out.append("")
        if cblurb:
            out += [cblurb, ""]
        for e in entries:
            out.append(f"- [{e['name']}]({e['url']}): {plain(e['desc'])}")
        out.append("")
    return out


def main() -> None:
    _, stages, body = parse(README.read_text(encoding="utf-8"))
    (ROOT / "docs" / "index.md").write_text(build_index(body), encoding="utf-8")
    llms = build_llms(stages)
    (ROOT / "llms.txt").write_text(llms, encoding="utf-8")
    (ROOT / "docs" / "llms.txt").write_text(llms, encoding="utf-8")
    n = sum(len(c[2]) for s in stages for c in s[2])
    print(f"Built docs/index.md, llms.txt and docs/llms.txt ({len(stages)} stages, {n} resources)")


if __name__ == "__main__":
    main()
