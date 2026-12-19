"""Optional Playwright smoke tests. Run against a local candidate, never the live site.
Example: python tools/site/tests/devices.py ../release webkit
Requires Python Playwright and the selected engine. Remote frames are test fixtures.
"""
import argparse
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit
from playwright.sync_api import sync_playwright

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

def check(engine, site, browser_path=None):
    args = {"executable_path":browser_path} if browser_path else {}
    browser=engine.launch(**args)
    results=[]
    for width,height,lang in [(320,568,"pl"),(390,844,"en"),(844,390,"pl"),(768,1024,"en"),(1440,900,"pl")]:
        phone=width<=844
        options=dict(viewport=dict(width=width,height=height),has_touch=phone,
                     device_scale_factor=2 if phone else 1, locale='pl-PL' if lang=='pl' else 'en-GB')
        if engine.name!='firefox':
            options["is_mobile"]=phone
        ctx=browser.new_context(**options)
        page=ctx.new_page()
        page.set_default_timeout(7500)
        errs=[]
        requests=[]
        def route(r):
            u=urlsplit(r.request.url)
            if r.request.url.startswith(site+'/'):
                return r.continue_()
            if u.netloc in ('www.youtube-nocookie.com','open.spotify.com') and u.path.startswith('/embed/'):
                assert r.request.resource_type=='document'
                requests.append(r.request.url)
                return r.fulfill(content_type='text/html',body='<title>Offline fixture</title>')
            errs.append(u.netloc)
            r.abort()
        page.route('**/*',route)
        page.on('pageerror',lambda exc:errs.append(str(exc)))
        def press(locator):
            if phone:
                locator.tap()
            else:
                locator.click()
        def fit():
            page.evaluate('document.fonts.ready')
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),(page.url,width)
        def visit(path):
            assert page.goto(site+path).status==200
            fit()
        pl=lang=='pl'
        visit('/pl/' if pl else '/')
        page.fill('#start-query','polsko trwaj')
        result=page.locator('#suggestions a').first
        result.wait_for()
        track=('/utwory/' if pl else '/tracks/')+'polsko-trwaj/'
        assert result.get_attribute('href')==track
        press(result)
        page.wait_for_url(site+track)
        fit()
        assert not requests and not page.locator('iframe').count()
        yt=page.locator('[data-service=youtube]')
        sp=page.locator('[data-service=spotify]')
        box=page.locator('.stream-stage')
        frame=page.locator('.stream-slot iframe')
        press(yt)
        frame.wait_for()
        size=frame.bounding_box()
        assert min(size['width'],size['height'])>=200 and frame.count()==1
        assert 'S_bwv3_ed2U?' in frame.get_attribute('src')
        assert frame.get_attribute('referrerpolicy')=='strict-origin-when-cross-origin'
        assert yt.get_attribute('aria-controls')==box.get_attribute('id')
        fit()
        press(sp)
        page.wait_for_selector(".stream[data-provider=spotify] iframe")
        assert '5iMRuuSeevELqkcaErfB5X' in frame.get_attribute('src')
        assert frame.count()==1 and frame.bounding_box()['height']>=151.5
        assert yt.get_attribute('aria-expanded')=='false'
        assert 'encrypted-media' in frame.get_attribute('allow')
        assert page.locator('[data-open-offsite]').get_attribute('href')==sp.get_attribute('href')
        fit()
        page.wait_for_function("document.querySelector('.stream-stage').dataset.loading===undefined")
        page.evaluate("window.dispatchEvent(new Event('offline'))")
        status=page.locator('.stream-status')
        assert ('Brak połączenia' if pl else 'offline') in status.inner_text()
        page.evaluate("window.dispatchEvent(new Event('online'))")
        prev=frame.element_handle()
        press(page.locator('[data-retry]'))
        assert not prev.evaluate("e=>e.isConnected") and frame.count()==1
        page.wait_for_function("document.querySelector('.stream-stage').dataset.loading===undefined")
        assert len(requests)==3 and requests[1]==requests[2],requests
        page.keyboard.press('Escape')
        assert not frame.count() and sp.evaluate('e=>e===document.activeElement')
        press(yt)
        press(page.locator('[data-stop-stream]'))
        assert not frame.count() and box.is_hidden()
        press(page.locator('#quiz summary'))
        for i,v in enumerate([1,2,0]):
            page.locator(f'input[name=q{i}][value="{v}"]').check()
        press(page.locator('#quiz button[type=submit]'))
        page.wait_for_selector('#reward')
        fit()
        visit(('/niepodlegla/pl/' if pl else '/niepodlegla/'))
        press(yt)
        assert 'videoseries?list=OLAK5uy_' in frame.get_attribute('src')
        fit()
        press(sp)
        page.wait_for_selector(".stream[data-provider=spotify] iframe")
        assert '/embed/album/' in frame.get_attribute('src') and frame.bounding_box()['height']>=351.5, (frame.get_attribute('src'),frame.bounding_box())
        fit()
        visit(('/sluchowiska/' if pl else '/audio-stories/')+'#rap-ort-04')
        press(page.locator('#rap-ort-04 [data-service=spotify]'))
        assert frame.count()==1
        page.evaluate("location.hash='rap-ort-05'")
        frame.wait_for(state='detached')
        visit(('/swiaty/' if pl else '/worlds/')+'#unbroken')
        assert page.locator('html').get_attribute('data-mode')=='lite'
        press(page.locator('[data-pick=cinematic]'))
        page.wait_for_selector('.motes[data-quality]')
        press(page.locator('#unbroken [data-inspect]'))
        press(page.locator('[data-zoom]'))
        page.keyboard.press('Escape')
        page.wait_for_selector('.art-room',state='hidden')
        press(page.locator('[data-immersive]'))
        page.wait_for_function("document.querySelector('[data-immersive]').getAttribute('aria-pressed')==='true'")
        press(page.locator('[data-immersive]'))
        page.wait_for_function("document.querySelector('[data-immersive]').getAttribute('aria-pressed')==='false'")
        page.emulate_media(reduced_motion='reduce')
        page.wait_for_selector('.motes',state='detached')
        press(page.locator('[data-pick=lite]'))
        press(page.locator('.langs a:not([aria-current])'))
        page.wait_for_url(site+('/worlds/' if pl else '/swiaty/')+'#unbroken')
        fit()
        assert not errs,errs
        results.append([engine.name,browser.version,width,height,lang,len(requests)])
        print('PASS',*results[-1],flush=True)
        ctx.close()
    browser.close()
    return results

if __name__=='__main__':
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('root',type=Path)
    ap.add_argument('engine',choices=('chromium','firefox','webkit'))
    ap.add_argument('--executable')
    args=ap.parse_args()
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=args.root))
    threading.Thread(target=server.serve_forever,daemon=True).start()
    with sync_playwright() as pw:
        check(getattr(pw,args.engine),'http://127.0.0.1:'+str(server.server_port),args.executable)
    server.shutdown()
