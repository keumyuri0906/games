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
 // The chat is typed input only: no suggested-reply buttons are rendered for a saved room.
 const chips=await page.locator('[data-act="suggest"]').count();
 assert.equal(chips,0, `${filename}: the saved room shows no suggested replies`);
 assert.ok(await page.locator('#chatInput').isVisible(), `${filename}: the message input is there instead`);
 await page.reload();
 await page.waitForFunction(()=>typeof go==='function',null,{timeout:30000});
 await page.evaluate(()=>go('kakao','chat','sion'));
 assert.equal(await page.locator('[data-act="suggest"]').count(),0, 'the same rule applies to existing saved conversations');
 const saved=await page.evaluate(()=>s.chats.sion.map(x=>x.text));
 assert.deepEqual(saved,screenshotConversation.map(x=>x.text), 'existing messages were not rewritten');
 assert.ok(await page.locator('#chatInput').isVisible(), `${filename}: the room keeps the typed input`);
 assert.deepEqual(errors,[]);
 await page.close();
 console.log(`${filename} ${viewport.width}×${viewport.height}: saved meeting conversation and arrival/departure choices`);
}

async function checkDistinctVoices(browser,filename) {
 const {page,errors}=await openGame(browser,filename,{width:393,height:852});
 const result=await page.evaluate(()=>{
  s=initial();s.playerName='루아';s.met=true;s.mode='manual';s.day=1;s.min=615;
  s.events=[];s.notifs=[];s.settings.notifications=false;cloudToken='';cloudReady=false;
  const ids=['sion','riku','yushi','jaehee','ryo','sakuya'];
  const guides=Object.fromEntries(ids.map(id=>[id,voiceGuide(id,0,'kakao')]));
  const addresses={sameAge:memberAddressText('료 형이랑 같이 갈게요.','sakuya'),
   older:memberAddressText('재희 형이랑 같이 갈게요.','sakuya'),
   younger:memberAddressText('유우시 형이랑 같이 갈게요.','riku')};
  return {guides,addresses,rules:Object.fromEntries(M.map(member=>[member.id,member.rule]))};
 });
 assert.doesNotMatch(result.addresses.sameAge,/형/u,'Sakuya and Ryo are the same age');
 assert.match(result.addresses.older,/재희 형/u,'Jaehee is older than Sakuya, so his honorific is not erased');
 assert.doesNotMatch(result.addresses.younger,/형/u,'Yushi is younger than Riku');
 assert.equal(new Set(Object.values(result.guides)).size,6,'each member keeps a different prompt');
 const markers={sion:/“사쿠”|료를 특히 아끼/u,riku:/후쿠이 사투리/u,yushi:/말수가 가장 적/u,jaehee:/임자/u,ryo:/중고등학생 같은 말투/u,sakuya:/“우먀!”/u};
 for(const [id,pattern] of Object.entries(markers)){
  assert.match(result.guides[id],pattern,`${id}: the guide reaches the prompt`);
  assert.ok(result.guides[id].includes(result.rules[id]),`${id}: the member rule reaches the prompt`);
 }
 assert.deepEqual(errors,[]);
 await page.close();
 console.log(`${filename}: six member voices keep their own guide and prompt.`);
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
 await page.evaluate(()=>{
  cloudToken='test';cloudReady=true;cloudFlush=async()=>{};
  gemRequest=async()=>({candidates:[{content:{parts:[{text:JSON.stringify({reply:'네, 그때 봬요. 조심히 오세요.'})}]}}]});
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
 assert.deepEqual(choices,[],'the live chat has no suggested replies');
 if(filename==='WISH2.html'){
  const directory=path.join(require('node:os').tmpdir(),'wish-test');
  fs.mkdirSync(directory,{recursive:true});
  await page.screenshot({path:path.join(directory,'sion-meeting-context.png')});
 }
 assert.deepEqual(errors,[]);
 await page.close();
 console.log(`${filename}: two messages sent through the phone UI get typed replies without suggested-reply buttons.`);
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
  await checkConcurrentStoryChanges(browser,'WISH2.html');
 } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
