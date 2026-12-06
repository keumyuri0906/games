const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
// Both WISH files must describe the six members with the guide the user wrote herself
// (memory/topics/nct-wish/docs/member-voices.md) and invent nothing beyond it.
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
 await page.goto(url);await page.locator('#playerNameInput').fill('유리');await page.locator('#playerNameInput').press('Enter');
 await page.locator('[data-ios="unlock"]').tap();for(let i=0;i<4;i++)await page.locator('[data-ios="pin-digit"][data-digit="0"]').tap();
 return {page,errors};
}
const guideFacts=[
 ['sion',/시온이 형/u],
 ['sion',/“사쿠”/u],
 ['sion',/료를 특히 아끼/u],
 ['riku',/후쿠이 사투리/u],
 ['yushi',/말수가 가장 적/u],
 ['jaehee',/임자/u],
 ['ryo',/중고등학생 같은 말투/u],
 ['ryo',/“어”보다 “응”/u],
 ['sakuya',/“우먀!”/u],
 ['sakuya',/양식·빵·디저트/u],
 ['sakuya',/대답할 땐 “어”/u]
];
async function guideReachesPrompts(browser,file){
 const {page,errors}=await setup(browser,file);
 const result=await page.evaluate(()=>({
  rules:M.map(member=>({id:member.id,rule:member.rule})),
  prompts:Object.fromEntries(M.map(member=>[member.id,voiceGuide(member.id,3,'kakao')+' '+characterRules(member.id,'kakao',false)])),
  ruleset:typeof memberSpeechCommon==='string'?memberSpeechCommon:''
 }));
 const rules=Object.fromEntries(result.rules.map(row=>[row.id,row.rule]));
 for(const {id} of result.rules){
  const prompt=result.prompts[id];
  assert.ok(prompt.includes(rules[id]),`${file}/${id}: the prompt carries the member rule`);
  assert.match(prompt,/1~2문장/u,`${file}/${id}: the mobile chat length rule reaches the prompt`);
  assert.match(prompt,/말투 설명/u,`${file}/${id}: the prompt points at the written guide`);
 }
 for(const [id,pattern] of guideFacts){
  assert.match(result.prompts[id],pattern,`${file}/${id}: the prompt carries the guide fact ${pattern}`);
 }
 assert.match(result.ruleset,/설명에 없는 사투리, 말끝, 감탄사, 별명을 새로 만들지 않는다/u,`${file}: the guide is declared complete`);
 // Inventions the guide does not contain must be gone from every rule and prompt.
 const invented=result.rules.filter(row=>/대구 말투|‘-소’|‘-구’|목포 출신/u.test(row.rule));
 assert.deepEqual(invented.map(row=>row.id),[],`${file}: no made-up accent or speech ending in the member rules`);
 assert.ok(!/한 번만 쓸 수 있다/u.test(result.prompts.sion),`${file}: no -소/-구 permission is offered to the model`);
 assert.deepEqual(errors,[]);
 await page.close();
 console.log(`${file}: all six members answer with the written voice guide, with no invented accent or ending.`);
}
async function noChatChipsAndTypedStory(browser,file){
 const {page,errors}=await setup(browser,file);
 const result=await page.evaluate(()=>{
  s=initial();s.playerName='유리';s.met=true;s.mode='manual';s.day=4;s.min=600;s.events=[];s.notifs=[];s.settings.notifications=false;
  s.afterhoursFlow={version:2,steps:[],closed:true,arrived:99,posted:0,seen:0,opened:true,nextAt:0,lens:0,publicMoves:{},history:[]};
  s.rel.riku.storyArc=null;
  s.chats.riku=[{from:'riku',text:'오늘 하늘 좋네요.',t:'10:01',day:4}];
  app='kakao';view='chat';selected='riku';render();
  const plain=document.querySelectorAll('[data-act="suggest"]').length;
  const list=memberStories.riku[0];
  s.chats.riku=[{from:'riku',text:list.open,t:'10:00',day:4}];
  s.rel.riku.storyArc={id:list.id,state:'waiting',day:s.day,prompt:list.open};
  render();
  const story=document.querySelectorAll('[data-act="suggest"]').length;
  return {plain,story};
 });
 assert.equal(result.plain,0,`${file}: an ordinary chat line shows no suggested replies`);
 assert.equal(result.story,0,`${file}: a waiting story is answered by typing, not by buttons`);
 assert.deepEqual(errors,[]);
 await page.close();
 console.log(`${file}: chat carries no suggested replies, including a waiting story branch.`);
}
(async()=>{
 const options={...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:fs.existsSync('/usr/bin/chromium')?{executablePath:'/usr/bin/chromium'}:{}),args:['--no-sandbox']};
 const browser=await chromium.launch(options);
 try{for(const file of files){await guideReachesPrompts(browser,file);await noChatChipsAndTypedStory(browser,file)}}
 finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
