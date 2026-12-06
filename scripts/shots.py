#!/usr/bin/env python3
"""Screenshot regression: python3 scripts/shots.py [outdir]. Renders title, map select and in-game at three viewports."""
import sys, os
from playwright.sync_api import sync_playwright
out = sys.argv[1] if len(sys.argv) > 1 else '/tmp/shots'
os.makedirs(out, exist_ok=True)
VIEWS = {'phone-land': (727, 392), 'tablet': (1024, 768), 'desktop': (1440, 900)}
URL = 'file://' + os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'dist', 'index.html'))
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
    for name, (w, h) in VIEWS.items():
        pg = b.new_context(viewport={'width': w, 'height': h}).new_page(); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto(URL); pg.wait_for_selector('text=Play'); pg.wait_for_timeout(800)
        pg.screenshot(path=f'{out}/{name}-title.png')
        pg.get_by_text('Play', exact=True).first.click(); pg.wait_for_timeout(1200)
        t = pg.get_by_text('Skip, let me play')
        if t.count(): t.click()
        pg.wait_for_selector('.map-grid', timeout=8000); pg.wait_for_timeout(2000)
        pg.screenshot(path=f'{out}/{name}-maps.png')
        pg.evaluate("document.querySelectorAll('button').forEach(b=>{if(/Got it/.test(b.textContent)) b.click()})")
        pg.locator('.map-card').first.click(); pg.wait_for_timeout(400)
        pg.locator('.diff-btn').first.click(); pg.wait_for_selector('canvas'); pg.wait_for_timeout(1500)
        for _ in range(8):
            s = pg.get_by_text('Skip all tips')
            if s.count(): s.first.click(); pg.wait_for_timeout(250)
            else: break
        pg.wait_for_timeout(600); pg.screenshot(path=f'{out}/{name}-game.png')
        print(name, 'errors:', errs or 'none')
    b.close()
