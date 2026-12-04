const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const root=path.join(__dirname,'..');
const html=fs.readFileSync(path.join(root,'WISH.html'),'utf8');
const url='http://127.0.0.1:3284/WISH.html';
const asset=html.match(/<script src="\.\/(assets\/wish-photos-[^"]+\.js)"/)[1];
const photos=fs.readFileSync(path.join(root,asset)),assetUrl=new URL(asset,url).href;
async function setup(browser){
 const page=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>r.request().url()===url?r.fulfill({body:html,contentType:'text/html; charset=utf-8'}):
  r.request().url()===assetUrl?r.fulfill({body:photos,contentType:'application/javascript; charset=utf-8'}):r.abort());
 await page.goto(url);await page.locator('#playerNameInput').fill('루아');await page.locator('#playerNameInput').press('Enter');
 await page.locator('[data-ios="unlock"]').tap();for(let i=0;i<4;i++)await page.locator('[data-ios="pin-digit"][data-digit="0"]').tap();
 return {page,errors};
}
async function spontaneousPosts(browser){
 const {page,errors}=await setup(browser);
 const created=await page.evaluate(()=>{
  s=initial();s.playerName='루아';s.met=true;s.mode='manual';s.day=4;s.min=0;s.events=[];s.notifs=[];s.settings.notifications=true;
  s.bubble=[];s.weverse=[];s.ig=[];s.posts=[];cloudToken='';cloudReady=false;
  advance(1440,false);save();
  const fresh=s.bubble.find(message=>message.unread&&!socialOwn(message));
  return {bubble:s.bubble.length,weverse:s.weverse.length,instagram:s.ig.length,x:s.posts.length,
   member:fresh?.id,unread:bubbleUnreadCount(fresh?.id),notes:s.notifs.filter(n=>n.app==='bubble'&&n.id===fresh?.id).length,
   original:s.bubble.map(message=>({id:message.id,text:message.text,t:message.t,day:message.day}))};
 });
 assert.ok(created.bubble>0&&created.weverse>0&&created.instagram>0&&created.x>0,'members and official accounts post on their own as game time passes');
 assert.ok(created.member&&created.unread>0&&created.notes>0,'new Bubble messages have both an unread state and a notification');
 await page.reload();await page.waitForFunction(()=>typeof bubbleUnreadCount==='function');
 const restored=await page.evaluate(id=>({unread:bubbleUnreadCount(id),original:s.bubble.map(message=>({id:message.id,text:message.text,t:message.t,day:message.day}))}),created.member);
 assert.equal(restored.unread,created.unread);assert.deepEqual(restored.original,created.original,'saved messages are not silently rewritten');
 await page.evaluate(id=>go('bubble','member',id),created.member);
 assert.equal(await page.evaluate(id=>bubbleUnreadCount(id),created.member),0,'only the opened conversation is marked read');
 assert.match(await page.locator('.bubble-new-divider').innerText(),/여기부터 새 메시지/u);
 assert.deepEqual(errors,[]);await page.close();
 console.log('Automatic Bubble, Weverse, Instagram and X posts, unread notifications and reload passed.');
}
async function photoContext(browser){
 const {page,errors}=await setup(browser);
 const result=await page.evaluate(async()=>{
  s=initial();s.playerName='루아';s.met=true;s.mode='manual';s.day=4;s.min=600;s.events=[];s.notifs=[];s.settings.notifications=false;cloudToken='fixture-token';
  const member=M.find(m=>m.id==='yushi');
  gemRequest=async()=>({candidates:[{content:{parts:[{text:JSON.stringify(['사진은 어때요?'])}]}}]});
  const fallback=['오늘도 고마워요.'];
  const noPhoto=await requestSocialReplyLines('weverse',member,{post:'오늘 연습 끝났어요.',text:'오늘 고생했어',hasPhoto:false},fallback);
  const post={id:'yushi',kind:'artist',photo:'yushi-1',text:'하늘이 예쁘다',comments:[]};
  const correction=photoCorrectionReply('weverse',post,'이건 하늘이 아니라 니사진이야');
  return {noPhoto,correction};
 });
 assert.deepEqual(result.noPhoto,['오늘도 고마워요.'],'an AI-generated photo question is rejected when the post has no photo');
 assert.match(result.correction,/저예요|저 맞/u,'a correction about the member’s photo is acknowledged');
 assert.deepEqual(errors,[]);await page.close();
 console.log('Weverse replies respect missing photos and acknowledge a photo correction.');
}
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});try{await spontaneousPosts(browser);await photoContext(browser)}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
