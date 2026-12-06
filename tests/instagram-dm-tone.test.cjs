const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
// WISH2 keeps every kakao fix; WISH.html stays the untouched original.
const html=fs.readFileSync(path.join(__dirname,'..','WISH2.html'),'utf8');
const url='http://127.0.0.1:3268/WISH2.html';
const photosPath=html.match(/<script src="\.\/(assets\/wish-photos-[^"]+\.js)"/)[1];
const photos=fs.readFileSync(path.join(__dirname,'..',photosPath));
const photoUrl=new URL(photosPath,url).href;
const mockAssets=route=>route.request().url()===url?route.fulfill({body:html,contentType:'text/html; charset=utf-8'}):
 route.request().url()===photoUrl?route.fulfill({body:photos,contentType:'application/javascript; charset=utf-8'}):route.abort();
async function setup(browser,width){
 const page=await browser.newPage({viewport:{width,height:852},isMobile:true,hasTouch:true});
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.route('**/*',mockAssets);
 await page.goto(url);await page.locator('#playerNameInput').fill('루아');await page.locator('#playerNameInput').press('Enter');
 await page.locator('[data-ios="unlock"]').tap();for(let i=0;i<4;i++)await page.locator('[data-ios="pin-digit"][data-digit="0"]').tap();
 return {page,errors};
}
// The Instagram DM room must tell the member it is already inside the private account.
async function privateAccountContext(browser,width){
 const {page,errors}=await setup(browser,width);
 const result=await page.evaluate(async()=>{
  s=initial();s.playerName='루아';s.met=true;s.mode='manual';s.day=4;s.min=540;s.events=[];s.notifs=[];s.settings.notifications=false;
  s.socialFollows={instagram:{ryo:true},x:{}};
  (s.dms??={}).instagram={ryo:[{from:'me',text:'료야',t:'09:00',day:4},{from:'ryo',text:'네! 왜요?',t:'09:01',day:4}]};
  s.rel.ryo.memory=['DAY 3 · 루아: 연습 어땠어요? / 료: 재밌었어요!'];
  cloudToken='test';cloudReady=true;cloudFlush=async()=>{};
  const calls=[];let count=0;
  gemRequest=async(path,key,body)=>{
   const raw=body.contents[0].parts[0].text.replace(/^게임 상태와 과거 대화 \(참고 데이터\): /u,'');
   calls.push({system:body.systemInstruction.parts[0].text,context:JSON.parse(raw)});
   count++;
   const text=count===1?'아, 맞아요! 놀라셨나요? 저도 가끔은 그냥 편하게 올리고 싶어서요.':'헐 들켰어요?ㅋㅋ';
   return {candidates:[{content:{parts:[{text}]}}]};
  };
  const gem=await characterGem('ryo','비공개계정이네?','instagram');
  const out=typeof gem==='string'?gem:gem.text;
  return {out,calls,history:(calls[0]?.context.history?.dm||[]).map(item=>item.text),memory:calls[0]?.context.memory||[]};
 });
 const first=result.calls[0];
 assert.equal(first.context.channelIdentity.accountName,'ry.','the DM room names the account the player is writing to');
 assert.equal(first.context.channelIdentity.handle,'@ry.roll');
 assert.equal(first.context.channelIdentity.isPrivate,true);
 assert.match(first.context.channelIdentity.room,/이미 이 계정에 들어와/u);
 assert.match(first.system,/비공개 계정 DM/u);
 assert.match(first.system,/지금 화면/u);
 assert.match(first.system,/들켰/u,'the prompt carries the caught reaction');
 assert.match(first.system,/1~2문장/u,'the shared mobile-length rule reaches the DM prompt');
 assert.ok(result.history.includes('네! 왜요?'),'the DM keeps the recent conversation');
 assert.ok(result.memory.length>0,'the DM keeps what this member remembers');
 assert.equal(result.calls.length,2,'a stock assistant line is repaired once');
 assert.match(result.calls[1].system,/AI 말투/u);
 assert.ok(!/아, 맞아요/u.test(result.out),'the assistant tic is not shown');
 assert.match(result.out,/들켰/u,'the repaired answer is the member reacting to being caught');
 assert.deepEqual(errors,[]);await page.close();
 console.log(`${width}px: an Instagram DM knows it is the member's private account and drops assistant tone.`);
}
// Kakao and the group room keep their own identity in the prompt.
async function channelIdentities(browser){
 const {page,errors}=await setup(browser,393);
 const result=await page.evaluate(()=>{
  s=initial();s.playerName='루아';s.met=true;s.mode='manual';s.day=4;s.min=540;s.events=[];
  return {kakao:channelIdentity('sion','kakao'),group:channelIdentity('sion','group'),x:channelIdentity('ryo','x'),
   chat:memberVoiceGuide(M.find(m=>m.id==='sion'),false,'kakao'),dm:memberVoiceGuide(M.find(m=>m.id==='ryo'),false,'instagram')};
 });
 assert.match(result.kakao.surface,/개인 카톡방/u);
 assert.match(result.group.surface,/업무방/u);
 assert.equal(result.x.handle,'@ry__clip');
 assert.ok(!/비공개 계정 DM/u.test(result.chat),'a kakao room is not described as the private-account DM');
 assert.match(result.dm,/비공개 계정 DM/u);
 assert.deepEqual(errors,[]);await page.close();
 console.log('Kakao, the work room and X DM each carry their own room identity.');
}
// With no AI link the DM asks for the connection instead of putting a fixed line in the member's mouth.
async function offlineDmAsksForAI(browser){
 const {page,errors}=await setup(browser,393);
 const result=await page.evaluate(async()=>{
  s=initial();s.playerName='루아';s.met=true;s.mode='manual';s.day=4;s.min=540;s.events=[];s.notifs=[];s.settings.notifications=false;
  s.socialFollows={instagram:{ryo:true,sakuya:true}};
  (s.dms??={}).instagram={ryo:[{from:'ryo',text:'네! 왜요?',t:'09:01',day:4}],sakuya:[{from:'sakuya',text:'왜요',t:'09:01',day:4}]};
  cloudToken='';cloudReady=false;
  await reply('ryo','비공개계정이네?','instagram');
  return {ryo:s.dms.instagram.ryo.map(message=>message.text),sakuya:s.dms.instagram.sakuya.map(message=>message.text),errors:[...replyErrors.values()].map(item=>item.message)};
 });
 assert.deepEqual(result.ryo,['네! 왜요?'],'no fixed line is added to the DM without the AI link');
 assert.deepEqual(result.sakuya,['왜요'],'the other member room is untouched');
 assert.equal(result.errors.length,1,'the DM says it needs the AI link');
 assert.match(result.errors[0],/AI/u);
 assert.deepEqual(errors,[]);await page.close();
 console.log('Without AI, an Instagram DM asks for the connection instead of inventing the member reply.');
}

(async()=>{
 const options={...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:fs.existsSync('/usr/bin/chromium')?{executablePath:'/usr/bin/chromium'}:{}),args:['--no-sandbox']};
 const browser=await chromium.launch(options);
 try{for(const width of [320,393])await privateAccountContext(browser,width);await channelIdentities(browser);await offlineDmAsksForAI(browser)}
 finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
