"""
Capture les rendus 3D du studio (route /studio du serveur de développement).

Usage :
  python3 scripts/render_studio.py <base_url> <sortie.png> <largeur> <hauteur> "<paramètres>"
  ex. python3 scripts/render_studio.py http://localhost:3100 /tmp/a.png 1200 800 "mode=hero&p=1.5&q=low"

Avec un seul argument JSON (liste de rendus), enchaîne les captures et convertit en WebP :
  python3 scripts/render_studio.py <base_url> --batch rendus.json
Dépendances : playwright, pillow
"""
import asyncio
import base64
import json
import os
import sys

from playwright.async_api import async_playwright
from PIL import Image

CHROME_ARGS = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"]


async def capture(browser, base, params, out, width, height, alpha=False, timeout=240000):
    ctx = await browser.new_context(viewport={"width": width, "height": height}, device_scale_factor=1)
    page = await ctx.new_page()
    logs = []
    page.on("console", lambda m: logs.append(f"{m.type}: {m.text}") if m.type in ("error", "warning") else None)
    page.on("pageerror", lambda e: logs.append(f"pageerror: {e}"))
    await page.goto(f"{base}/studio?{params}", wait_until="domcontentloaded")
    await page.wait_for_function("window.__studioReady === true", timeout=timeout)
    if alpha:
        data = await page.evaluate("document.querySelector('canvas').toDataURL('image/png')")
        with open(out, "wb") as f:
            f.write(base64.b64decode(data.split(",", 1)[1]))
    else:
        # La zone de rendu occupe toute la fenêtre : capture directe, sans attendre la stabilité
        await page.screenshot(path=out, timeout=timeout)
    extra = await page.evaluate("JSON.stringify(window.__studioData ?? null)")
    await ctx.close()
    for line in logs[:12]:
        print("   ", line[:220])
    return json.loads(extra)


def to_webp(png, webp, size=None, quality=86):
    im = Image.open(png)
    if size:
        im = im.resize(size, Image.LANCZOS)
    im.save(webp, "WEBP", quality=quality, method=6)


async def main():
    base = sys.argv[1]
    async with async_playwright() as p:
        browser = await p.chromium.launch(executable_path="/usr/bin/google-chrome", args=CHROME_ARGS)
        if sys.argv[2] == "--batch":
            jobs = json.load(open(sys.argv[3]))
            results = {}
            for job in jobs:
                png = job["out"].rsplit(".", 1)[0] + ".png"
                tmp = png if job["out"].endswith(".png") else f"/tmp/studio-{os.path.basename(png)}"
                print("→", job["out"])
                data = await capture(browser, base, job["params"], tmp, job["width"], job["height"], job.get("alpha", False))
                if job["out"].endswith(".webp"):
                    size = tuple(job["size"]) if "size" in job else None
                    to_webp(tmp, job["out"], size, job.get("quality", 86))
                if data is not None:
                    results[job["out"]] = data
            if results:
                print(json.dumps(results))
        else:
            out, w, h, params = sys.argv[2], int(sys.argv[3]), int(sys.argv[4]), sys.argv[5]
            alpha = len(sys.argv) > 6 and sys.argv[6] == "alpha"
            data = await capture(browser, base, params, out, w, h, alpha)
            if data is not None:
                print(json.dumps(data))
        await browser.close()


asyncio.run(main())
