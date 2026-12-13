const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const root=path.join(__dirname,'..');
async function setup(browser,file,width,height=852){
 const html=fs.readFileSync(path.join(root,file),'utf8'),url=`http://127.0.0.1:3270/${file}`;
 const photosPath=html.match(/<script src="\.\/(assets\/wish-photos-[^"]+\.js)"/)[1];
 const photos=fs.readFileSync(path.join(root,photosPath)),photoUrl=new URL(photosPath,url).href;
 const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true});
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.route('**/*',route=>route.request().url()===url?route.fulfill({body:html,contentType:'text/html; charset=utf-8'}):
  route.request().url()===photoUrl?route.fulfill({body:photos,contentType:'application/javascript; charset=utf-8'}):route.abort());
 await page.goto(url);await page.locator('#playerNameInput').fill('루아');await page.locator('#playerNameInput').press('Enter');
 await page.locator('[data-ios="unlock"]').tap();for(let i=0;i<4;i++)await page.locator('[data-ios="pin-digit"][data-digit="0"]').tap();
 return {page,errors};
}
async function mechanics(browser,file){
 const {page,errors}=await setup(browser,file,393);
 const result=await page.evaluate(()=>{
  const reset=()=>{s=initial();s.playerName='루아';s.met=true;s.mode='manual';s.day=3;s.min=600;s.events=[];s.notifs=[];s.settings.notifications=false;cloudToken='';cloudReady=false;};
  const member=id=>M.find(m=>m.id===id);
  reset();for(const m of M){s.rel[m.id].trust=20;s.rel[m.id].interest=10}
  const othersBefore=JSON.stringify(s.rel.sion),before=memberScores(member('riku'));
  relation('riku','초코 좋아하세요?',0,'kakao');
  const after=memberScores(member('riku')),event=s.rel.riku.relationshipChanges.at(-1),intent=s.rel.riku.lastSignal.intent;
  const othersAfter=JSON.stringify(s.rel.sion),count=s.rel.riku.relationshipChanges.length;
  relation('riku','초코 좋아하세요?',0,'kakao');const repeatCount=s.rel.riku.relationshipChanges.length;
  const profiles=[];for(const m of M){if(m.id!=='riku')relation(m.id,'초코 좋아하세요?',0,'kakao');profiles.push({id:m.id,intent:m.id==='riku'?intent:s.rel[m.id].lastSignal?.intent,trust:s.rel[m.id].trust,interest:s.rel[m.id].interest,curiosity:bondTraits(s.rel[m.id]).curiosity})}
  reset();s.rel.sion.trust=20;relation('sion','너 싫어하는 음식 있어?',0,'kakao');const negativeQuestion=s.rel.sion.lastSignal?.intent;
  reset();s.rel.riku.trust=20;relation('riku','너 좋아해요',0,'kakao');const confession=s.rel.riku.lastSignal?.intent;
  reset();s.rel.riku.trust=20;relation('riku','꺼져 초코 좋아해요?',0,'kakao');const insult=s.rel.riku.lastSignal?.intent;
  reset();for(const m of M){s.rel[m.id].trust=20;s.rel[m.id].interest=10;s.rel[m.id].stage=1;relation(m.id,'왜 답장 안 해',0,'kakao')}
  const pressures=Object.fromEntries(M.map(m=>[m.id,memberScores(m).부담감]));
  relation('riku','왜 답장 안 해',0,'kakao');const repeatedPressure=memberScores(member('riku')).부담감;
  s.min+=181;const prolonged=memberNeedsSpace('riku'),singleFades=memberScores(member('sion')).부담감;
  reset();const r=s.rel.sion;r.bondTrace={at:s.day*1440+s.min,values:{pressure:4}};
  for(let i=0;i<7;i++){s.day++;recordBondTrace(r,'thanks')}
  const decay={pressure:bondTrace(r,'pressure'),expected:4*Math.pow(.92,7)};
  reset();const rel=s.rel.yushi;rel.trust=40;rel.interest=25;rel.stage=2;
  const date={member:'yushi',day:s.day,min:s.min,title:'저녁 산책',place:'공원',choice:'walk',needsRest:true};
  s.romance={dates:[date],incidents:[],news:[],lastTick:0};const dateBefore=memberScores(member('yushi'));
  s.events.push({plan:'yushi',state:'booked',day:s.day,min:s.min,choice:'walk'});
  s.loc='집';resolveDateMoment(date,'stay');
  const remoteIgnored=!date.decision&&!rel.relationshipChanges?.length;
  s.loc=date.place;
  const samePlace=canTalkHere(date.member);
  resolveDateMoment(date,'stay');const dateAfter=memberScores(member('yushi')),dateEvent=rel.relationshipChanges?.at(-1);
  closeSheet();reset();rememberMediaChoice({member:'riku',id:'public-issue'},'privacy');const mediaEvent=s.rel.riku.relationshipChanges?.at(-1);
  reset();chooseShift(s.day,'rest');const field=Object.values(s.rel).flatMap(item=>item.relationshipChanges||[]).find(e=>e.source==='현장 업무');
  return {before,after,event,intent,othersBefore,othersAfter,count,repeatCount,profiles,negativeQuestion,confession,insult,pressures,repeatedPressure,prolonged,singleFades,decay,remoteIgnored,samePlace,dateBefore,dateAfter,dateEvent,mediaEvent,field};
 });
 assert.equal(result.intent,'curiosity');assert.equal(result.event.source,'카카오톡');assert.equal(result.event.reason,'취향이나 생각에 관심을 보임');
 assert.equal(result.count,result.repeatCount,'repeating a message does not add an extra relationship event');assert.equal(result.othersBefore,result.othersAfter,'one member’s message does not change other members');
 assert.deepEqual(Object.fromEntries(result.event.changes),Object.fromEntries(Object.entries(result.after).filter(([key,value])=>Number.isFinite(result.before[key])&&value!==result.before[key]).map(([key,value])=>[key,value-result.before[key]])));
 assert.ok(result.profiles.every(p=>p.intent==='curiosity'));assert.ok(new Set(result.profiles.map(p=>`${p.trust}:${p.interest}:${p.curiosity}`)).size>=4,'members respond with different weights');
 assert.equal(result.negativeQuestion,'curiosity');assert.equal(result.confession,'affection');assert.equal(result.insult,'harsh');
 assert.ok(Object.values(result.pressures).every(n=>n>=22&&n<70),'one message has a meaningful but bounded effect');
 assert.ok(result.pressures.yushi>result.pressures.riku,'sensitivity varies by member');
 assert.ok(result.repeatedPressure>result.pressures.riku&&result.prolonged,'repeated pressure has a lasting consequence');
 assert.ok(result.singleFades<result.pressures.sion,'a single incident eases with time');
 assert.ok(Math.abs(result.decay.pressure-result.decay.expected)<1e-8,'small impressions continue fading even when new interactions occur');
 assert.ok(result.remoteIgnored,'a remote date choice changes nothing');
 assert.ok(result.samePlace,'the booked date puts both people at the same venue');
 assert.ok(result.dateEvent,'a choice made together writes a relationship event');
 assert.equal(result.dateEvent.source,'약속');assert.equal(result.dateEvent.reason,'함께하는 시간을 늘림');
 assert.deepEqual(Object.fromEntries(result.dateEvent.changes),Object.fromEntries(Object.entries(result.dateAfter).filter(([key,value])=>Number.isFinite(result.dateBefore[key])&&value!==result.dateBefore[key]).map(([key,value])=>[key,value-result.dateBefore[key]])));
 assert.equal(result.mediaEvent.source,'공개 이슈');assert.equal(result.mediaEvent.reason,'사생활 추측 자제 요청');assert.equal(result.field.source,'현장 업무');assert.ok(result.field.changes.length);
 assert.deepEqual(errors,[]);await page.close();console.log(`${file}: contextual preferences, six member differences, fading, dates and consequences passed.`);
}
async function ui(browser,file,width,height){
 const {page,errors}=await setup(browser,file,width,height);
 await page.evaluate(()=>{s=initial();s.playerName='루아';s.met=true;s.mode='manual';s.day=3;s.min=600;s.events=[];s.notifs=[];s.settings.notifications=false;s.rel.riku.trust=20;s.rel.riku.interest=10;s.chats.riku=[];cloudToken='test';cloudReady=true;cloudFlush=async()=>{};
 gemRequest=async()=>({candidates:[{content:{parts:[{text:JSON.stringify({reply:'그럼 잠깐 쉴게요. 말해 줘서 고마워요.',relationship:{kind:'space',target:'member',confidence:'high',evidence:'푹 쉬세요'}})}]}}]});
 save();go('kakao','chat','riku')});
 await page.locator('#chatInput').fill('무리하지 말고 푹 쉬세요');await page.locator('#chatInput').press('Enter');
 await page.waitForFunction(()=>s.rel.riku.relationshipChanges?.length===1);
 const saved=await page.evaluate(()=>({event:s.rel.riku.relationshipChanges[0],score:memberScores(M.find(m=>m.id==='riku')),other:JSON.stringify(s.rel.sion)}));
 assert.equal(saved.event.source,'카카오톡');assert.equal(saved.event.reason,'서두르지 않고 여유를 줌');
 await page.evaluate(()=>go('settings','member-status','riku'));
 await page.getByText('최근 관계 변화',{exact:true}).waitFor();assert.equal(await page.locator('.bond-history-entry').count(),1);
 assert.match(await page.locator('.bond-history-entry').innerText(),/서두르지 않고 여유를 줌/u);
 assert.equal(await page.locator('[data-act="romance-person"]').count(),0,'member stats have no duplicate action');
 const extra=page.locator('.bond-history-more summary');if(await extra.count()){await extra.first().tap();assert.notEqual(await page.locator('.bond-history-more').first().getAttribute('open'),null)}
 const boxes=await page.locator('.bond-history').evaluate(el=>({client:el.clientWidth,scroll:el.scrollWidth}));assert.ok(boxes.scroll<=boxes.client+1,'the history fits the mobile viewport');
 await page.reload();await page.waitForFunction(()=>typeof memberScores==='function');
 const restored=await page.evaluate(()=>({events:s.rel.riku.relationshipChanges,score:memberScores(M.find(m=>m.id==='riku')),other:JSON.stringify(s.rel.sion)}));
 assert.deepEqual(restored.events,[saved.event]);assert.deepEqual(restored.score,saved.score);assert.equal(restored.other,saved.other);
 await page.evaluate(()=>go('settings','member-status','sion'));assert.match(await page.locator('.bond-history').innerText(),/아직 기록이 없어요/u);
 assert.deepEqual(errors,[]);await page.close();console.log(`${file} ${width}px: actual message, numeric history, touch layout and reload passed.`);
}
(async()=>{
 const launch={...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:fs.existsSync('/usr/bin/chromium')?{executablePath:'/usr/bin/chromium'}:{}),args:['--no-sandbox']};
 const browser=await chromium.launch(launch);try{for(const file of ['WISH.html','WISH2.html']){await mechanics(browser,file);for(const [width,height] of [[320,568],[393,852]])await ui(browser,file,width,height)}}finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
