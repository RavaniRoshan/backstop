#!/usr/bin/env python3
"""Sitemap-driven verification harness for the Backstop static site.

Usage:
    npm run build
    # serve out/ on port 3001
    python3 scripts/verify-web.py [--base http://localhost:3001] [--only /product]

Checks every URL in sitemap.xml:
  - exported directory exists in out/
  - HTTP 200, real title, non-empty meta description
  - no console errors
  - no horizontal overflow at 1440 / 768 / 390
  - renders in dark mode
Then checks menu keyboard behavior and reduced-motion reveals on the homepage.
Simulated surfaces (/dashboard, /playground) must carry a visible "Simulated" label.
"""

from __future__ import annotations

import argparse
import os
import re
import sys
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path

from playwright.sync_api import sync_playwright

CHROME = os.environ.get(
    "CHROME_PATH",
    "/home/shiva/.cache/ms-playwright/chromium-1234/chrome-linux64/chrome",
)
ROOT = Path(__file__).resolve().parent.parent
SIMULATED_PREFIXES = ("/dashboard", "/playground")


def fetch(path: str) -> str:
    with urllib.request.urlopen(path, timeout=10) as response:
        return response.read().decode("utf-8")


def sitemap_paths(base: str) -> list[str]:
    xml = fetch(f"{base}/sitemap.xml")
    root = ET.fromstring(xml)
    locs = [node.text for node in root.iter() if node.tag.endswith("loc")]
    paths = []
    for loc in locs:
        path = urllib.parse.urlparse(loc).path or "/"
        if path.startswith("/backstop/"):
            path = path[len("/backstop"):]
        paths.append(path)
    return paths


def exported(out_dir: Path, route: str) -> bool:
    relative = route.strip("/")
    target = out_dir / relative / "index.html" if relative else out_dir / "index.html"
    return target.is_file()


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--base", default="http://localhost:3001")
    parser.add_argument("--out-dir", default=str(ROOT / "out"))
    parser.add_argument("--only", default=None, help="prefix filter for routes")
    args = parser.parse_args()

    out_dir = Path(args.out_dir)
    try:
        paths = sitemap_paths(args.base)
    except Exception as error:  # noqa: BLE001 - report and exit
        print(f"FAIL could not read sitemap: {error}")
        return 1

    if args.only:
        paths = [path for path in paths if path.startswith(args.only)]
    if not paths:
        print("FAIL no routes to verify")
        return 1

    failures: list[str] = []
    checked = 0

    def fail(route: str, message: str) -> None:
        failures.append(f"{route}: {message}")

    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=CHROME)

        light = browser.new_context(viewport={"width": 1440, "height": 900})
        mid = browser.new_context(viewport={"width": 768, "height": 900})
        narrow = browser.new_context(viewport={"width": 390, "height": 844})
        dark = browser.new_context(
            viewport={"width": 1440, "height": 900}, color_scheme="dark"
        )
        page = light.new_page()
        mid_page = mid.new_page()
        narrow_page = narrow.new_page()
        dark_page = dark.new_page()

        errors: list[str] = []
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append(str(e)))

        for route in paths:
            url = f"{args.base}{route}"
            if not exported(out_dir, route):
                fail(route, "missing exported index.html")
                continue

            errors.clear()
            try:
                response = page.goto(url, wait_until="load", timeout=20000)
                page.wait_for_timeout(120)
            except Exception as error:  # noqa: BLE001
                fail(route, f"navigation failed: {error}")
                continue

            checked += 1
            if response is None or response.status != 200:
                fail(route, f"status {response.status if response else 'none'}")
                continue

            title = page.title().strip()
            if not title or "404" in title:
                fail(route, "missing or 404 title")

            description = page.locator('head meta[name="description"]').get_attribute("content")
            if not description or len(description.strip()) < 20:
                fail(route, "missing meta description")

            headings = page.locator("h1").count()
            if headings != 1:
                fail(route, f"expected one h1, found {headings}")

            overflow = page.evaluate(
                "document.documentElement.scrollWidth - document.documentElement.clientWidth"
            )
            if overflow > 1:
                fail(route, f"horizontal overflow at 1440: {overflow}px")

            for width, width_page in ((768, mid_page), (390, narrow_page)):
                try:
                    width_page.goto(url, wait_until="load", timeout=20000)
                    width_page.wait_for_timeout(100)
                except Exception as error:  # noqa: BLE001
                    fail(route, f"navigation at {width} failed: {error}")
                    continue
                overflow = width_page.evaluate(
                    "document.documentElement.scrollWidth - document.documentElement.clientWidth"
                )
                if overflow > 1:
                    fail(route, f"horizontal overflow at {width}: {overflow}px")

            if errors:
                fail(route, f"console errors: {errors[0]}")

            try:
                dark_page.goto(url, wait_until="load", timeout=20000)
                dark_page.wait_for_timeout(80)
                if dark_page.locator("h1").count() != 1:
                    fail(route, "dark mode: missing h1")
                overflow = dark_page.evaluate(
                    "document.documentElement.scrollWidth - document.documentElement.clientWidth"
                )
                if overflow > 1:
                    fail(route, f"dark mode overflow: {overflow}px")
            except Exception as error:  # noqa: BLE001
                fail(route, f"dark mode navigation failed: {error}")

            if route.startswith(SIMULATED_PREFIXES):
                text = page.locator("body").inner_text().lower()
                if "simulated" not in text:
                    fail(route, "simulated-data label missing")

        # Menu keyboard behavior on the homepage.
        try:
            page.goto(f"{args.base}/", wait_until="load")
            page.wait_for_timeout(200)
            trigger = page.locator("button.nav-trigger").first
            trigger.hover()
            page.wait_for_timeout(250)
            if page.locator(".mega").count() != 1:
                fail("/", "mega menu did not open on hover")
            page.keyboard.press("Escape")
            page.wait_for_timeout(200)
            if page.locator(".mega").count() != 0:
                fail("/", "Escape did not close the menu")
            focused = page.evaluate("document.activeElement?.textContent?.trim()")
            if focused != "Product":
                fail("/", f"focus not restored to trigger (got {focused!r})")
        except Exception as error:  # noqa: BLE001
            fail("/", f"menu keyboard check failed: {error}")

        # Reduced motion: reveal content must still be visible.
        reduce = browser.new_context(
            viewport={"width": 1440, "height": 900}, reduced_motion="reduce"
        )
        reduce_page = reduce.new_page()
        try:
            reduce_page.goto(f"{args.base}/", wait_until="load")
            reduce_page.wait_for_timeout(500)
            opacity = reduce_page.evaluate(
                """() => {
                    const el = document.querySelector('[data-reveal]');
                    return el ? Number(getComputedStyle(el).opacity) : 1;
                }"""
            )
            if opacity < 0.9:
                fail("/", f"reduced-motion reveal hidden (opacity {opacity})")
        except Exception as error:  # noqa: BLE001
            fail("/", f"reduced-motion check failed: {error}")
        finally:
            reduce.close()

        light.close()
        mid.close()
        narrow.close()
        dark.close()
        browser.close()

    if failures:
        print(f"FAIL {len(failures)} issue(s) across {checked} route(s)")
        for item in failures[:60]:
            print(f"  - {item}")
        if len(failures) > 60:
            print(f"  … {len(failures) - 60} more")
        return 1

    print(f"PASS {checked} routes")
    return 0


if __name__ == "__main__":
    sys.exit(main())
