from pathlib import Path
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--no-sandbox'])
 p=b.new_page(viewport=dict(width=844,height=390),is_mobile=True,has_touch=True,offline=True)
 p.on('pageerror',lambda e:print('err',e))
 p.set_default_timeout(8500)
 p.goto(Path('AtlasPractice.html').resolve().as_uri())
 p.get_by_text('Practice vs').tap()
 p.get_by_text('Roll dice').tap()
 p.wait_for_timeout(1200)
 p.screenshot(path='/tmp/land.png')
 p.get_by_title('Leave table').tap()
 p.get_by_text('Resume practice').tap()
 p.get_by_text('Guest 1 rolled').wait_for()
 print('offline and resume pass')
