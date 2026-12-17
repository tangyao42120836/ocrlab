"""With the site served locally, run: python tests/run.py http://localhost:8031/lab/"""
import json, sys, os
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),args=['--no-sandbox'])
    page=browser.new_page(viewport={'width':390,'height':844})
    page.on('pageerror',lambda e: print('pageerror',e,flush=True))
    page.goto(sys.argv[1])
    page.click('#sample')
    for mode in ['original','original','contrast']:
        page.select_option('#mode',mode)
        page.click('[data-run=both]')
        page.wait_for_function("!document.querySelector('[data-run=both]').disabled",timeout=180000)
        print(page.locator('article p').all_text_contents(),flush=True)
    with page.expect_download() as d:page.click('#save')
    out=Path(__file__).with_name('actual.json')
    d.value.save_as(str(out))
    data=json.loads(out.read_text())
    assert all(r.get('lines') for r in data['runs']), 'Empty or failed engine'
    browser.close()
