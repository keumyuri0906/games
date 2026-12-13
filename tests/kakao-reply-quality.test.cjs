const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
// WISH2 keeps every kakao fix; WISH.html stays a separate original copy.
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
async function repeatGuard(browser,width){
 const {page,errors}=await setup(browser,width);
 const result=await page.evaluate(async()=>{
  const aiReply=text=>({candidates:[{content:{parts:[{text:JSON.stringify({reply:text})}]}}]});
  s=initial();s.playerName='루아';s.met=true;s.mode='manual';s.day=4;s.min=600;s.events=[];s.notifs=[];s.settings.notifications=false;
  s.chats.sion=[{from:'sion',text:'오늘은 연습하다가 시간이 금방 갔어요.',t:'09:20',day:4},{from:'me',text:'그랬구나',t:'09:22',day:4}];
  cloudToken='test';cloudReady=true;cloudFlush=async()=>{};
  const calls=[];
  gemRequest=async(path,key,body)=>{
   const raw=body.contents[0].parts[0].text.replace(/^게임 상태와 과거 대화 \(참고 데이터\): /u,'');
   const input=JSON.parse(raw),system=body.systemInstruction.parts[0].text;
   calls.push({system,context:input,utterance:body.contents[0].parts[1].text});
   return calls.length===1?aiReply('오늘은 연습하다가 시간이 금방 갔어요.'):aiReply('연습은 끝났고 지금은 잠깐 쉬고 있어요.');
  };
  const out=(await characterGem('sion','오늘 뭐 했어?','kakao')).text;
  const retry=calls[1]?.system||'';
  const context=calls[0].context;
  return {out,callCount:calls.length,retry,recent:context.recentReplies,lastMessage:context.playerMessage};
 });
 assert.equal(result.callCount,2,'a repeated line is repaired with one more request');
 assert.ok(!/연습하다가 시간이 금방 갔어요/u.test(result.out),'the repeated line is not shown');
 assert.match(result.retry,/반복/u);
 assert.ok(result.recent.includes('오늘은 연습하다가 시간이 금방 갔어요.'));
 assert.equal(result.lastMessage,'오늘 뭐 했어?');
 assert.deepEqual(errors,[]);await page.close();
 console.log(`${width}px: repeated kakao answers are detected, retried and replaced.`);
}
async function repeatAccepted(browser){
 const {page,errors}=await setup(browser,393);
 const result=await page.evaluate(async()=>{
  const aiReply=text=>({candidates:[{content:{parts:[{text:JSON.stringify({reply:text})}]}}]});
  s=initial();s.playerName='루아';s.met=true;s.mode='manual';s.day=4;s.min=600;s.events=[];s.settings.notifications=false;
  s.chats.riku=[{from:'riku',text:'저 지금 준비하고 있어요 ㅋㅋ',t:'09:20',day:4}];
  cloudToken='test';cloudReady=true;cloudFlush=async()=>{};
  let calls=0;gemRequest=async()=>{calls++;return aiReply('저 지금 준비하고 있어요 ㅋㅋ')};
  const out=(await characterGem('riku','뭐 해?','kakao')).text;
  return {out,calls};
 });
 assert.equal(result.calls,2);
 assert.equal(result.out,'저 지금 준비하고 있어요 ㅋㅋ','a stuck repetition still leaves the player an answer');
 assert.deepEqual(errors,[]);await page.close();
 console.log('A model that only repeats still answers instead of stalling the chat.');
}
// No fixed chat line: without the AI link the player's message stays and the room says why.
async function offlineLeavesTheInputToAI(browser,width){
 const {page,errors}=await setup(browser,width);
 const result=await page.evaluate(async()=>{
  s=initial();s.playerName='루아';s.met=true;s.mode='manual';s.day=4;s.min=600;s.events=[];s.notifs=[];s.settings.notifications=false;
  s.chats.sion=[];cloudToken='';cloudReady=false;
  await reply('sion','오늘 뭐 했어?','kakao');
  const afterReply={messages:s.chats.sion.map(message=>message.text),errors:[...replyErrors.values()].map(item=>item.message)};
  s.chats.sion=[];
  await reply('sion','보고 싶었어요','kakao');
  const second={messages:s.chats.sion.length,errors:[...replyErrors.values()].map(item=>item.message)};
  return {afterReply,second};
 });
 assert.deepEqual(result.afterReply.messages,[],'without a connection no fixed line is invented');
 assert.equal(result.afterReply.errors.length,1,'the chat records that it needs the AI link');
 assert.match(result.afterReply.errors[0],/AI/u);
 assert.equal(result.second.messages,0,'a second unanswered line still invents nothing');
 assert.match(result.second.errors[0],/AI/u);
 assert.deepEqual(errors,[]);await page.close();
 console.log(`${width}px: with no AI link the chat asks for the connection instead of faking a reply.`);
}
async function aiFailureFallback(browser){
 const {page,errors}=await setup(browser,393);
 const result=await page.evaluate(async()=>{
  s=initial();s.playerName='루아';s.met=true;s.mode='manual';s.day=4;s.min=600;s.events=[];s.notifs=[];s.settings.notifications=false;
  s.chats.ryo=[];cloudToken='test';cloudReady=true;cloudFlush=async()=>{};
  let calls=0;
  gemRequest=async()=>{calls++;throw new TypeError('network down')};
  // Rendering may also deliver a scheduled first-day message; it is not an AI reply.
  go('kakao','chat','ryo');
  const scheduled=s.chats.ryo.map(m=>({text:m.text,beat:m.monthBeat}));
  await reply('ryo','오늘 어땠어?','kakao');
  return {scheduled,calls,messages:s.chats.ryo.map(m=>({text:m.text,beat:m.monthBeat})),errors:[...replyErrors.entries()]};
 });
 assert.equal(result.calls,1,'the AI request actually reached the failing provider stub');
 assert.equal(result.scheduled.length,1,'the independent story message is present in this fixture');
 assert.equal(result.scheduled[0].beat,1);
 assert.deepEqual(result.messages,result.scheduled,'a failed request leaves no invented answer');
 assert.deepEqual(result.errors.map(([key])=>key),['kakao:ryo'],'the failed request is recorded only for this chat');
 assert.match(result.errors[0][1].message,/AI 서버와 연결하지 못했어요/u);
 assert.deepEqual(errors,[]);await page.close();
 console.log('A failed AI request reports the failure instead of inventing a member reply.');
}
async function playerName(browser){
 const {page,errors}=await setup(browser,393);
 const result=await page.evaluate(()=>{
  s=initial();s.playerName='하늘';s.met=true;s.mode='manual';s.day=4;s.min=600;s.events=[];s.settings.notifications=false;
  return {guide:voiceGuide('staff',1,'kakao')+' '+voiceGuide('sion',1,'kakao'),honorificError:validateCharacter('하늘님 오늘 고생했어요','sion','kakao',''),oldNameError:validateCharacter('유리님 오늘 고생했어요','sion','kakao','')};
 });
 assert.ok(result.guide.includes('하늘'),'the prompt uses the chosen player name');
 assert.ok(!result.guide.includes('유리'),'the old name is not left in the prompt');
 assert.match(result.honorificError,/호칭/u);
 assert.equal(result.oldNameError,'');
 assert.deepEqual(errors,[]);await page.close();
 console.log('Chosen player names replace the hardcoded name in prompts and checks.');
}
(async()=>{
 const options={...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:fs.existsSync('/usr/bin/chromium')?{executablePath:'/usr/bin/chromium'}:{}),args:['--no-sandbox']};
 const browser=await chromium.launch(options);
 try{for(const width of [320,393]){await repeatGuard(browser,width);await offlineLeavesTheInputToAI(browser,width)}await repeatAccepted(browser);await aiFailureFallback(browser);await playerName(browser)}
 finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
