const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const root=path.join(__dirname,'..');
const games=['WISH.html','WISH2.html'];
const target=process.argv[2];
if(target)assert.ok(games.includes(target),'Expected WISH.html or WISH2.html');
async function check(browser,file){
 const html=fs.readFileSync(path.join(root,file),'utf8'),url=`http://127.0.0.1:3272/${file}`;
 const asset=html.match(/<script src="\.\/(assets\/wish-photos-[^"]+\.js)"/)[1],photos=fs.readFileSync(path.join(root,asset)),assetUrl=new URL(asset,url).href;
 const page=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true});const errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.route('**/*',route=>route.request().url()===url?route.fulfill({body:html,contentType:'text/html; charset=utf-8'}):route.request().url()===assetUrl?route.fulfill({body:photos,contentType:'application/javascript'}):route.abort());
 await page.goto(url);await page.locator('#playerNameInput').fill('루아');await page.locator('#playerNameInput').press('Enter');await page.locator('[data-ios="unlock"]').tap();for(let i=0;i<4;i++)await page.locator('[data-ios="pin-digit"][data-digit="0"]').tap();
 const result=await page.evaluate(async()=>{
  // This matrix deliberately exercises the retained After Hours route, not the 30-day route.
  if(typeof monthCanRun==='function')monthCanRun=()=>false;
  const reset=(steps=[])=>{
   s=initial();s.playerName='루아';s.met=true;s.mode='manual';s.day=4;s.min=900;s.events=[];s.notifs=[];s.settings.notifications=false;s.flags.richDay=s.day;
   s.afterhoursFlow={version:2,steps:[...steps],lens:0,publicMoves:{},history:[],seen:0,arrived:steps.length,posted:steps.length,opened:true,closed:false,nextAt:0};
   for(const m of M){s.rel[m.id].trust=20;s.rel[m.id].interest=10;s.rel[m.id].stage=1;s.chats[m.id]=[]}
   cloudToken='';cloudReady=false;
  };
  const tagged=(id,episode)=>{s.chats[id]=[{from:id,text:'이 이야기를 이어서 하고 싶어요.',t:'14:58',day:s.day,ahEpisode:episode}]};
  reset();const id='sakuya',story=memberStories[id].find(item=>item.id==='snack');
  s.chats[id]=[{from:id,text:story.open,t:'14:58',day:s.day}];s.rel[id].storyArc={id:story.id,state:'waiting',day:s.day,prompt:story.open};
  const normalChoice=story.choices[1].text;send(id,normalChoice);await Promise.resolve();
  const normal={flow:[...s.afterhoursFlow.steps],arc:s.rel[id].storyArc,expected:story.choices[1].reply,reply:s.chats[id].at(-1).text};
  reset();tagged(id,0);const p=ahPromptFor(id),option=ahChoices(p).find(([index])=>index===0)[1];
  const before={trust:s.rel[id].trust,interest:s.rel[id].interest,other:JSON.stringify(s.rel.riku)};
  send(id,option);const once={steps:[...s.afterhoursFlow.steps],trust:s.rel[id].trust,interest:s.rel[id].interest,other:JSON.stringify(s.rel.riku),changes:s.rel[id].relationshipChanges,memories:s.rel[id].storyMemories,privateMemory:s.rel[id].memory.at(-1),publicData:JSON.stringify([s.posts,s.romance?.news]),
   ownContext:characterContext(id,'kakao',option),otherContext:characterContext('riku','kakao','안녕'),groupContext:characterContext(id,'group','안녕')};
  save();
  reset();s.chats[id]=[{from:id,text:'간식은 어떻게 할까요?',t:'14:58',day:s.day}];send(id,'나중에 먹어요');await Promise.resolve();
  const tangent={steps:[...s.afterhoursFlow.steps],player:s.chats[id].some(m=>m.from==='me'&&m.text==='나중에 먹어요')};
  reset();tagged(id,0);s.chats[id].push({from:id,text:'다른 대화가 이어졌어요.',t:'14:59',day:s.day});const resume=ahChoices(ahPromptFor(id)).find(([index])=>index===0)[1];send(id,resume);
  const exactResume={steps:[...s.afterhoursFlow.steps],changes:s.rel[id].relationshipChanges?.length||0};
  const matrix=[];
  for(let episode=0;episode<ahStories.length;episode++)for(let index=0;index<ahStories[episode].choices.length;index++){
   reset(Array(episode).fill(0));s.afterhoursFlow.seen=3;
   const ids=ahContext(s.afterhoursFlow,episode).ids,target=ids[index===1?1:0];
   tagged(target,episode);const choice=ahChoices(ahPromptFor(target)).find(([choice])=>choice===index);
   if(!choice){matrix.push({episode,index,error:'choice unavailable'});continue}
   const before=s.rel[target].trust;send(target,choice[1]);
   matrix.push({episode,index,target,steps:[...s.afterhoursFlow.steps],before,after:s.rel[target].trust,
    memory:s.rel[target].storyMemories?.at(-1)?.note,events:s.rel[target].relationshipChanges||[]});
  }
  reset();s.afterhoursFlow.arrived=-1;s.afterhoursFlow.posted=-1;s.afterhoursFlow.nextAt=0;
  const path=[0,0,2,0,0,0],progress=[];
  for(let episode=0;episode<path.length;episode++){
   if(episode){const next=s.afterhoursFlow.nextAt;s.day=Math.floor(next/1440);s.min=next%1440}
   ahTick();const target=ahContext(s.afterhoursFlow,episode).ids[0],prompt=ahPromptFor(target);
   const option=prompt&&ahChoices(prompt).find(([index])=>index===path[episode]);
   if(!option){progress.push({episode,error:'story prompt missing'});break}
   send(target,option[1]);progress.push({episode,steps:[...s.afterhoursFlow.steps],target,notes:s.rel[target].storyMemories?.length||0});
  }
  const completed={closed:s.afterhoursFlow.closed,steps:[...s.afterhoursFlow.steps],progress,notes:s.rel.sakuya.storyMemories?.length||0};
  reset([0,0,0,0,0]);const finalId=ahPromptFor('sakuya')?'sakuya':ahContext(s.afterhoursFlow,5).ids[0];tagged(finalId,5);const finalPrompt=ahPromptFor(finalId),decline=ahChoices(finalPrompt).find(([index])=>index===3)[1];
  const prior={trust:s.rel[finalId].trust,interest:s.rel[finalId].interest,stage:s.rel[finalId].stage};send(finalId,decline);
  const rejected={steps:[...s.afterhoursFlow.steps],trust:s.rel[finalId].trust,interest:s.rel[finalId].interest,stage:s.rel[finalId].stage,memory:s.rel[finalId].storyMemories?.at(-1)?.note,feeling:currentFeeling(s.rel[finalId]),change:s.rel[finalId].relationshipChanges?.at(-1)};
  return {normal,before,once,tangent,exactResume,matrix,completed,prior,rejected,finalId};
 });
 assert.equal(result.normal.arc.state,'followup');assert.equal(result.normal.arc.choice,1);assert.equal(result.normal.reply,result.normal.expected);assert.deepEqual(result.normal.flow,[],'a different active story is not intercepted');
 assert.deepEqual(result.once.steps,[0]);assert.ok(result.once.trust>result.before.trust||result.once.interest>result.before.interest);assert.equal(result.once.other,result.before.other);
 assert.equal(result.once.changes.length,1);assert.equal(result.once.changes[0].source,'카카오톡');assert.match(result.once.memories.at(-1).note,/리허설 영상/);assert.ok(!result.once.publicData.includes(result.once.privateMemory));
 assert.ok(result.once.ownContext.memory.includes(result.once.privateMemory));assert.equal(result.once.ownContext.relationshipScores.신뢰,result.once.trust);
 assert.ok(!JSON.stringify(result.once.otherContext).includes(result.once.privateMemory));assert.ok(!JSON.stringify(result.once.groupContext).includes(result.once.privateMemory));
 assert.deepEqual(result.tangent.steps,[]);assert.equal(result.tangent.player,true);assert.deepEqual(result.exactResume.steps,[0]);assert.equal(result.exactResume.changes,1);
 assert.equal(result.matrix.length,20);
 for(const row of result.matrix){
  assert.equal(row.error,undefined,JSON.stringify(row));assert.equal(row.steps.length,row.episode+1,JSON.stringify(row));assert.equal(row.steps.at(-1),row.index,JSON.stringify(row));
  assert.ok(row.memory,JSON.stringify(row));
  if(row.episode!==5||row.index!==3)assert.ok(row.after>row.before&&row.events.length===1,JSON.stringify(row));
 }
 assert.equal(result.completed.closed,true);assert.deepEqual(result.completed.steps,[0,0,2,0,0,0]);assert.equal(result.completed.progress.length,6);
 assert.ok(result.completed.progress.every(row=>!row.error&&row.steps.length===row.episode+1));assert.ok(result.completed.notes>=6);
 assert.deepEqual(result.rejected.steps,[0,0,0,0,0,3]);assert.equal(result.rejected.trust,result.prior.trust);assert.equal(result.rejected.interest,result.prior.interest);assert.equal(result.rejected.stage,result.prior.stage);assert.match(result.rejected.memory,/연애(?:하지는|로 이어가진) 않겠다고/);assert.equal(result.rejected.feeling,'lingering');assert.equal(result.rejected.change.reason,'연애는 원하지 않는다고 말함');
 await page.reload();await page.waitForFunction(()=>typeof ahPromptFor==='function');
 const restored=await page.evaluate(id=>({steps:s.afterhoursFlow.steps,memory:s.rel[id].storyMemories?.at(-1)?.note,interest:s.rel[id].interest}),result.finalId);
 assert.deepEqual(restored.steps,result.rejected.steps);assert.equal(restored.memory,result.rejected.memory);assert.equal(restored.interest,result.rejected.interest);
 assert.deepEqual(errors,[]);await page.close();console.log(`${file}: overlapping stories stay in context, story choices affect only the intended member, and declining romance stays a decline.`);
}
async function actualTouchFlow(browser,file){
 const html=fs.readFileSync(path.join(root,file),'utf8'),url=`http://127.0.0.1:3273/${file}`;
 const asset=html.match(/<script src="\.\/(assets\/wish-photos-[^"]+\.js)"/)[1],photos=fs.readFileSync(path.join(root,asset)),assetUrl=new URL(asset,url).href;
 const page=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true});const errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.route('**/*',route=>route.request().url()===url?route.fulfill({body:html,contentType:'text/html; charset=utf-8'}):route.request().url()===assetUrl?route.fulfill({body:photos,contentType:'application/javascript; charset=utf-8'}):route.abort());
 await page.goto(url);await page.locator('#playerNameInput').fill('루아');await page.locator('#playerNameInput').press('Enter');await page.locator('[data-ios="unlock"]').tap();for(let i=0;i<4;i++)await page.locator('[data-ios="pin-digit"][data-digit="0"]').tap();
 const option=await page.evaluate(()=>{
  if(typeof monthCanRun==='function')monthCanRun=()=>false;
  s=initial();s.playerName='루아';s.met=true;s.mode='manual';s.day=4;s.min=900;s.events=[];s.notifs=[];s.settings.notifications=false;s.flags.richDay=s.day;
  s.afterhoursFlow={version:2,steps:[],lens:0,publicMoves:{},history:[],seen:0,arrived:-1,posted:-1,opened:true,closed:false,nextAt:0};
  s.rel.sakuya.trust=20;s.rel.sakuya.interest=10;s.rel.sakuya.stage=1;s.chats.sakuya=[];cloudToken='';cloudReady=false;
  ahTick();go('kakao','chat','sakuya');return ahChoices(ahPromptFor('sakuya')).find(([index])=>index===0)[1];
 });
 await page.locator('#chatInput').fill(option);await page.locator('#chatInput').press('Enter');
 await page.waitForFunction(()=>s.afterhoursFlow.steps.length===1&&s.rel.sakuya.relationshipChanges?.length===1);
 await page.evaluate(()=>go('settings','member-status','sakuya'));await page.getByText('최근 관계 변화',{exact:true}).waitFor();
 assert.match(await page.locator('.bond-history-entry').first().innerText(),/카카오톡/);
 assert.equal(await page.locator('[data-act="romance-person"]').count(),0);
 await page.evaluate(()=>go('life'));
 await page.getByRole('button',{name:'멤버 관계',exact:true}).tap();
 assert.equal(await page.locator('[data-act="romance-person"]').count(),6);
 await page.locator('[data-act="romance-person"][data-id="sakuya"]').tap();
 await page.getByText('대화 기록',{exact:true}).waitFor();
 const note=await page.evaluate(()=>plainConversationNote(s.rel.sakuya.storyMemories.at(-1).note));
 assert.ok(note&&await page.locator('.sheet').getByText(note,{exact:false}).count());
 await page.reload();await page.waitForFunction(()=>typeof ahPromptFor==='function');
 const saved=await page.evaluate(()=>({steps:s.afterhoursFlow.steps,changes:s.rel.sakuya.relationshipChanges,memories:s.rel.sakuya.storyMemories}));
 assert.deepEqual(saved.steps,[0]);assert.equal(saved.changes.length,1);assert.equal(saved.memories.at(-1).note,note);
 assert.deepEqual(errors,[]);await page.close();console.log(`${file}: touch choice, member status, accessible memory and reload passed.`);
}
async function activeMonthlyRoute(browser){
 const file='WISH2.html',html=fs.readFileSync(path.join(root,file),'utf8'),url='http://127.0.0.1:3274/'+file;
 const asset=html.match(/<script src="\.\/(assets\/wish-photos-[^"]+\.js)"/)[1];
 const photos=fs.readFileSync(path.join(root,asset)),assetUrl=new URL(asset,url).href;
 const page=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true});
 const errors=[];page.on('pageerror',err=>errors.push(err.message));
 await page.route('**/*',route=>route.request().url()===url?route.fulfill({body:html,contentType:'text/html; charset=utf-8'}):route.request().url()===assetUrl?route.fulfill({body:photos,contentType:'application/javascript; charset=utf-8'}):route.abort());
 await page.goto(url);
 await page.locator('#playerNameInput').fill('루아');await page.locator('#playerNameInput').press('Enter');
 await page.locator('[data-ios="unlock"]').tap();for(let i=0;i<4;i++)await page.locator('[data-ios="pin-digit"][data-digit="0"]').tap();
 const initialState=await page.evaluate(()=>{
  s=initial(); s.playerName='루아'; s.met=true;s.day=1;s.min=1170;s.mode='manual';s.events=[];s.notifs=[];s.settings.notifications=false;
  const f=monthState();s.day=15;
  s.afterhoursFlow={version:2,steps:[],arrived:0,opened:true,closed:false};
  s.rel.sakuya.stage=2;s.rel.sakuya.trust=35;s.rel.sakuya.interest=25;
  s.romance={dates:[{member:'sakuya',day:14,min:1000}],incidents:[],news:[],lastTick:0};
  monthTick();save();go('kakao','chat','sakuya');
  return {active:monthCanRun(),legacyHidden:ahPromptFor('sakuya')===null,prompt:f.prompts.sakuya?.type,stage:s.rel.sakuya.stage,riku:JSON.stringify(s.rel.riku)};
 });
 assert.deepEqual([initialState.active,initialState.legacyHidden,initialState.prompt,initialState.stage],[true,true,'relationship',2]);
 await page.locator('#chatInput').fill('아직은 그냥 동료로 지내고 싶어요.');await page.locator('#chatInput').press('Enter');
 await page.waitForFunction(()=>monthState().pace.sakuya==='colleagues');
 const verify=()=>page.evaluate(()=>({stage:s.rel.sakuya.stage,pace:monthState().pace.sakuya,legacy:s.afterhoursFlow.steps,riku:JSON.stringify(s.rel.riku)}));
 const declined=await verify();
 assert.deepEqual(declined,{stage:2,pace:'colleagues',legacy:[],riku:initialState.riku});
 await page.reload();await page.waitForFunction(()=>typeof monthState==='function');
 assert.deepEqual(await verify(),declined);
 assert.deepEqual(errors,[]);await page.close();
 console.log('WISH2.html: active monthly story, private refusal, member isolation and reload passed.');
}
(async()=>{const options={...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:fs.existsSync('/usr/bin/chromium')?{executablePath:'/usr/bin/chromium'}:{}),args:['--no-sandbox']};const browser=await chromium.launch(options);try{for(const file of target?[target]:games){await check(browser,file);await actualTouchFlow(browser,file);if(file==='WISH2.html')await activeMonthlyRoute(browser)}}finally{await browser.close()}})().catch(error=>{console.error(error);process.exitCode=1});
