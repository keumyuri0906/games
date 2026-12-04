const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const root=path.join(__dirname,'..');
const html=fs.readFileSync(path.join(root,'WISH.html'),'utf8');
const url='http://127.0.0.1:3283/WISH.html';
const asset=html.match(/<script src="\.\/(assets\/wish-photos-[^"]+\.js)"/)[1];
const photos=fs.readFileSync(path.join(root,asset)),assetUrl=new URL(asset,url).href;

async function setup(browser,width,height){
 const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>r.request().url()===url?r.fulfill({body:html,contentType:'text/html; charset=utf-8'}):
  r.request().url()===assetUrl?r.fulfill({body:photos,contentType:'application/javascript; charset=utf-8'}):r.abort());
 await page.goto(url);await page.locator('#playerNameInput').fill('루아');await page.locator('#playerNameInput').press('Enter');
 await page.locator('[data-ios="unlock"]').tap();for(let i=0;i<4;i++)await page.locator('[data-ios="pin-digit"][data-digit="0"]').tap();
 await page.evaluate(()=>{s=initial();s.playerName='루아';s.met=true;s.mode='manual';s.day=4;s.min=600;s.notifs=[];s.settings.notifications=false;cloudToken='';cloudReady=false;go('home')});
 return {page,errors};
}
async function screenSweep(browser,width,height){
 const {page,errors}=await setup(browser,width,height);
 const reports=await page.evaluate(()=>{
  const apps=[...new Set([...Object.keys(AP),'weather','news','wallet','calculator'])];
  const sub=[['phone','contacts'],['phone','keypad'],['contacts','detail','sion'],['kakao','friends'],['kakao','chat','sion'],
   ['x','search'],['x','profile'],['instagram','search'],['instagram','profile'],['instagram','member','sion'],
   ['bubble','member','sion'],['weverse','member','sion'],['settings','member-status','sion'],['clock','alarm'],
   ['company','tasks'],['company','schedule'],['company','approval'],['shopping','orders'],['delivery','orders']];
  return [...apps.map(id=>[id]),...sub].map(([id,view='',selected=''])=>{
   try{
    closeSheet();go(id,view,selected);
    const screen=document.querySelector('#screen'),phone=document.querySelector('#phone').getBoundingClientRect(),text=(screen.innerText||'').trim();
    const tabs=[...screen.querySelectorAll('.tabs,.x-nav,.ig-nav,.sm-tabs,.src-tabs,[role="tablist"]')].filter(el=>getComputedStyle(el).display!=='none');
    const badButtons=tabs.flatMap(tab=>[...tab.querySelectorAll('button')]).filter(el=>el.getClientRects().length).flatMap(el=>{
     const r=el.getBoundingClientRect();
     return r.width<35||r.height<40||r.left<phone.left-1||r.right>phone.right+1||r.bottom>phone.bottom+1
      ?[{label:(el.innerText||el.getAttribute('aria-label')||'').slice(0,20),width:r.width,height:r.height}]:[];
    });
    return {id,view,empty:!text,broken:/(?:\|\|\s*empty\s*\(|\$\{|undefined\s*undefined)/u.test(text),badButtons};
   }catch(e){return {id,view,error:e.message}}
  });
 });
 assert.ok(reports.length>=47,'all home apps and representative sub-screens are included');
 assert.deepEqual(reports.filter(r=>r.error||r.empty||r.broken||r.badButtons?.length),[],`layout or render failures at ${width}x${height}`);
 assert.deepEqual(errors,[]);await page.close();
 console.log(`${width}x${height}: ${reports.length} WISH screens render with reachable bottom controls.`);
}
async function touchHomeApps(browser,width,height){
 const {page,errors}=await setup(browser,width,height);
 const apps=await page.evaluate(()=>Object.keys(AP));
 assert.ok(apps.length>=25);
 for(const id of apps){
  await page.evaluate(()=>{closeSheet();go('home')});
  const toast=page.locator('.notification-toast');
  if(await toast.count())await toast.first().waitFor({state:'detached',timeout:8000}).catch(()=>{});
  const icon=page.locator(`#screen .appbtn[data-go="${id}"]`).first();
  assert.equal(await icon.count(),1,`${id} is present on home`);
  await icon.tap({timeout:6000});
  assert.equal(await page.evaluate(()=>app),id,`${id} opens by touch`);
 }
 assert.deepEqual(errors,[]);await page.close();
 console.log(`${width}x${height}: all ${apps.length} home app icons open by touch.`);
}
async function connectedFlows(browser){
 const {page,errors}=await setup(browser,393,852);
 await page.evaluate(()=>{s.events=[];s.sms=[];s.notifs=[];go('settings','profile')});
 await page.locator('[data-act="edit-player-name"]').tap();
 await page.locator('#settingsPlayerName').fill('민준');await page.locator('#settingsPlayerName').press('Enter');
 await page.waitForFunction(()=>s.playerName==='민준');
 for(const channel of ['x','instagram']){
  await page.evaluate(channel=>go(channel,'profile'),channel);
  assert.ok(await page.getByText('민준',{exact:true}).count(),`${channel} shows the changed name`);
  const handle=await page.evaluate(channel=>socialHandle(channel),channel);
  assert.notEqual(handle,'yuri',`${channel} updates the default account handle`);
 }
 await page.evaluate(()=>go('instagram','member','sion'));
 await page.locator('[data-act="follow"][data-id="sion"]').tap();
 assert.equal(await page.evaluate(()=>followsMember('instagram','sion')),true);
 assert.equal(await page.evaluate(()=>followsMember('x','sion')),false,'following is separate per app');
 await page.locator('[data-sub="dm-thread"][data-id="sion"]').tap();
 assert.deepEqual(await page.evaluate(()=>[app,view,selected]),['instagram','dm-thread','sion']);
 await page.evaluate(()=>{cloudToken='fixture-token';gemRequest=async()=>({candidates:[{content:{parts:[{text:'저도 좋아요!'}]}}]})});
 await page.locator('#directMessageInput').fill('그림 예쁘네요');await page.locator('#directMessageInput').press('Enter');
 await page.waitForFunction(()=>s.dms?.instagram?.sion?.length===2);
 assert.ok(await page.evaluate(()=>s.rel.sion.memory.some(row=>row.includes('그림 예쁘네요'))),'the DM becomes the same member’s memory');
 assert.equal(await page.evaluate(()=>chatMessages('sion','x').length),0,'Instagram messages do not appear in X');
 await page.evaluate(()=>go('mail'));
 assert.equal(await page.evaluate(()=>s.mail.find(x=>x.id===1).read),false);
 await page.locator('[data-act="openmail"][data-id="1"]').tap();
 assert.equal(await page.evaluate(()=>s.mail.find(x=>x.id===1).read),true,'opening an unread mail marks it read');
 await page.evaluate(()=>go('delivery'));
 await page.locator('[data-act="buy"][data-id="3"]').tap();
 await page.locator('[data-act="buyok"][data-id="3"]').tap();
 const placed=await page.evaluate(()=>({balance:s.balance,order:s.orders.at(-1),task:s.tasks.find(x=>x.id===3)?.done}));
 assert.equal(placed.balance,1800000-84000);assert.equal(placed.order.t,'도시락 7인분');assert.equal(placed.task,true);
 await page.evaluate(()=>{advance(30,false);save()});
 assert.equal(await page.evaluate(()=>s.orders.at(-1).status),'완료');
 await page.reload();await page.waitForFunction(()=>typeof go==='function');
 const restored=await page.evaluate(()=>({name:s.playerName,ig:followsMember('instagram','sion'),x:followsMember('x','sion'),read:s.mail.find(x=>x.id===1).read,balance:s.balance,order:s.orders.at(-1)?.status,dmMemory:s.rel.sion.memory.some(row=>row.includes('그림 예쁘네요'))}));
 assert.deepEqual(restored,{name:'민준',ig:true,x:false,read:true,balance:1800000-84000,order:'완료',dmMemory:true});
 assert.deepEqual(errors,[]);await page.close();
 console.log('Changed name, independent follows, DM, mail and delivery survive a reload.');
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
  for(const [w,h] of [[320,568],[375,812],[393,852],[430,932]])await screenSweep(browser,w,h);
  for(const [w,h] of [[320,568],[393,852]])await touchHomeApps(browser,w,h);
  await connectedFlows(browser);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
