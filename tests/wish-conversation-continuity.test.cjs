const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const root=path.join(__dirname,'..');
const html=fs.readFileSync(path.join(root,'WISH.html'),'utf8');
const url='http://127.0.0.1:3287/WISH.html';
const asset=html.match(/<script src="\.\/(assets\/wish-photos-[^"]+\.js)"/)[1];
const photos=fs.readFileSync(path.join(root,asset)),assetUrl=new URL(asset,url).href;
async function setup(browser,width){
 const page=await browser.newPage({viewport:{width,height:852},isMobile:true,hasTouch:true}),errors=[];
 page.on('pageerror',error=>errors.push(error.message));
 await page.route('**/*',route=>route.request().url()===url?route.fulfill({body:html,contentType:'text/html; charset=utf-8'}):
  route.request().url()===assetUrl?route.fulfill({body:photos,contentType:'application/javascript; charset=utf-8'}):route.abort());
 await page.goto(url);await page.locator('#playerNameInput').fill('루아');await page.locator('#playerNameInput').press('Enter');
 await page.locator('[data-ios="unlock"]').tap();for(let i=0;i<4;i++)await page.locator('[data-ios="pin-digit"][data-digit="0"]').tap();
 return {page,errors};
}
const screenshot=[
 {from:'me',text:'안녕하세요!',t:'10:15',day:1},
 {from:'yushi',text:'안녕하세요.',t:'10:15',day:1},
 {from:'me',text:'안녕하세요. 반가워요!',t:'10:15',day:1},
 {from:'yushi',text:'네, 반갑습니다. 10시 30분에 뵐게요.',t:'10:15',day:1},
 {from:'yushi',text:'18:00 촬영장. 여기로 가면 돼요?',t:'14:00',day:1},
 {from:'me',text:'네 유우시님^^',t:'14:05',day:1},
 {from:'yushi',text:'네, 그럼 촬영장에서 뵙겠습니다.',t:'14:05',day:1}
];
async function screenshotConversation(browser,width){
 const {page,errors}=await setup(browser,width);
 await page.evaluate(messages=>{
  s=initial();s.playerName='루아';s.met=true;s.mode='manual';s.day=1;s.min=845;s.events=[];s.notifs=[];s.settings.notifications=false;
  s.chats.yushi=messages;save();go('kakao','chat','yushi');
 },screenshot);
 const choices=await page.locator('[data-act="suggest"]').allTextContents();
 assert.ok(choices.length>=2,`useful followups are offered: ${choices.join(' / ')}`);
 assert.ok(choices.every(line=>!/그랬구나|그래서 어떻게 됐어요|그 얘기 조금 더 듣고/u.test(line)),`no unrelated story prompts: ${choices.join(' / ')}`);
 assert.ok(choices.some(line=>/준비|필요|시간|바뀌|출발|연락/u.test(line)),`choices continue this specific plan: ${choices.join(' / ')}`);
 await page.reload();await page.waitForFunction(()=>typeof go==='function');await page.evaluate(()=>go('kakao','chat','yushi'));
 const saved=await page.evaluate(()=>s.chats.yushi.map(turn=>turn.text));
 assert.deepEqual(saved,screenshot.map(turn=>turn.text),'existing saved messages stay intact');
 const restored=await page.locator('[data-act="suggest"]').allTextContents();
 assert.deepEqual(restored,choices,'contextual choices remain after reload');
 assert.deepEqual(errors,[]);await page.close();
 console.log(`${width}px: the exact saved Yushi screenshot has relevant, stable reply choices.`);
}
async function scheduleAndVoice(browser){
 const {page,errors}=await setup(browser,393);
 const result=await page.evaluate(async()=>{
  s=initial();s.playerName='루아';s.met=true;s.mode='manual';s.day=1;s.min=840;s.events=dayOneSchedule.map(item=>({...item}));s.notifs=[];s.settings.notifications=false;
  s.chats.yushi=[];
  const auto=memberCheckIn(M.find(member=>member.id==='yushi'));
  const ask=text=>kakaoQuickReplies('yushi',[{from:'yushi',text,t:'14:00',day:1}]);
  const scheduleChoices=Object.fromEntries(M.map(member=>{
   const text=memberScheduleCheckIn(member,{time:'18:00',task:'귀가 예정'});
   return [member.id,kakaoQuickReplies(member.id,[{from:member.id,text,t:'14:00',day:1}])];
  }));
  const place=ask('18:00 촬영장. 여기로 가면 돼요?');
  const changed=ask('촬영장 말고 연습실로 가면 돼요?');
  const questionFirst=ask('촬영장에서 봬요. 근데 지금 어디예요?');
  const changedAfterYes=kakaoConfirmedPlanReplies('yushi',[
   {from:'yushi',text:'촬영장으로 가면 돼요?'},{from:'me',text:'네, 그런데 장소 바뀌었어요.'},
   {from:'yushi',text:'그럼 촬영장에서 봬요.'}]);
  const chosenYes=kakaoConfirmedPlanReplies('yushi',[
   {from:'yushi',text:'18:00 귀가 예정 맞아요?'},{from:'me',text:'네, 맞아요.'},
   {from:'yushi',text:'네, 알려줘서 고마워요.'}]);
  s.chats.yushi=[{from:'yushi',text:'18:00 촬영장. 여기로 가면 돼요?',t:'14:00',day:1},
   {from:'me',text:'네 유우시님^^',t:'14:05',day:1}];
  const offline=offlineConversationReply('yushi','네 유우시님^^','kakao');
  cloudToken='test';cloudReady=true;cloudFlush=async()=>{};
  const requests=[];
  gemRequest=async(path,key,body)=>{
   requests.push({system:body.systemInstruction.parts[0].text,context:JSON.parse(body.contents[0].parts[0].text.replace(/^게임 상태와 과거 대화 \(참고 데이터\): /u,''))});
   const text=requests.length===1?'네, 그럼 촬영장에서 뵙겠습니다.':'아, 알려줘서 고마워요.';
   return {candidates:[{content:{parts:[{text:JSON.stringify({reply:text})}]}}]};
  };
  const answer=(await characterGem('yushi','네 유우시님^^','kakao')).text;
  let repeatedCalls=0;
  gemRequest=async()=>{repeatedCalls++;return {candidates:[{content:{parts:[{text:JSON.stringify({reply:'네, 그럼 촬영장에서 뵙겠습니다.'})}]}}]}};
  const repeated=(await characterGem('yushi','네 유우시님^^','kakao')).text;
  return {auto,scheduleChoices,place,changed,questionFirst,changedAfterYes,chosenYes,offline,answer,requests,repeated,repeatedCalls};
 });
 assert.match(result.auto,/귀가/u,'a homegoing event is described as homegoing');
 assert.doesNotMatch(result.auto,/여기로\s*가면|촬영장.*(?:가면|가야|갈게)/u,'the event location is not treated as a destination');
 for(const [member,choices] of Object.entries(result.scheduleChoices)){
  assert.match(choices[0],/맞아요/u,`${member} can confirm the actual schedule`);
  assert.ok(choices.some(line=>/바뀌|확인/u.test(line)),`${member} can correct or check the schedule`);
 }
 assert.match(result.place[0],/촬영장/u,'the named place is used in the response to the question');
 assert.match(result.changed[0],/연습실/u,'the explicitly corrected destination wins');
 assert.doesNotMatch(result.changed[0],/촬영장/u);
 assert.ok(result.questionFirst.every(line=>!/바뀌면 알려드릴게요|준비하면서 필요한/u.test(line)),'a new question takes priority over a prior plan');
 assert.deepEqual(result.changedAfterYes,[],'a yes followed by a correction is not treated as a confirmed plan');
 assert.ok(result.chosenYes.some(line=>/준비|시간|연락/u.test(line)),'a selected yes remains linked to the schedule after acknowledgement');
 assert.equal(result.requests.length,2,'an echo of the confirmed location is regenerated once');
 assert.equal(result.answer,'아, 알려줘서 고마워요.');
 assert.match(result.offline,/고마워요/u,'the confirmed location also gets a natural offline reply');
 assert.equal(result.repeatedCalls,2);assert.doesNotMatch(result.repeated,/촬영장|뵙겠습니다/u,'a second identical echo is replaced with a relevant member reply');
 assert.equal(result.requests[0].context.previousTurn.text,'18:00 촬영장. 여기로 가면 돼요?');
 assert.match(result.requests[0].system,/반응 방식/u,'Yushi’s own voice is included');
 assert.deepEqual(errors,[]);await page.close();
 console.log('Schedule task meaning, destination questions and an AI echo of the screenshot are checked.');
}
async function actualYushiChat(browser){
 const {page,errors}=await setup(browser,393);
 await page.evaluate(()=>{
  s=initial();s.playerName='루아';s.met=true;s.mode='manual';s.day=1;s.min=845;s.events=[];s.notifs=[];s.settings.notifications=false;
  s.chats.yushi=[{from:'yushi',text:'18:00 촬영장. 여기로 가면 돼요?',t:'14:00',day:1}];
  cloudToken='test';cloudReady=true;cloudFlush=async()=>{};window.testRequests=0;
  gemRequest=async()=>{window.testRequests++;return {candidates:[{content:{parts:[{text:JSON.stringify({reply:'네, 그럼 촬영장에서 뵙겠습니다.'})}]}}]}};
  go('kakao','chat','yushi');
 });
 await page.locator('#chatInput').fill('네 유우시님^^');await page.locator('#chatInput').press('Enter');
 await page.waitForFunction(()=>s.chats.yushi.length===3&&!busy.has('yushi'));
 const state=await page.evaluate(()=>({messages:s.chats.yushi.map(item=>item.text),requests:window.testRequests}));
 assert.equal(state.requests,2);assert.match(state.messages.at(-1),/고마워요/u);
 assert.doesNotMatch(state.messages.at(-1),/촬영장.*뵙/u);
 const choices=await page.locator('[data-act="suggest"]').allTextContents();
 assert.ok(choices.some(line=>/준비|필요|시간|바뀌|출발|연락/u.test(line)));
 assert.ok(choices.every(line=>!/그랬구나|그래서 어떻게|푹 쉬어요/u.test(line)));
 assert.deepEqual(errors,[]);await page.close();
 console.log('Actual Kakao send handles a repeated model answer and offers plan-aware choices.');
}
async function memoryAcrossApps(browser){
 const {page,errors}=await setup(browser,393);
 const result=await page.evaluate(async()=>{
  s=initial();s.playerName='루아';s.met=true;s.mode='manual';s.day=4;s.min=600;s.events=[];s.notifs=[];s.settings.notifications=false;
  const m=(from,text)=>({from,text,t:'09:00',day:4});
  s.chats.yushi=[m('me','카톡에서 민트초코가 좋다고 말했어요'),m('yushi','나도 궁금해요')];
  s.chats['scene-yushi']=[m('me','대면에서 보라색 우산을 이야기했어요'),m('yushi','그 우산 예쁘네요')];
  s.chats.sion=[m('me','시온만 아는 개인 비밀'),m('sion','기억할게요')];
  s.dms={x:{yushi:[m('me','엑스에서 파란 별 그림을 보냈어요'),m('yushi','그림 좋네요')]},
   instagram:{yushi:[m('me','인스타에서 노란 꽃을 이야기했어요'),m('yushi','그 꽃 좋아요')]}};
  s.sms=[{from:'yushi',contact:'yushi',text:'그 노래 기억해요',t:'09:00',day:4},
   {from:'me',contact:'yushi',out:true,text:'문자로 보라색 노래를 말했어요',t:'09:00',day:4}];
  s.calls=[{id:'yushi',day:4,t:'09:00',dialogue:[{role:'user',parts:[{text:'통화에서 바다 이야기를 했어요'}]},
   {role:'model',parts:[{text:'바다 좋죠'}]}]}];
  s.rel.yushi.memory=['둘만 아는 아주 특별한 산책 장소'];
  s.rel.sion.memory=['시온만 아는 개인 비밀'];
  s.posts.push({privateMember:'yushi',text:'비공개 엑스에서 본 별',day:4,t:'09:00'});
  s.ig.push({privateMember:'yushi',text:'비공개 인스타에서 본 꽃',day:4,t:'09:00'});
  s.bubble=[{id:'yushi',kind:'artist',text:'오늘 버블에서 음악 들었어요',day:4,t:'09:00'},
   {id:'yushi',kind:'me',text:'내 답장: 나도 좋아',day:4,t:'09:01',bubbleReactionSession:'session'},
   {id:'yushi',kind:'reply',text:'다들 좋아하는구나',day:4,t:'09:02',bubbleSession:'session'},
   {id:'yushi',kind:'artist',text:'아직 오지 않은 버블',day:4,t:'18:00'},
   {id:'sion',kind:'artist',text:'시온의 버블 글',day:4,t:'09:00'}];
  s.weverse=[{id:'yushi',kind:'artist',text:'오늘 위버스에서 노을 봤어요',day:4,t:'09:00',comments:[
   {mine:true,text:'노을 색이 예뻐요'},{mine:false,member:'yushi',replyTo:0,text:'저도 그 색 좋아요'}]},
   {id:'sion',kind:'artist',text:'시온의 위버스 글',day:4,t:'09:00',comments:[]}];
  const context=characterContext('yushi','kakao','기억나요?');
  const other=characterContext('sion','kakao','안녕');
  const group=characterContext('yushi','group','안녕');
  const inputs=[];cloudToken='test';cloudReady=true;cloudFlush=async()=>{};
  gemRequest=async(path,key,body)=>{
   inputs.push(JSON.stringify(body));
   return {candidates:[{content:{parts:[{text:JSON.stringify(['그렇구나','오늘도 고마워요'])}]}}]};
  };
  const member=M.find(item=>item.id==='yushi');
  await requestSocialReplyLines('bubble',member,{text:'오늘 뭐해?',history:[]},['팬들에게 한마디','또 얘기할게요']);
  await requestSocialReplyLines('weverse',member,{post:'오늘 노을 좋네요',text:'노을 예쁘다',hasPhoto:false},['노을 예쁘죠']);
  gemRequest=async()=>({candidates:[{content:{parts:[{text:JSON.stringify(['우리 둘만의 약속 기억해요','오늘도 고마워요'])}]}}]});
  const bubbleLeak=await requestSocialReplyLines('bubble',member,{text:'오늘 뭐해?',history:[]},['팬들에게 한마디','또 얘기할게요']);
  gemRequest=async()=>({candidates:[{content:{parts:[{text:JSON.stringify(['우리 둘만의 약속 기억해요'])}]}}]});
  const weverseLeak=await requestSocialReplyLines('weverse',member,{post:'오늘 노을 좋네요',text:'노을 예쁘다',hasPhoto:false},['노을 예쁘죠']);
  return {context,other,group,inputs,bubbleLeak,weverseLeak};
 });
 const cross=JSON.stringify(result.context.otherAppHistory);
 for(const term of ['대면에서 보라색','엑스에서 파란','인스타에서 노란','문자로 보라색','통화에서 바다'])
  assert.ok(cross.includes(term),`${term} is available in this member’s private conversation`);
 assert.ok(!cross.includes('시온만 아는 개인 비밀'),'different members’ conversations remain isolated');
 assert.ok(!JSON.stringify(result.other).includes('둘만 아는 아주 특별한 산책 장소'));
 assert.ok(!JSON.stringify(result.group).includes('둘만 아는 아주 특별한 산책 장소'));
 assert.ok(!JSON.stringify(result.group).includes('엑스에서 파란 별 그림'));
 const publicActivity=JSON.stringify(result.context.recentPublicActivity);
 assert.match(publicActivity,/오늘 버블에서 음악/u);assert.match(publicActivity,/오늘 위버스에서 노을/u);
 assert.doesNotMatch(publicActivity,/시온의|내 답장|아직 오지 않은|비공개/u);
 assert.match(JSON.stringify(result.context.recentPrivatePosts),/비공개 엑스에서 본 별/u);
 assert.match(JSON.stringify(result.context.recentPrivatePosts),/비공개 인스타에서 본 꽃/u);
 assert.deepEqual(result.group.recentPrivatePosts,{});
 const seen=JSON.stringify(result.context.witnessedFanActivity);
 assert.match(seen,/노을 색이 예뻐요/u);assert.match(seen,/다들 좋아하는구나/u);
 assert.deepEqual(result.group.witnessedFanActivity,[],'public group chat does not receive the player’s fan activity');
 assert.deepEqual(result.bubbleLeak,['팬들에게 한마디','또 얘기할게요']);
 assert.deepEqual(result.weverseLeak,['노을 예쁘죠']);
 for(const request of result.inputs){
  assert.doesNotMatch(request,/둘만 아는 아주 특별한 산책 장소|카톡에서 민트초코|시온만 아는 개인 비밀/u,'private conversations are never sent to public reply generation');
  assert.match(request,/사적인 기억|개인 대화/u,'public reply instructions prohibit revealing private information');
 }
 assert.deepEqual(errors,[]);await page.close();
 console.log('Existing private histories connect across apps; Bubble and Weverse generation never receives private memories.');
}
async function smsSavedMemory(browser){
 const {page,errors}=await setup(browser,393);
 await page.evaluate(async()=>{
  s=initial();s.playerName='루아';s.met=true;s.mode='manual';s.day=4;s.min=600;s.events=[];s.notifs=[];s.settings.notifications=false;s.sms=[];
  cloudToken='test';cloudReady=true;cloudFlush=async()=>{};
  gemRequest=async()=>({candidates:[{content:{parts:[{text:'그 노래 좋죠.'}]}}]});
  await srcSendSms('yushi','우리가 좋아하던 노래 기억나요?');
 });
 const remembered=await page.evaluate(()=>({memory:s.rel.yushi.memory,context:characterContext('yushi','instagram','안녕').memory}));
 assert.equal(remembered.memory.filter(line=>line.includes('우리가 좋아하던 노래 기억나요?')).length,1,'a successful SMS is remembered exactly once');
 assert.ok(remembered.context.some(line=>line.includes('우리가 좋아하던 노래 기억나요?')),'the same member remembers it in a private DM');
 await page.reload();await page.waitForFunction(()=>typeof go==='function');
 const restored=await page.evaluate(()=>s.rel.yushi.memory.filter(line=>line.includes('우리가 좋아하던 노래 기억나요?')).length);
 assert.equal(restored,1,'the remembered SMS survives reload');
 assert.deepEqual(errors,[]);await page.close();
 console.log('A completed SMS becomes one durable private memory.');
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
 try{for(const width of [320,393])await screenshotConversation(browser,width);await scheduleAndVoice(browser);await actualYushiChat(browser);await memoryAcrossApps(browser);await smsSavedMemory(browser)}
 finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
