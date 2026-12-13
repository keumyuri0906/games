const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const html=fs.readFileSync(path.join(__dirname,'..','WISH.html'),'utf8');
const url='http://127.0.0.1:3261/WISH.html';
const photosPath=html.match(/<script src="\.\/(assets\/wish-photos-[^"]+\.js)"/)[1];
const photos=fs.readFileSync(require('node:path').join(__dirname,'..',photosPath));
const photoUrl=new URL(photosPath,url).href;
const mockAssets=route=>route.request().url()===url?route.fulfill({body:html,contentType:'text/html; charset=utf-8'}):
 route.request().url()===photoUrl?route.fulfill({body:photos,contentType:'application/javascript; charset=utf-8'}):route.abort();
const screenshotOutputs=[
 '리쿠 볼 콕 한 거 원본 찾으려고 다들 탐라 뒤지는데 정작 출처 물어보면 다들 탐라 어딘가라고만 해. 귀신도 아니고 다들 어디서 본 건지 말은 안 하고 그냥 앓기만 하네.',
 '랜덤 네 개 샀는데 네 개 다 같은 거 나올 확률 계산해 볼 사람. 중복 방지 시스템 같은 건 없는 거지? 내 지갑만 랜덤하게 털렸네.',
 '자막에 [웅성웅성] 하나 달랑 써두면 팬들은 다 독심술사여야 해? 재희가 뭐라고 했는지 궁금해서 몇 번을 돌려봤는데 결국 아무것도 못 들음. 이럴 거면 왜 찍었는지 모르겠네.'
];
const conciseOutputs=[
 '리쿠 볼 콕 원본 링크 아는 사람? 탐라만 나오네',
 '랜덤 네 개 깠는데 또 같은 거네 하',
 '재희 말 자막 [웅성웅성]이 끝이냐고'
];
async function scenario(browser,width,mode){
 const page=await browser.newPage({viewport:{width,height:852},isMobile:true,hasTouch:true});
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.route('**/*',mockAssets);
 await page.goto(url);await page.locator('#playerNameInput').fill('루아');await page.locator('#playerNameInput').press('Enter');
 await page.locator('[data-ios="unlock"]').tap();for(let i=0;i<4;i++)await page.locator('[data-ios="pin-digit"][data-digit="0"]').tap();
 const result=await page.evaluate(async({mode,screenshotOutputs,conciseOutputs})=>{
  s=initial();s.playerName='루아';s.met=true;s.mode='manual';s.flags.richDay=s.day;s.flags.xFirstDayPosts=true;s.flags.xFanDay=s.day;s.flags.xFanVoiceV2=true;
  s.events=[];s.settings.notifications=false;s.notifs=[];cloudToken='test';cloudReady=true;cloudFlush=async()=>{};
  const base={t:'08:30',day:1,likes:12,reposts:2,comments:[],mine:false};
  const authors=xFanAccounts.map(([by,handle])=>({by,handle}));
  const old=authors.map((author,i)=>({...base,id:`old-${i}`,...author,text:screenshotOutputs[i],liked:true,comments:[{by:'루아',mine:true,text:`내 답글 ${i}`}]}));
  s.posts=old;const previous=JSON.stringify(s.posts);
  let request;gemRequest=async(path,key,body)=>{
   request={input:JSON.parse(body.contents[0].parts[0].text),instruction:body.systemInstruction.parts[0].text};
   const answers=mode==='verbose'?screenshotOutputs:mode==='mixed'?[screenshotOutputs[0],conciseOutputs[1],'재희다. 또 자막. 안 들려.']:conciseOutputs;
   return {candidates:[{content:{parts:[{text:JSON.stringify(request.input.drafts.map((d,i)=>({id:d.id,text:answers[i]})))}]}}]};
  };
  const drafts=authors.map((author,i)=>({...base,id:`x-fan-1-${i}`,...author,text:xFanTopics[0][i]}));
  await generateFanPosts(drafts,1);
  const posts=drafts.map(draft=>s.posts.find(post=>post.id===draft.id));
  const oldAfter=s.posts.filter(post=>String(post.id).startsWith('old-'));
  const limits=drafts.map((draft,i)=>({limit:xFanDraftLimit(draft.text),badAccepted:xFanOutputFitsDraft(screenshotOutputs[i],draft.text),goodAccepted:xFanOutputFitsDraft(conciseOutputs[i],draft.text)}));
  save();go('x');
  return {posts,drafts,request,previous,oldAfter,limits};
 },{mode,screenshotOutputs,conciseOutputs});
 assert.ok(result.posts.every(Boolean));
 assert.deepEqual(result.oldAfter,JSON.parse(result.previous));
 assert.ok(result.limits.every(item=>!item.badAccepted&&item.goodAccepted));
 assert.equal(result.request.input.drafts.length,3);
 assert.deepEqual(result.request.input.drafts.map(d=>d.author.by),['미우','모모','쪼']);
 assert.ok(result.request.input.drafts.every((draft,i)=>draft.author.examples.length>=2&&draft.author.recent.length===0&&draft.maxCharacters===result.limits[i].limit));
 assert.ok(result.request.instruction.includes('이미 게시할 수 있는 초안')&&result.request.instruction.includes('길게 풀어 쓰지 않는다'));
 const expected=mode==='verbose'?result.drafts.map(d=>d.text):mode==='mixed'?[result.drafts[0].text,conciseOutputs[1],result.drafts[2].text]:conciseOutputs;
 assert.deepEqual(result.posts.map(p=>p.text),expected);
 for(const post of result.posts)assert.equal(await page.getByText(post.text,{exact:true}).count(),1);
 await page.reload();await page.waitForFunction(()=>typeof xFanOutputFitsDraft==='function');
 const restored=await page.evaluate(()=>({old:s.posts.filter(p=>String(p.id).startsWith('old-')),fresh:s.posts.filter(p=>String(p.id).startsWith('x-fan-1-'))}));
 assert.deepEqual(restored.old,result.oldAfter);assert.deepEqual(restored.fresh.map(p=>p.text),expected);
 assert.deepEqual(errors,[]);await page.close();console.log(`${width}px ${mode}: author references, generated text and saved posts checked.`);
}
async function timeline(browser){
 const page=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true});
 await page.route('**/*',mockAssets);
 await page.goto(url);await page.locator('#playerNameInput').fill('루아');await page.locator('#playerNameInput').press('Enter');
 await page.locator('[data-ios="unlock"]').tap();for(let i=0;i<4;i++)await page.locator('[data-ios="pin-digit"][data-digit="0"]').tap();
 const stamps=await page.evaluate(()=>{
  const setup=(day,minute)=>{s=initial();s.playerName='루아';s.met=true;s.mode='manual';s.day=day;s.min=minute;s.events=[];s.posts=[];s.flags.xFirstDayPosts=true;delete s.flags.xFanDay;cloudToken='';cloudReady=false;};
  const posts=()=>s.posts.filter(p=>String(p.id).startsWith('x-fan-')).map(p=>({day:p.day,t:p.t,issue:p.xIssueId}));
  setup(1,510);seedXFanPosts();const morning=posts();
  setup(2,5);seedXFanPosts();const midnight=posts();
  setup(2,5);romanceNotice('yushi','촬영장');seedXFanPosts();const issue=posts().filter(p=>p.issue);
  setup(1,510);const official=officialHistoryPost('x','wish-official-x');s.posts=[official];
  const yesterday=xPostTimeLabel(official),today=xPostTimeLabel({day:1,t:'08:25'});
  go('x');
  return {morning,midnight,issue,yesterday,today};
 });
 assert.deepEqual(stamps.morning.map(p=>[p.day,p.t]),[[1,'08:28'],[1,'08:21'],[1,'08:12']]);
 assert.deepEqual(stamps.midnight.map(p=>[p.day,p.t]),[[2,'00:03'],[1,'23:56'],[1,'23:47']]);
 assert.ok(stamps.issue.length>=1);assert.ok(stamps.issue.every(p=>p.day===2&&p.t==='00:05'));
 assert.equal(stamps.yesterday,'어제');assert.equal(stamps.today,'08:25');
 const officialMeta=page.locator('.x-entry').filter({hasText:'시온 | 머리 위로 크게 그린 반쪽 하트'}).locator('.x-entry-meta');
 await officialMeta.waitFor();assert.match(await officialMeta.innerText(),/어제/);
 await page.close();console.log('Daily fan posts have varied times, including midnight and newly opened issues; earlier posts show their day.');
}
(async()=>{
 const options={...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:fs.existsSync('/usr/bin/chromium')?{executablePath:'/usr/bin/chromium'}:{}),args:['--no-sandbox']};
 const browser=await chromium.launch(options);try{for(const width of [320,393])for(const mode of ['verbose','concise','mixed'])await scenario(browser,width,mode);await timeline(browser)}finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
