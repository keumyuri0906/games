const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
// Both WISH files: chat is typed input only, a story branch still advances by typing its line,
// the notification banner never covers the back button, and no chat line is invented offline.
const files=['WISH2.html','WISH.html'];
function harness(file){
 const html=fs.readFileSync(path.join(__dirname,'..',file),'utf8');
 const url='http://127.0.0.1:3268/'+file;
 const photosPath=html.match(/<script src="\.\/(assets\/wish-photos-[^"]+\.js)"/)[1];
 const photos=fs.readFileSync(path.join(__dirname,'..',photosPath));
 const photoUrl=new URL(photosPath,url).href;
 const mockAssets=route=>route.request().url()===url?route.fulfill({body:html,contentType:'text/html; charset=utf-8'}):
  route.request().url()===photoUrl?route.fulfill({body:photos,contentType:'application/javascript; charset=utf-8'}):route.abort();
 return {url,mockAssets};
}
async function setup(browser,file){
 const {url,mockAssets}=harness(file);
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.route('**/*',mockAssets);
 await page.goto(url);await page.locator('#playerNameInput').fill('루아');await page.locator('#playerNameInput').press('Enter');
 await page.locator('[data-ios="unlock"]').tap();for(let i=0;i<4;i++)await page.locator('[data-ios="pin-digit"][data-digit="0"]').tap();
 return {page,errors};
}
async function openRikuChat(page){
 await page.evaluate(()=>{
  s=initial();s.playerName='루아';s.met=true;s.mode='manual';s.day=4;s.min=600;s.events=[];s.notifs=[];s.settings.notifications=false;
  s.afterhoursFlow={version:2,steps:[],closed:true,arrived:99,posted:0,seen:0,opened:true,nextAt:0,lens:0,publicMoves:{},history:[]};
  s.rel.riku.storyArc=null;
  s.chats.riku=[{from:'me',text:'오늘 뭐 해요?',t:'09:20',day:4},{from:'riku',text:'연습실 도착했어요 ㅋㅋ 잠깐 앉아 있어요.',t:'09:21',day:4}];
  app='kakao';view='chat';selected='riku';render();
 });
 await page.waitForTimeout(150);
 await page.evaluate(()=>document.querySelectorAll('.toast').forEach(element=>element.remove()));
}
async function noSuggestionChips(page,file){
 await openRikuChat(page);
 const chips=await page.locator('[data-act="suggest"]').count();
 assert.equal(chips,0,`${file}: the chat shows no suggested-reply buttons`);
 const input=page.locator('#chatInput');
 assert.ok(await input.isVisible(),`${file}: the message input stays visible`);
 const box=await page.evaluate(()=>({chat:document.querySelector('#chatScroll').getBoundingClientRect().height,phone:document.querySelector('#phone').getBoundingClientRect().height}));
 assert.ok(box.chat/box.phone>.55,`${file}: the conversation area fills the screen without a chip row (${Math.round(box.chat/box.phone*100)}%)`);
}
async function typedMessageGetsAnAnswer(page,file){
 await openRikuChat(page);
 await page.evaluate(()=>{
  cloudToken='test';cloudReady=true;cloudFlush=async()=>{};
  gemRequest=async()=>({candidates:[{content:{parts:[{text:JSON.stringify({reply:'네, 조금 있으면 나갈게요.'})}]}}]});
 });
 await page.locator('#chatInput').fill('몇 시에 나와요?');
 await page.locator('#chatInput').press('Enter');
 await page.waitForFunction(()=>s.chats.riku.some(message=>message.from==='riku'&&message.text.includes('나갈게요')),{timeout:8000});
 const texts=await page.evaluate(()=>s.chats.riku.slice(-3).map(message=>message.text));
 assert.ok(texts.includes('몇 시에 나와요?'),`${file}: the typed message is sent`);
 assert.ok(texts.includes('네, 조금 있으면 나갈게요.'),`${file}: the AI answer appears in the room`);
}
async function storyAdvancesByTyping(page,file){
 await openRikuChat(page);
 const prepared=await page.evaluate(()=>{
  const list=memberStories.riku[0];
  s.chats.riku=[{from:'riku',text:list.open,t:'09:21',day:4}];
  s.rel.riku.storyArc={id:list.id,state:'waiting',day:s.day,prompt:list.open};
  render();
  return {line:list.choices[0].text,chips:document.querySelectorAll('[data-act="suggest"]').length};
 });
 assert.equal(prepared.chips,0,`${file}: even a story branch shows no suggested-reply buttons`);
 await page.locator('#chatInput').fill(prepared.line);
 await page.locator('#chatInput').press('Enter');
 await page.waitForTimeout(500);
 const after=await page.evaluate(()=>({arc:s.rel.riku.storyArc,last:s.chats.riku.slice(-2).map(message=>message.text)}));
 assert.ok(after.arc===null||after.arc.state!=='waiting',`${file}: typing the branch line moves the story on`);
 assert.ok(after.last.length>=2&&after.last[1].length>0,`${file}: the branch answer appears`);
}
async function bannerKeepsBackButtonFree(page,file){
 await openRikuChat(page);
 const result=await page.evaluate(()=>{
  toast('알림 배너 확인');
  const nav=document.querySelector('#screen .nav').getBoundingClientRect();
  const back=document.querySelector('#screen .nav .back').getBoundingClientRect();
  const banner=document.querySelector('.toast').getBoundingClientRect();
  const hit=document.elementFromPoint(back.left+back.width/2,back.top+back.height/2);
  return {navBottom:nav.bottom,bannerTop:banner.top,backCovered:!(hit&&hit.closest('[data-back]'))};
 });
 assert.ok(result.bannerTop>=result.navBottom,`${file}: the banner starts below the nav (${Math.round(result.bannerTop)} >= ${Math.round(result.navBottom)})`);
 assert.equal(result.backCovered,false,`${file}: the back button still receives taps under the banner`);
 await page.evaluate(()=>document.querySelectorAll('.toast').forEach(element=>element.remove()));
}
async function offlineTypingSaysAiNeeded(page,file){
 await openRikuChat(page);
 await page.evaluate(()=>{cloudToken='';cloudReady=false;});
 await page.locator('#chatInput').fill('보고 싶었어요');
 await page.locator('#chatInput').press('Enter');
 await page.waitForTimeout(400);
 const result=await page.evaluate(()=>({
  member:s.chats.riku.filter(message=>message.from==='riku').map(message=>message.text),
  banner:document.querySelector('.toast')?.textContent||'',
  input:document.querySelector('#chatInput').value
 }));
 assert.equal(result.member.length,1,`${file}: no fixed member line is invented offline`);
 assert.match(result.banner,/AI/u,`${file}: the banner explains the AI link is needed (${result.banner})`);
 assert.equal(result.input,'',`${file}: the input keeps working after the notice`);
}
(async()=>{
 const options={...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:fs.existsSync('/usr/bin/chromium')?{executablePath:'/usr/bin/chromium'}:{}),args:['--no-sandbox']};
 const browser=await chromium.launch(options);
 try{
  for(const file of files){
   const {page,errors}=await setup(browser,file);
   try{
    await noSuggestionChips(page,file);
    await typedMessageGetsAnAnswer(page,file);
    await storyAdvancesByTyping(page,file);
    await bannerKeepsBackButtonFree(page,file);
    await offlineTypingSaysAiNeeded(page,file);
    assert.deepEqual(errors,[],`${file}: no page errors`);
   }finally{await page.close()}
   console.log(`${file}: typing only, no chips, a typed story line advances the branch, banner clear of the back button.`);
  }
 }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
