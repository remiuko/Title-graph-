from shutil import which
from playwright.sync_api import sync_playwright
import sys
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=which('chromium'),args=['--no-sandbox'])
 for width in [1100,375]:
  p=b.new_page(viewport={'width':width,'height':760},has_touch=True)
  errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.set_default_timeout(30000)
  p.goto(sys.argv[1] if len(sys.argv)>1 else 'http://localhost:8000/')
  p.wait_for_function("document.querySelector('#stats').textContent.includes('titles')")
  assert 300<int(p.inner_text('#stats').split()[0])<500
  p.fill('input','Solo Leveling')
  p.press('input','Enter')
  assert p.is_visible('.editor textarea') and p.input_value('aside select')=='Direct links'
  p.fill('textarea','Test note')
  p.tap('#spatial')
  assert p.input_value('textarea')=='Test note'
  assert p.evaluate('''()=>{
    const a=document.querySelector('aside').getBoundingClientRect(),b=document.querySelector('canvas').getBoundingClientRect();
    return a.right<=b.left || b.bottom<=a.top
  }''')
  p.tap('#spatial')
  p.tap('.notes-toggle')
  p.tap('.notes-toggle')
  p.tap('#curated')
  assert '1236 titles' in p.inner_text('#stats')
  p.fill('input','Solo Leveling')
  p.press('input','Enter')
  assert p.input_value('textarea')=='Test note'
  for fmt,count in [('Manhwa',520),('Manga',716),('All',1346),('Both',1236)]:
   p.select_option('#format',fmt)
   assert str(count)+' titles' in p.inner_text('#stats')
  p.wait_for_timeout(2100)
  p.click('#physics')
  p.locator('#repulsion').fill('150')
  p.click('#restore')
  assert p.input_value('#repulsion')=='100'
  p.click('#hideForces')
  p.click('#dashboard')
  assert p.inner_text('#totals').startswith('1236 titles')
  for sort in ['most','least']:
   p.select_option('#sort',sort)
   counts=list(map(int,p.locator('#ranking b').all_text_contents()))
   assert counts==sorted(counts,reverse=sort=='most')
  p.select_option('#minimum','65')
  assert p.locator('#ranking b').count()>0
  p.select_option('#minimum','0')
  p.select_option('#signal','Creator')
  p.locator('#ranking button').first.tap()
  assert 'Creator ·' in p.locator('aside').text_content()
  p.fill('input','Berserk')
  p.press('input','Enter')
  assert p.inner_text('aside strong')=='Berserk'
  p.locator('aside article:has(summary[style]) .connection').first.tap()
  assert 'features' in p.locator('aside article .connection-body:visible').first.inner_text()
  p.locator('article textarea').first.fill('Connected note')
  p.select_option('aside select',label='Direct links')
  p.select_option('aside select',label='Within two steps')
  p.select_option('aside select',label='Whole graph')
  assert p.inner_text('aside strong')=='Berserk'
  p.locator('.connection-body:visible .focus-title').first.tap()
  assert p.inner_text('aside strong')!='Berserk'
  assert p.locator('textarea').first.input_value()=='Connected note'
  p.locator('aside article:has(summary[style]) .connection').first.tap()
  assert 'features' in p.locator('aside article .connection-body:visible').first.inner_text()
  p.locator('#colour').tap()
  p.locator('#levels button').first.tap()
  p.locator('#levels button').last.tap()
  assert p.is_hidden('aside')
  assert p.evaluate('document.body.scrollWidth<=innerWidth')
  p.locator('#help').tap()
  p.locator('#done').tap()
  c=p.context.new_cdp_session(p)
  for kind,d in [('touchStart',20),('touchMove',60),('touchEnd',0)]:
   c.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':[{'x':width/2+i*d,'y':320,'id':i+2} for i in [-1,1]] if d else []})
  p.mouse.move(140,250);p.mouse.down();p.mouse.move(180,300,steps=5);p.mouse.up()
  p.wait_for_timeout(200)
  p.tap('#spatial')
  p.fill('input','Bersrk')
  p.press('input','Enter')
  assert p.inner_text('aside strong')=='Berserk'
  p.tap('.route')
  p.fill('input','Attack on Titan')
  p.press('input','Enter')
  assert 'Shortest path · 1 link' in p.inner_text('aside')
  p.tap('#spatial')
  assert p.get_attribute('#spatial','aria-pressed')=='false'
  assert not errors,errors
  print(width,'passed')
  p.close()
