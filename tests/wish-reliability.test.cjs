const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const root=path.join(__dirname,'..');
const html=fs.readFileSync(path.join(root,'WISH.html'),'utf8');
const url='http://127.0.0.1:3282/WISH.html';
const asset=html.match(/<script src="\.\/(assets\/wish-photos-[^"]+\.js)"/)[1];
const photos=fs.readFileSync(path.join(root,asset)),assetUrl=new URL(asset,url).href;

async function setup(browser,width=393,height=852){
 const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>r.request().url()===url?r.fulfill({body:html,contentType:'text/html; charset=utf-8'}):
  r.request().url()===assetUrl?r.fulfill({body:photos,contentType:'application/javascript; charset=utf-8'}):r.abort());
 await page.goto(url);await page.locator('#playerNameInput').fill('루아');await page.locator('#playerNameInput').press('Enter');
 await page.locator('[data-ios="unlock"]').tap();for(let i=0;i<4;i++)await page.locator('[data-ios="pin-digit"][data-digit="0"]').tap();
 return {page,errors};
}
async function reliability(browser,width,height){
 const {page,errors}=await setup(browser,width,height);
 const got=await page.evaluate(async()=>{
  const reset=()=>{s=initial();s.playerName='루아';s.met=true;s.mode='manual';s.day=4;s.min=600;s.events=[];s.notifs=[];s.settings.notifications=false;
   s.chats.sion=[];cloudToken='fixture-token';cloudReady=false;replyErrors.clear();};
  const response=text=>({candidates:[{content:{parts:[{text:JSON.stringify({reply:text})}]}}]});

  reset();gemRequest=async()=>{throw new TypeError('network unavailable')};
  await reply('sion','뭐 해?','kakao');
  const temporary={chat:s.chats.sion.map(x=>x.text),error:replyErrors.get('kakao:sion')||null,memories:[...s.rel.sion.memory]};

  reset();gemRequest=async()=>({promptFeedback:{blockReason:'SAFETY'}});
  await reply('sion','뭐 해?','kakao');
  const blocked={chat:s.chats.sion.map(x=>x.text),error:replyErrors.get('kakao:sion')?.message};

  reset();gemRequest=async()=>{throw new TypeError('network unavailable')};
  await reply('sion','그때 누가 무슨 말을 했어요?','kakao');
  const unknown={chat:s.chats.sion.map(x=>x.text),error:replyErrors.get('kakao:sion')?.message};

  reset();s.chats.sion=[{from:'sion',text:'오늘은 연습하다가 시간이 금방 갔어요.',t:'09:20',day:4},{from:'me',text:'그랬구나',t:'09:22',day:4}];
  const sent=[];gemRequest=async(path,key,body)=>{sent.push(body.systemInstruction.parts[0].text);return response(sent.length===1?'오늘은 연습하다가 시간이 금방 갔어요.':'지금은 잠깐 쉬고 있어요.');};
  const ai=await characterGem('sion','오늘 뭐 했어?','kakao');
  const repeat={out:ai.text,calls:sent.length,repair:sent[1]||''};
  reset();s.chats.sion=[{from:'sion',text:'네, 그럼 이따 연습실에서 뵐게요.',t:'10:00',day:4}];
  let openingCalls=0;gemRequest=async()=>response(++openingCalls===1?'네, 그럼 조심히 오세요.':'조심히 오세요.');
  const opening={out:(await characterGem('sion','늦지 않게 갈게요.','kakao')).text,calls:openingCalls};
  reset();s.chats.sion=[{from:'sion',text:'오늘은 연습하다가 시간이 금방 갔어요.',t:'09:20',day:4}];
  let stuckCalls=0;gemRequest=async()=>{stuckCalls++;return response('오늘은 연습하다가 시간이 금방 갔어요.')};
  const stuck={out:(await characterGem('sion','오늘 뭐 했어?','kakao')).text,calls:stuckCalls};

  reset();const nameError=validateCharacter('루아님, 고생했어요.','sion','kakao','');
  const legal=validateCharacter('루아, 고생했어요.','sion','kakao','');
  const sceneName=comebackNight({focus:'sakuya',steps:[]},0,{variant:0,work:0}).open;
  const originalRandom=Math.random;Math.random=()=>0;const voiceName=voicePick('ryo','closeWork');Math.random=originalRandom;
  s.playerName='민준';Math.random=()=>0;const finalConsonantName=voicePick('jaehee','closeWork');Math.random=originalRandom;
  s.playerName='민.지';const exactSpecial=validateCharacter('민.지님, 고생했어요.','sion','kakao','');
  const notSpecial=validateCharacter('민하지님, 고생했어요.','sion','kakao','');

  reset();s.sms=[];srcSmsError.clear();gemRequest=async()=>{throw new TypeError('network unavailable')};
  await srcSendSms('sion','뭐 해?');
  const sms={items:srcSmsThread('sion').map(x=>({out:!!x.out,pending:!!x.pending,text:x.text})),error:srcSmsError.get('sion')||null};

  reset();s.chats.sion=[{from:'sion',text:'이건 개인 대화에서만 한 비밀이에요.',t:'09:00',day:4}];
  s.chats.group=[{from:'sion',text:'연습실에서 봐요.',t:'09:01',day:4}];
  const groupContext=JSON.stringify(characterContext('sion','group','뭐 해?'));
  gemRequest=async()=>{throw new TypeError('network unavailable')};
  await reply('group','시온 뭐 해?','kakao');
  const group={context:groupContext,messages:s.chats.group.map(x=>x.text),personal:s.chats.sion.map(x=>x.text)};

  reset();s.rel.ryo.memory=['료와 카페에서 그림 이야기를 했다.'];s.rel.sion.memory=['시온과만 나눈 비밀 이야기.'];
  s.dms={instagram:{ryo:[{from:'ryo',text:'인스타에서 얘기한 사진',t:'09:00',day:4}]},
   x:{ryo:[{from:'ryo',text:'X에서 얘기한 영상',t:'09:00',day:4}]}};
  const dm={instagram:characterContext('ryo','instagram','안녕'),x:characterContext('ryo','x','안녕'),group:characterContext('ryo','group','안녕')};
  s.socialFollows={instagram:{ryo:true},x:{ryo:true}};
  let requestBody;gemRequest=async(path,key,body)=>{requestBody=body;return {candidates:[{content:{parts:[{text:'저도 좋아요!'}]}}]}};
  await reply('ryo','그림 예쁘네요','instagram');
  dm.sent={memory:s.rel.ryo.memory.at(-1),crossApp:characterContext('ryo','x','안녕').memory,
   system:requestBody?.systemInstruction.parts[0].text||'',instagram:s.dms.instagram.ryo.map(x=>x.text),x:s.dms.x.ryo.map(x=>x.text)};
  return {temporary,blocked,unknown,repeat,opening,stuck,nameError,legal,sceneName,voiceName,finalConsonantName,exactSpecial,notSpecial,sms,group,dm};
 });
 assert.equal(got.temporary.chat.length,1,'a temporary AI outage uses an available on-topic fallback');
 assert.ok(got.temporary.chat[0]);assert.equal(got.temporary.error,null);
 assert.equal(got.temporary.memories.length,1,'the local reply is remembered once');
 assert.equal(got.blocked.chat.length,0,'a safety-blocked AI request is not replaced with an invented reply');
 assert.ok(got.blocked.error);
 assert.equal(got.unknown.chat.length,0,'unknown context is not replaced by a guessed reply');assert.ok(got.unknown.error);
 assert.equal(got.repeat.calls,2,'a repeated AI message is retried once');
 assert.equal(got.repeat.out,'지금은 잠깐 쉬고 있어요.');assert.match(got.repeat.repair,/반복/u);
 assert.equal(got.opening.calls,2);assert.equal(got.opening.out,'조심히 오세요.');
 assert.equal(got.stuck.calls,2);assert.ok(got.stuck.out,'a second valid but repeated answer does not make the chat fail');
 assert.match(got.nameError,/호칭/u);assert.equal(got.legal,'');
 assert.match(got.sceneName,/루아 씨/u);assert.doesNotMatch(got.sceneName,/유리/u,'the story uses the current name');
 assert.match(got.voiceName,/루아/u);assert.doesNotMatch(got.voiceName,/유리/u);
 assert.match(got.finalConsonantName,/민준아/u,'the vocative particle follows the chosen name');
 assert.match(got.exactSpecial,/호칭/u);assert.equal(got.notSpecial,'','player names are escaped before building a regex');
 assert.equal(got.sms.items.length,2,'SMS retains the outgoing message and one local response');
 assert.equal(got.sms.items[0].out,true);assert.equal(got.sms.items[0].pending,false);
 assert.equal(got.sms.items[1].out,false);assert.equal(got.sms.error,null);
 assert.ok(!got.group.context.includes('이건 개인 대화에서만 한 비밀이에요.'));
 assert.ok(!got.group.messages.some(text=>text.includes('비밀이에요')),'group fallback does not copy the private conversation');
 assert.deepEqual(got.group.personal,['이건 개인 대화에서만 한 비밀이에요.']);
 assert.ok(got.dm.instagram.memory.includes('료와 카페에서 그림 이야기를 했다.'),'the same member remembers shared history in Instagram DM');
 assert.ok(got.dm.x.memory.includes('료와 카페에서 그림 이야기를 했다.'),'the same member remembers shared history in X DM');
 assert.ok(!JSON.stringify(got.dm).includes('시온과만 나눈 비밀 이야기.'),'another member’s private history stays private');
 assert.deepEqual(got.dm.group.memory,[],'a public work room never receives a private memory');
 assert.match(JSON.stringify(got.dm.instagram.history),/인스타에서 얘기한 사진/u);
 assert.doesNotMatch(JSON.stringify(got.dm.instagram.history),/X에서 얘기한 영상/u,'each app keeps its own message thread');
 assert.equal(got.dm.instagram.channelIdentity.handle,'@ry.roll');
 assert.equal(got.dm.x.channelIdentity.handle,'@ry__clip');
 assert.match(got.dm.sent.memory,/그림 예쁘네요/u,'a new private DM becomes this member’s own memory');
 assert.ok(got.dm.sent.crossApp.includes(got.dm.sent.memory),'the same member can remember the DM on another app');
 assert.match(got.dm.sent.system,/channelIdentity/u,'the AI receives the room identity rules');
 assert.deepEqual(got.dm.sent.x,['X에서 얘기한 영상'],'recording the memory does not move messages between apps');
 assert.deepEqual(errors,[]);await page.close();
 console.log(`WISH ${width}x${height}: transient AI, safety, contextual repetition, names and SMS passed.`);
}
async function isolatedLogin(browser){
 const one=await setup(browser),two=await setup(browser);
 try{
  for(const [page,name] of [[one.page,'루아'],[two.page,'다온']]){
   await page.evaluate(name=>{s=initial();s.playerName=name;s.day=name==='루아'?3:8;cloudToken='';cloudReady=false;
    localRemove(TOKEN_KEY);stopSharedSave();save();window.__testPaths=[];
    cloudRequest=async(path)=>{window.__testPaths.push(path);return {token:'test-shared-ai-token'}};cloudConnect();},name);
   await page.locator('#cloudPass').fill('test-only');await page.locator('#cloudLogin button').tap();
   await page.waitForFunction(()=>aiReady()&&!document.querySelector('#cloudGate'));
  }
  const states=await Promise.all([one.page,two.page].map(page=>page.evaluate(()=>({name:s.playerName,day:s.day,mode:sharedSaveMode(),paths:window.__testPaths}))));
  assert.deepEqual(states.map(x=>[x.name,x.day]),[['루아',3],['다온',8]]);
  for(const state of states){assert.ok(!state.mode,'AI login does not opt into shared saves');assert.deepEqual(state.paths,['/auth']);}
  assert.deepEqual(one.errors,[]);assert.deepEqual(two.errors,[]);
  console.log('Two browsers can share AI access without loading or replacing each other’s game save.');
 }finally{await one.page.close();await two.page.close()}
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
 try{for(const [w,h] of [[320,568],[393,852]])await reliability(browser,w,h);await isolatedLogin(browser)}
 finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
