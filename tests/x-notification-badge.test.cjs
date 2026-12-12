const assert = require('node:assert/strict');
const fs = require("node:fs"); const path = require("node:path");
const { chromium } = require('playwright-core');
const base = process.env.WISH_TEST_URL || 'http://127.0.0.1:18762';
const file = process.argv[2] || 'WISH2.html';
(async () => {
  const browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH || '/usr/bin/chromium',args:['--no-sandbox']});
  try {
    const page = await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
    const errors=[];
    page.on('pageerror', error=>errors.push(error.message));
    await page.route('**/*',route=>{
      const url=route.request().url();
      if(!url.startsWith(base+'/'))return route.abort();
      const loc=path.join(__dirname,'..',new URL(url).pathname);
      return fs.existsSync(loc)&&fs.statSync(loc).isFile()?route.fulfill({path:loc}):route.abort();
    });
    await page.goto(base+'/'+file+'#home',{waitUntil:'domcontentloaded'});
    await page.locator('#playerNameInput').fill('테스트');await page.locator('#playerNameInput').press('Enter');
    await page.locator('[data-ios=unlock]').tap();for(let i=0;i<4;i++)await page.locator('[data-ios=pin-digit][data-digit="0"]').tap();
    await page.evaluate(() => go('home'));
    const badge = (app='x') => page.locator('.appbtn[data-go="'+app+'"] .badge').allTextContents();
    await page.evaluate(() => {
      const post = {id:'month-regression', by:'NCT WISH',handle:'nctwishofficial',text:'X notification regression',t:'09:45',day:s.day,mine:false,official:true,likes:0,reposts:0,comments:[]};
      s.posts.unshift(post);
      s.notifs=[{app:'x',id:post.id,t:post.text},{app:'mail',id:'preserve',t:'mail'}];
      save(); render();
    });
    assert.deepEqual(await badge(), ['1']);
    await page.locator('.appbtn[data-go="x"]').click();
    await page.locator('[data-view="dm"]').first().click();
    assert.match(await page.locator('.direct-inbox').innerText(), /메시지 없음/);
    await page.locator('#homeGesture').evaluate(el=>el.click());
    assert.deepEqual(await badge(), [], 'Opening X clears a post notice even if the DM inbox is empty');
    assert.deepEqual(await badge('mail'), ['1']);
    await page.evaluate(() => {
      s.met=true;
      addChat(M[0].id,M[0].id,'Unread X DM',null,'x');
      addChat(M[0].id,M[0].id,'Unread Instagram DM',null,'instagram');
      s.notifs.unshift({app:'x',id:M[1].id,t:'Stale X DM'});
      save();render();
    });
    await page.locator('.appbtn[data-go="x"]').click();
    await page.locator('#homeGesture').evaluate(el=>el.click());
    assert.deepEqual(await badge(), ['1'], 'A real unread DM stays until its thread opens');
    await page.evaluate(() => go('x','dm-thread',M[0].id));
    await page.locator('#homeGesture').evaluate(el=>el.click());
    assert.deepEqual(await badge(), []);
    assert.deepEqual(await badge('instagram'), ['1']);
    await page.evaluate(() => {
      s.notifs.unshift({app:'x',id:'month-regression',t:'X notification regression'});save();
      action({dataset:{act:'notifications'}});
    });
    await page.locator('[data-ios="notification"]').filter({hasText:'X notification regression'}).click();
    assert.deepEqual(await page.evaluate(()=>[app,view,selected]), ['x','thread','month-regression']);
    assert.match(await page.locator('#screen').innerText(),/X notification regression/);
    await page.locator('#homeGesture').evaluate(el=>el.click());
    await page.goto(base+'/'+file+'?reload=1#home',{waitUntil:'load'});
    await page.waitForFunction(()=>typeof go==='function');
    await page.evaluate(()=>go('home'));
    assert.deepEqual(await badge(), [], 'Read status survives reload');
    assert.deepEqual(await badge('mail'), ['1']);
    await page.evaluate(() => {
      s.settings.notifications=false;
      for(const messages of Object.values(s.chats))for(const m of messages)delete m.unread;
      for(const m of [...s.bubble,...s.sms])delete m.unread;
      s.notifs=s.notifs.filter(n=>!['kakao','messages','bubble'].includes(n.app));
      addChat(M[1].id,M[1].id,'Unread Kakao');
      addIncomingSms('은행','Unread SMS',{contact:'게임 은행',notification:'은행 · Unread SMS'});
      s.bubble.push({id:M[2].id,t:time(),day:s.day,kind:'artist',text:'Unread bubble',unread:true});
      for(const a of ['phone','news','calendar','clock','bank','weverse'])notify(a,'Test '+a);
      save();render();
    });
    for(const a of ['kakao','messages','bubble','instagram','phone','news','calendar','clock','bank','weverse'])assert.deepEqual(await badge(a),['1'],a+' badge');
    for(const a of ['phone','news','calendar','clock','bank','weverse']){
      await page.locator('.appbtn[data-go="'+a+'"]').click();
      await page.locator('#homeGesture').evaluate(el=>el.click());
      assert.deepEqual(await badge(a),[],a+' badge clears independently');
    }
    await page.evaluate(()=>action({dataset:{act:'notifications'}}));
    await page.locator('[data-ios="clear-notifs"]').click();
    await page.evaluate(()=>iosClose());
    for(const a of ['kakao','messages','bubble','instagram'])assert.deepEqual(await badge(a),['1'],a+' keeps unread messages after clearing banners');
    for(const [a,v,id] of await page.evaluate(()=>[['kakao','chat',M[1].id],['messages','thread','게임 은행'],['bubble','member',M[2].id],['instagram','dm-thread',M[0].id]])){
      await page.evaluate(([a,v,id])=>go(a,v,id),[a,v,id]);
      await page.locator('#homeGesture').evaluate(el=>el.click());
      assert.deepEqual(await badge(a),[],a+' clears when its message is opened');
    }
    assert.deepEqual(errors, []);
    console.log(file+': PASS (X post, real DM, Instagram/mail isolation, post routing, reload)');
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1});
