const assert=require('node:assert/strict');
const fs=require('node:fs');
const {chromium}=require('playwright');
const html=fs.readFileSync(require('node:path').join(__dirname,'..','WISH.html'),'utf8');
const url='http://127.0.0.1:3257/WISH.html';
const photosPath=html.match(/<script src="\.\/(assets\/wish-photos-[^"]+\.js)"/)[1];
const photos=fs.readFileSync(require('node:path').join(__dirname,'..',photosPath));
const photoUrl=new URL(photosPath,url).href;
const mockAssets=route=>route.request().url()===url?route.fulfill({body:html,contentType:'text/html; charset=utf-8'}):
 route.request().url()===photoUrl?route.fulfill({body:photos,contentType:'application/javascript; charset=utf-8'}):route.abort();
async function scenario(browser,width,mode){
 const page=await browser.newPage({viewport:{width,height:852},isMobile:true,hasTouch:true});
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.route('**/*',mockAssets);
 await page.goto(url);await page.locator('#playerNameInput').fill('루아');await page.locator('#playerNameInput').press('Enter');
 await page.locator('[data-ios="unlock"]').tap();for(let i=0;i<4;i++)await page.locator('[data-ios="pin-digit"][data-digit="0"]').tap();
 await page.evaluate(privateAccount=>{
  s=initial();s.playerName='루아';s.met=true;s.mode='manual';s.flags.richDay=s.day;s.flags.xFirstDayPosts=true;s.flags.xFanDay=s.day;s.flags.xFanVoiceV2=true;
  s.settings.notifications=false;s.events=[];s.notifs=[];s.posts=[];s.profile.x={...s.profile.x,private:privateAccount};
  cloudToken='test';cloudReady=true;cloudFlush=async()=>{};window.replyCalls=[];
  gemRequest=async(path,key,body)=>{
   const input=JSON.parse(body.contents[0].parts[0].text),batch=replyCalls.length;
   replyCalls.push({input,system:body.systemInstruction.parts[0].text});
   assertTestInput(input);
   const roster=input.fanAccounts;
   return {candidates:[{content:{parts:[{text:JSON.stringify({
    replies:Array.from({length:10},(_,i)=>({by:roster[i%roster.length].by,text:`상황을 보고 각자 생각할 수 있지 ${batch+1}번째 ${i+1}`,replyTo:null})),
    quotes:batch===0?[{by:roster[0].by,text:'지금 퍼진 얘기는 원글부터 확인해야지'}]:[]
   })}]}}]};
  };
  function assertTestInput(input){if(!input.fanAccounts)throw Error('unexpected non-reply AI request')}
  save();go('x');
 },mode==='private');
 const content=mode==='incident'?'유우시랑 둘이 카페에서 손잡은 거 봤어':'오늘 날씨 좋아서 산책 나왔어';
 await page.locator('[data-act="xcompose"]').tap();await page.locator('#postText').fill(content);await page.locator('[data-act="post"]').tap();
 await page.waitForFunction(text=>s.posts.some(p=>p.mine&&p.text===text),content);
 if(mode!=='private')await page.waitForFunction(text=>{let p=s.posts.find(p=>p.mine&&p.text===text);return p&&p.comments.length===20&&!p.replyPending},content,{timeout:15000});
 const result=await page.evaluate(text=>{
  const post=s.posts.find(p=>p.mine&&p.text===text),incidents=s.posts.filter(p=>p.incident);
  return {post,incidents,issue:post.xIssueId&&xPublicFanIssue(post.xIssueId),posts:s.posts,calls:replyCalls,draft:xDraft.text,private:s.profile.x.private};
 },content);
 assert.equal(result.post.text,content);assert.equal(result.draft,'');
 assert.equal(new Set(result.posts.map(p=>String(p.id))).size,result.posts.length);
 if(mode==='private'){
  assert.equal(result.calls.length,0);assert.equal(result.post.comments.length,0);assert.equal(result.incidents.length,0);
 }else{
  assert.equal(result.calls.length,2);assert.ok(result.calls.every(c=>c.input.post.text===content&&c.input.post.role==='player'));
  assert.ok(result.calls.every(c=>new Set(c.input.fanAccounts.map(a=>a.voice)).size>=9));
  assert.ok(result.post.comments.every(c=>c.by!=='루아'&&c.handle));
  assert.ok(result.posts.some(p=>p.quote?.postId===result.post.id&&p.by!=='루아'));
  if(mode==='incident'){
   assert.equal(result.incidents.length,2);assert.ok(result.posts.indexOf(result.incidents[0])<result.posts.indexOf(result.post));
   assert.ok(result.post.xIssueId);assert.equal(result.issue.member,'유우시');
   assert.ok(result.calls.every(c=>c.input.publicIssue?.id===result.post.xIssueId));
  } else assert.equal(result.incidents.length,0);
 }
 await page.locator('[data-act="xcompose"]').tap();assert.equal(await page.locator('#postText').inputValue(),'');
 await page.reload();await page.waitForFunction(()=>typeof xFanPersona==='function');
 const persisted=await page.evaluate(id=>s.posts.find(p=>String(p.id)===String(id)),result.post.id);
 assert.equal(persisted.text,content);assert.equal(persisted.comments.length,result.post.comments.length);assert.equal(persisted.xIssueId,result.post.xIssueId);
 assert.deepEqual(errors,[]);await page.close();
 console.log(`${width}px ${mode}: UI post, separate incident, AI replies, cleared composer and reload passed.`);
}
(async()=>{const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:fs.existsSync('/usr/bin/chromium')?{executablePath:'/usr/bin/chromium'}:{}),args:['--no-sandbox']});try{for(const width of [320,393])for(const mode of ['incident','ordinary','private'])await scenario(browser,width,mode)}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
