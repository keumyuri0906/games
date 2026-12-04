const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');

async function openGame(browser, filename, viewport) {
 const html = fs.readFileSync(path.join(__dirname, '..', filename), 'utf8');
 const url = `http://127.0.0.1:3268/${filename}`;
 const photo = html.match(/<script src="\.\/(assets\/wish-photos-[^"]+\.js)"/);
 const page = await browser.newPage({viewport, isMobile:true, hasTouch:true});
 const errors = [];
 page.on('pageerror', e => errors.push(e.message));
 await page.route('**/*', route => {
  const requested = route.request().url();
  if (requested === url) return route.fulfill({body:html, contentType:'text/html; charset=utf-8'});
  if (photo && requested === new URL(photo[1], url).href)
   return route.fulfill({body:fs.readFileSync(path.join(__dirname, '..', photo[1])), contentType:'application/javascript'});
  return route.abort();
 });
 await page.goto(url);
 await page.locator('#playerNameInput').fill('루아');
 await page.locator('#playerNameInput').press('Enter');
 await page.locator('[data-ios="unlock"]').tap();
 for (let i=0; i<4; i++) await page.locator('[data-ios="pin-digit"][data-digit="0"]').tap();
 return {page,errors};
}

const screenshotConversation = [
 {from:'sion',text:'10:30 연습실 맞죠? 그 시간에 맞춰 갈게요.',t:'10:00',day:1},
 {from:'me',text:'네, 맞아요.',t:'10:15',day:1},
 {from:'sion',text:'네, 그럼 이따 연습실에서 뵐게요.',t:'10:15',day:1},
 {from:'me',text:'알겠어요, 늦지 않게 갈게요.',t:'10:15',day:1},
 {from:'sion',text:'네, 그럼 조심히 오세요.',t:'10:15',day:1}
];
const notBeforeMeeting = /좋았어요|들어가요|들어가세요|고생|수고|잘\s*자|다음에 또 얘기/u;

async function checkSavedScreen(browser, filename, viewport) {
 const {page,errors}=await openGame(browser,filename,viewport);
 await page.evaluate(messages=>{
  s=initial();s.playerName='루아';s.met=true;s.mode='manual';s.day=1;s.min=615;
  s.events=[];s.notifs=[];s.settings.notifications=false;s.chats.sion=messages;
  save();go('kakao','chat','sion');
 },screenshotConversation);
 let chips=await page.locator('[data-act="suggest"]').allTextContents();
 assert.ok(chips.length>=2, `${filename}: suggested replies visible`);
 assert.ok(chips.every(text=>!notBeforeMeeting.test(text)), `${filename}: before meeting: ${chips.join(' / ')}`);
 assert.ok(chips.some(text=>/뵈|봐|도착/u.test(text)), `${filename}: still relates to the upcoming meeting`);
 await page.locator('[data-act="suggest"]').first().tap();
 assert.equal(await page.locator('#chatInput').inputValue(),chips[0]);
 await page.reload();
 await page.waitForFunction(()=>typeof go==='function',null,{timeout:30000});
 await page.evaluate(()=>go('kakao','chat','sion'));
 chips=await page.locator('[data-act="suggest"]').allTextContents();
 assert.ok(chips.every(text=>!notBeforeMeeting.test(text)), 'the same fix applies to existing saved conversations');
 const saved=await page.evaluate(()=>s.chats.sion.map(x=>x.text));
 assert.deepEqual(saved,screenshotConversation.map(x=>x.text), 'existing messages were not rewritten');
 const variants=await page.evaluate(()=>{
  const ask=text=>kakaoQuickReplies('sion',[{from:'sion',text,t:'10:15',day:1}]);
  return Object.fromEntries(['조심히 오세요.','안전하게 오세요!','천천히 와요.','조심히 들어오세요.',
   '먼저 갈게요. 조심히 들어가요.','오늘 즐거웠어요. 조심히 들어가세요.',
   '조심히 오세요. 지금 어디예요?'].map(text=>[text,ask(text)]));
 });
 for(const text of ['조심히 오세요.','안전하게 오세요!','천천히 와요.','조심히 들어오세요.'])
  assert.ok(variants[text].every(reply=>!notBeforeMeeting.test(reply)), `${text}: ${variants[text]}`);
 assert.ok(variants['먼저 갈게요. 조심히 들어가요.'].length>=1, 'a real departure still has a response');
 assert.ok(!variants['조심히 오세요. 지금 어디예요?'].every(reply=>/도착하면|이따 봬요/u.test(reply)), 'the final question takes priority');
 assert.deepEqual(errors,[]);
 await page.close();
 console.log(`${filename} ${viewport.width}×${viewport.height}: saved meeting conversation and arrival/departure choices`);
}

async function checkDistinctVoices(browser,filename) {
 const {page,errors}=await openGame(browser,filename,{width:393,height:852});
 const result=await page.evaluate(async()=>{
  s=initial();s.playerName='루아';s.met=true;s.mode='manual';s.day=1;s.min=615;
  s.events=[];s.notifs=[];s.settings.notifications=false;cloudToken='';cloudReady=false;
  const ids=['sion','riku','yushi','jaehee','ryo','sakuya'];
  const guides=Object.fromEntries(ids.map(id=>[id,voiceGuide(id,0,'kakao')]));
  const confirmation={},late={}, arrived={}, thanks={}, thanksAgain={}, rest={};
  for(const id of ids){
   s.chats[id]=[{from:id,text:'10:30 연습실 맞죠? 그 시간에 맞춰 갈게요.',t:'10:00',day:1},{from:'me',text:'네, 맞아요.',t:'10:15',day:1}];
   confirmation[id]=offlineConversationReply(id,'네, 맞아요.','kakao');
   s.chats[id]=[{from:id,text:'10:30 연습실 맞죠? 그때 봬요.',t:'10:00',day:1},{from:'me',text:'나 조금 늦을 것 같아.',t:'10:15',day:1}];
   late[id]=offlineConversationReply(id,'나 조금 늦을 것 같아.','kakao');
   s.chats[id]=[{from:id,text:'이따 연습실에서 봬요.',t:'10:00',day:1},{from:'me',text:'알겠어요, 늦지 않게 갈게요.',t:'10:15',day:1}];
   arrived[id]=offlineConversationReply(id,'알겠어요, 늦지 않게 갈게요.','kakao');
   s.chats[id]=[];
   thanks[id]=scriptedDialogue(id,'고생했어요','kakao');
   s.chats[id]=[{from:id,text:thanks[id],t:'10:15',day:1}];
   thanksAgain[id]=scriptedDialogue(id,'고생했어요','kakao');
   rest[id]=scriptedDialogue(id,'푹 쉬세요','kakao');
  }
  s.chats.sion=[{from:'sion',text:'매운 음식 좋아하는 거 맞죠?',t:'10:00',day:1},{from:'me',text:'네, 맞아요.',t:'10:15',day:1}];
  const unrelated=offlineMeetingReply('sion','네, 맞아요.','kakao');
  const sleep=kakaoQuickReplies('sion',[{from:'sion',text:'저 이제 자러 갈게요. 잘 자요.',t:'23:00',day:1}]);
  const restChoice=kakaoQuickReplies('sion',[{from:'sion',text:'푹 쉬세요.',t:'12:00',day:1}]);
  const addresses={sameAge:memberAddressText('료 형이랑 같이 갈게요.','sakuya'),
   older:memberAddressText('재희 형이랑 같이 갈게요.','sakuya'),
   younger:memberAddressText('유우시 형이랑 같이 갈게요.','riku')};
  return {guides,confirmation,late,arrived,thanks,thanksAgain,rest,unrelated,sleep,restChoice,addresses};
 });
 assert.equal(result.unrelated,'','an unrelated confirmation does not invent a meeting');
 assert.doesNotMatch(result.addresses.sameAge,/형/u,'Sakuya and Ryo are the same age');
 assert.match(result.addresses.older,/재희 형/u,'Jaehee is older than Sakuya, so his honorific is not erased');
 assert.doesNotMatch(result.addresses.younger,/형/u,'Yushi is younger than Riku');
 if(filename==='WISH2.html'){
  assert.ok(result.sleep.every(line=>!/이따|그때|내일|오늘 고생/u.test(line)),'a good-night reply does not invent a later meeting');
  assert.ok(result.restChoice.every(line=>!/이따|그때|내일/u.test(line)),'a wish to rest does not invent a meeting');
 }
 for(const [id,line] of Object.entries(result.confirmation)){
  assert.match(line,/그때|시간|알겠|기억|좋아요|봐|봬/u,`${id}: acknowledges the confirmed meeting: ${line}`);
  assert.doesNotMatch(line,/들어\s*볼게요|어떻게 됐어요|좋았어요|들어가요/u);
 }
 assert.equal(new Set(Object.values(result.late)).size,6,'each member has a distinct response to the same situation');
 for(const [id,line] of Object.entries(result.late)){
  assert.match(line,/천천히|기다릴|괜찮|조심|도착|급하/u,`${id}: answers the actual delay: ${line}`);
  assert.doesNotMatch(line,/들켰|정리해|들어가요/u);
 }
 for(const [id,line] of Object.entries(result.arrived)){
  assert.match(line,/오세|와요|봐요|봬요|조심|기다릴/u,`${id}: answers the planned arrival: ${line}`);
  assert.doesNotMatch(line,/좋았어요|들어가|고생|수고|잘\s*자/u);
 }
 for(const [id,line] of Object.entries(result.thanks))
  {
   assert.doesNotMatch(line,/들켰|뭐가 제일|한 일 중에|정리되면/u,`${id}: does not invent unrelated events`);
   assert.notEqual(result.thanksAgain[id],line,`${id}: a repeated message does not always get the same stock reply`);
  }
 for(const [id,line] of Object.entries(result.rest))
  assert.doesNotMatch(line,/어디서부터|말할 순서|재촉|생각 정리/u,`${id}: responds to being told to rest`);
 assert.ok(Object.values(result.guides).every(guide=>guide.includes('반응 방식')),'member-specific reactions reach the AI');
 assert.deepEqual(errors,[]);
 await page.close();
 console.log(`${filename}: six member voices respond to delays, arrival, work thanks, and rest in context.`);
}

async function checkAIContextAndRepeatedOpening(browser){
 const {page,errors}=await openGame(browser,'WISH2.html',{width:393,height:852});
 const result=await page.evaluate(async messages=>{
  s=initial();s.playerName='루아';s.met=true;s.mode='manual';s.day=1;s.min=615;
  s.events=[];s.notifs=[];s.settings.notifications=false;s.chats.sion=messages.slice(0,-1);
  cloudToken='test';cloudReady=true;cloudFlush=async()=>{};
  const calls=[];
  gemRequest=async(path,key,body)=>{
   calls.push(body);
   const line=calls.length===1?'네, 그럼 조심히 오세요.':'조심히 오세요.';
   return {candidates:[{content:{parts:[{text:JSON.stringify({reply:line})}]}}]};
  };
  const answer=await characterGem('sion','알겠어요, 늦지 않게 갈게요.','kakao');
  return {answer:answer.text,calls:calls.map(call=>({system:call.systemInstruction.parts[0].text,
   context:JSON.parse(call.contents[0].parts[0].text.replace(/^게임 상태와 과거 대화 \(참고 데이터\): /u,''))}))};
 },screenshotConversation);
 assert.equal(result.calls.length,2,'the repeated 네, 그럼 opening is retried');
 assert.match(result.calls[1].system,/같은 말로 시작/u);
 assert.equal(result.answer,'조심히 오세요.');
 assert.match(result.calls[0].system,/반응 방식/u,'the member-specific voice reaches the request');
 assert.doesNotMatch(result.calls[0].system,/30~40자를 넘기지/u,'complex conversations can take more than a fixed short answer');
 assert.ok(result.calls[0].context.recentReplies.includes('네, 그럼 이따 연습실에서 뵐게요.'));
 assert.equal(result.calls[0].context.playerMessage,'알겠어요, 늦지 않게 갈게요.');
 assert.deepEqual(errors,[]);
 await page.close();
 console.log('AI request receives Sion’s voice and the real conversation; a repeated opening is retried.');
}

async function checkActualChat(browser,filename){
 const {page,errors}=await openGame(browser,filename,{width:393,height:852});
 await page.evaluate(()=>{
  s=initial();s.playerName='루아';s.met=true;s.mode='manual';s.day=1;s.min=615;
  s.events=[];s.notifs=[];s.settings.notifications=false;cloudToken='';cloudReady=false;
  s.chats.sion=[{from:'sion',text:'10:30 연습실 맞죠? 그 시간에 맞춰 갈게요.',t:'10:00',day:1}];
  go('kakao','chat','sion');
 });
 await page.locator('#chatInput').fill('네, 맞아요.');
 await page.locator('#chatInput').press('Enter');
 await page.waitForFunction(()=>s.chats.sion.length>=3);
 let transcript=await page.evaluate(()=>s.chats.sion.map(x=>x.text));
 assert.match(transcript.at(-1),/그때|시간|봐|봬/u,'a confirmed time gets a meeting response');
 await page.locator('#chatInput').fill('알겠어요, 늦지 않게 갈게요.');
 await page.locator('#chatInput').press('Enter');
 await page.waitForFunction(()=>s.chats.sion.length>=5);
 transcript=await page.evaluate(()=>s.chats.sion.map(x=>x.text));
 assert.match(transcript.at(-1),/조심|오세요|봐요|봬요/u);
 assert.doesNotMatch(transcript.at(-1),/좋았어요|들어가요|수고|고생/u);
 const choices=await page.locator('[data-act="suggest"]').allTextContents();
 assert.ok(choices.length>=2&&choices.every(line=>!notBeforeMeeting.test(line)));
 if(filename==='WISH2.html'){
  const directory=path.join(require('node:os').tmpdir(),'wish-test');
  fs.mkdirSync(directory,{recursive:true});
  await page.screenshot({path:path.join(directory,'sion-meeting-context.png')});
 }
 assert.deepEqual(errors,[]);
 await page.close();
 console.log(`${filename}: two messages sent through the phone UI get context-aware replies and choices.`);
}

async function checkConcurrentStoryChanges(browser,filename){
 const {page,errors}=await openGame(browser,filename,{width:393,height:852});
 const result=await page.evaluate(()=>{
  s=initial();s.playerName='루아';s.met=true;s.mode='manual';s.day=4;s.min=900;
  s.events=[];s.notifs=[];s.settings.notifications=false;s.flags.richDay=s.day;
  s.afterhoursFlow={version:2,steps:[],lens:0,publicMoves:{},history:[],seen:0,arrived:0,posted:0,opened:true,closed:false,nextAt:0};
  s.rel.sakuya.trust=20;s.rel.sakuya.interest=10;s.rel.sakuya.stage=1;
  const prompt=ahPromptFor('sakuya');
  const walk=ahReplyIndex(prompt,'같이 천천히 걸어요.');
  const postpone=ahReplyIndex(prompt,'오늘은 각자 쉬어요.');
  const reply=kakaoContextualFollowup('연습실 가기 전에 잠깐 시간 내줄 수 있어요? 지금은 얘기하기 어려워서요.',true);
  const repeated='네, 바뀌는 게 있으면 바로 알려드릴게요.';
  const suggestions=kakaoQuickReplies('sion',[{from:'me',text:repeated,t:'14:00',day:4},
   {from:'sion',text:'오늘 바뀐 거 있으면 저한테도 알려줘요.',t:'14:01',day:4}]);
  return {walk,postpone,reply,repeated,suggestions};
 });
 assert.equal(result.walk,0,'walking slowly is acceptance, not postponement');
 assert.equal(result.postpone,2,'an explicit request to rest is postponement');
 assert.match(result.reply.join(' '),/연습실 가기 전/u,'a later explanation does not erase the earlier plan');
 assert.ok(!result.suggestions.includes(result.repeated),'a recently sent line is not suggested again');
 assert.deepEqual(errors,[]);
 await page.close();
 console.log(`${filename}: the simultaneous meetup and recent-reply fixes are preserved.`);
}

(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
  for(const filename of ['WISH.html','WISH2.html'])
   for(const viewport of [{width:320,height:568},{width:393,height:852}])
    await checkSavedScreen(browser,filename,viewport);
  for(const filename of ['WISH.html','WISH2.html'])await checkDistinctVoices(browser,filename);
  await checkAIContextAndRepeatedOpening(browser);
  for(const filename of ['WISH.html','WISH2.html'])await checkActualChat(browser,filename);
  for(const filename of ['WISH.html','WISH2.html'])await checkConcurrentStoryChanges(browser,filename);
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
