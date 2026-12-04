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
const aiReply=text=>({candidates:[{content:{parts:[{text:JSON.stringify({reply:text})}]}}]});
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
async function offlineAndFallback(browser,width){
 const {page,errors}=await setup(browser,width);
 const result=await page.evaluate(async()=>{
  const aiReply=text=>({candidates:[{content:{parts:[{text:JSON.stringify({reply:text})}]}}]});
  s=initial();s.playerName='루아';s.met=true;s.mode='manual';s.day=4;s.min=600;s.events=[];s.notifs=[];s.settings.notifications=false;
  s.chats.sion=[];cloudToken='';cloudReady=false;
  const local=offlineConversationReply('sion','오늘 뭐 했어?','kakao');
  await reply('sion','오늘 뭐 했어?','kakao');
  const first=s.chats.sion.find(message=>message.from==='sion')?.text||'';
  s.chats.sion=[];
  await reply('sion','오늘 뭐 하고 지냈어?','kakao');
  const second=s.chats.sion.find(message=>message.from==='sion')?.text||'';
  s.chats.jaehee=[];cloudToken='';cloudReady=false;
  await reply('jaehee','잘 자!','kakao');
  const night=s.chats.jaehee.find(message=>message.from==='jaehee')?.text||'';
  return {local,first,second,night,same:first===second};
 });
 assert.ok(result.local.length>0,'a plain "what did you do today" is answered locally');
 assert.equal(result.first,result.local);
 assert.ok(result.second.length>0&&!result.same,'the next identical question gets a different line');
 assert.match(result.night,/자/u);
 assert.deepEqual(errors,[]);await page.close();
 console.log(`${width}px: an unconnected or failing AI still answers everyday kakao messages, without repeating.`);
}
async function aiFailureFallback(browser){
 const {page,errors}=await setup(browser,393);
 const result=await page.evaluate(async()=>{
  s=initial();s.playerName='루아';s.met=true;s.mode='manual';s.day=4;s.min=600;s.events=[];s.notifs=[];s.settings.notifications=false;
  s.chats.ryo=[];cloudToken='test';cloudReady=true;cloudFlush=async()=>{};
  gemRequest=async()=>{throw new TypeError('network down')};
  await reply('ryo','오늘 어땠어?','kakao');
  return {messages:s.chats.ryo.map(message=>message.text),errors:[...replyErrors.keys()]};
 });
 assert.equal(result.messages.length,1,'the player message still gets an on-topic local answer');
 assert.ok(result.messages[0].length>0);
 assert.deepEqual(result.errors,[],'a local answer clears the retry banner');
 assert.deepEqual(errors,[]);await page.close();
 console.log('A failed AI request keeps the conversation going with a local answer.');
}
async function suggestions(browser){
 const {page,errors}=await setup(browser,393);
 const result=await page.evaluate(()=>{
  s=initial();s.playerName='루아';s.met=true;s.mode='manual';s.day=4;s.min=600;s.events=[];s.settings.notifications=false;
  const messages=[{from:'sion',text:'늦을 것 같아요. 먼저 출발할까요?',t:'09:00',day:4},{from:'me',text:'네, 천천히 오세요.',t:'09:01',day:4},
   {from:'sion',text:'어디서 볼까요?',t:'09:02',day:4}];
  const choices=kakaoQuickReplies('sion',messages);
  const own=kakaoQuickReplies('sion',[{from:'sion',text:'어디서 볼까요?',t:'09:02',day:4}]);
  return {choices,own,last:'어디서 볼까요?'};
 });
 const bare=text=>String(text).replace(/[.!?~\s]/gu,'');
 for(const choice of [...result.choices,...result.own])assert.notEqual(bare(choice),bare('네, 천천히 오세요.'),'the player line is not suggested twice');
 assert.ok(!result.choices.some(choice=>bare(choice)===bare(result.last)),'the member line is not suggested back');
 assert.deepEqual(errors,[]);await page.close();
 console.log('Suggested replies are on-topic and never echo the last line back.');
}
async function playerName(browser){
 const {page,errors}=await setup(browser,393);
 const result=await page.evaluate(()=>{
  s=initial();s.playerName='하늘';s.met=true;s.mode='manual';s.day=4;s.min=600;s.events=[];s.settings.notifications=false;
  const lines=[];for(let i=0;i<40;i++)lines.push(voicePick('riku','closeWork'));
  return {lines,honorificError:validateCharacter('하늘님 오늘 고생했어요','sion','kakao',''),oldNameError:validateCharacter('유리님 오늘 고생했어요','sion','kakao','')};
 });
 assert.ok(result.lines.every(line=>!line.includes('유리')),'canned member lines follow the chosen player name');
 assert.ok(result.lines.some(line=>line.includes('하늘')));
 assert.match(result.honorificError,/호칭/u);
 assert.equal(result.oldNameError,'');
 assert.deepEqual(errors,[]);await page.close();
 console.log('Chosen player names replace the hardcoded name in member lines and checks.');
}
async function contextualSuggestions(browser){
 const {page,errors}=await setup(browser,393);
 const result=await page.evaluate(()=>{
  s=initial();s.playerName='루아';s.met=true;s.mode='manual';s.day=4;s.min=600;s.events=[];s.notifs=[];s.settings.notifications=false;
  const rows=[];
  for(const id of Object.keys(memberMessages)){
   const lines=[...memberMessages[id].check,...everydayCheckIns[id]];
   for(const text of lines)rows.push({id,text,replies:kakaoQuickReplies(id,[{from:id,text,t:'10:00',day:4}])});
  }
  const ask=(id,text)=>kakaoQuickReplies(id,[{from:id,text,t:'10:00',day:4}]);
  return {
   rows,
   notify:ask('sion','오늘 바뀐 거 있으면 저한테도 알려줘요.'),
   request:ask('riku','다음에 볼 때 서로 웃긴 사진 한 장씩 보여줄래요?'),
   confirm:ask('sakuya','제 메모에는 18:00 연습실인데 맞아요?'),
   question:ask('yushi','매니저님은 지금 쉬고 있어요?'),
   statement:ask('sion','이거 끝나면 잠깐 바람 쐬고 와야겠어요.')
  };
 });
 const bare=text=>String(text).replace(/[.!?~\s]/gu,'');
 const banned=/그래서 어떻게 됐어요|그 얘기 조금 더 듣고 싶어요|어떤 뜻으로 물어본 거예요|뭐부터 얘기할지/u;
 for(const row of result.rows){
  assert.ok(row.replies.length>=2,`${row.text} keeps at least two suggestions`);
  for(const reply of row.replies){
   assert.ok(!banned.test(reply),`${row.text} does not fall back to a story prompt: ${reply}`);
   assert.notEqual(bare(reply),bare(row.text),'the member line is not suggested back');
  }
 }
 assert.match(result.notify[0],/알려|공유|바뀌/u,'a notify request is answered as a promise to share changes');
 assert.match(result.request[0],/^네/u,'a request gets a yes');
 assert.match(result.confirm[0],/맞아요/u,'a confirmation question is confirmed');
 assert.match(result.question[0],/쉬고 있어요/u,'a question about the manager is answered');
 assert.ok(!result.statement.some(reply=>/그래서 어떻게/u.test(reply)));
 assert.deepEqual(errors,[]);await page.close();
 console.log('Every canned member line gets on-topic suggestions, never a story fallback.');
}
(async()=>{
 const options={...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:fs.existsSync('/usr/bin/chromium')?{executablePath:'/usr/bin/chromium'}:{}),args:['--no-sandbox']};
 const browser=await chromium.launch(options);
 try{for(const width of [320,393]){await repeatGuard(browser,width);await offlineAndFallback(browser,width)}await repeatAccepted(browser);await aiFailureFallback(browser);await suggestions(browser);await contextualSuggestions(browser);await playerName(browser)}
 finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
