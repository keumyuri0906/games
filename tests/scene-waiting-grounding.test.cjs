const { chromium }=require('playwright');
const path=require('node:path'), assert=require('node:assert/strict');
const root=process.env.WISH_TEST_ROOT||path.join(__dirname,'..');
const late='네, 연습실 오느라 좀 걸렸어요. 다들 벌써 와 있었네요.';
const question='멤버들만 기다리죠 우리스텝은';
const bad='아, 아니에요. 같이 가려고 기다리고 있었어요.';
const scenarios=[
 ['screenshot','sakuya','scene',late,question,bad,true],
 ['opposite-subject','yushi','scene','이제 왔어요. 오는 데 시간이 좀 걸렸어요.','스태프는 멤버들 기다리는 게 일이죠.','제가 먼저 와서 기다렸어요.',true],
 ['invented-shared-trip','ryo','scene','연습실에 방금 도착했어요.','우리 스태프는 멤버들 기다려야죠.','우리 같이 가기로 했잖아요.',true],
 ['apology','sakuya','scene',late,question,'기다리게 해서 미안해요. 바로 준비할게요.',false],
 ['suggestion','sakuya','scene',late,question,'기다리게 해서 미안해요. 그럼 이제 같이 갈까요?',false],
 ['real-wait','sakuya','scene','제가 먼저 도착해서 여기서 기다리고 있었어요.','오래 기다렸어요?','조금 기다렸어요.',false],
 ['unrelated-chat','sakuya','kakao',late,'지금 얘기해도 돼요?','지금 괜찮아요. 무슨 얘기예요?',false],
 ['not-arrived-yet','sakuya','scene','오늘은 아직 연습실에 안 왔어요.','우리 스태프는 멤버들 기다려야죠.','여기서 기다렸어요.',false],
 ['previous-day','sakuya','scene',late,question,bad,false,8],
 ['explicit-switch','sakuya','scene',late,'스태프는 멤버들 기다리죠. 방금은 네가 기다렸어?','아까 잠깐 기다렸어요.',false]
];
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||chromium.executablePath(),args:['--no-sandbox']});
 try{
  for(const file of (process.env.WISH_TEST_FILE?[process.env.WISH_TEST_FILE]:['WISH.html','WISH2.html']))
  for(const width of (process.env.WISH_WIDTHS||'393,1280').split(',').map(Number)){
   const page=await browser.newPage({viewport:{width,height:852},isMobile:width<500,hasTouch:width<500});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',r=>{const u=new URL(r.request().url());return u.origin==='http://audit.test'&&(u.pathname==='/'+file||/^\/(?:assets|vendor)\/[\w./-]+\.js$/.test(u.pathname))?r.fulfill({path:path.join(root,u.pathname)}):r.abort()});
   await page.goto('http://audit.test/'+file);await page.waitForFunction(()=>typeof characterGem==='function');
   for(const [label,id,room,prior,query,reply,blocked,day=9] of scenarios){
    const res=await page.evaluate(async ([id,room,prior,query,reply,day])=>{
     s=initial();Object.assign(s,{playerName:'유리',met:true,mode:'manual',day:9,min:650,events:[],notifs:[],loc:'연습실'});s.settings.notifications=false;cloudToken='test';cloudReady=true;cloudFlush=async()=>{};
     chatMessages(id,room,true).push({from:id,text:prior,t:'10:49',day},{from:'me',text:query,t:'10:50',day:9});
     let attempted=0;
     gemRequest=async()=>{attempted++;return {candidates:[{content:{parts:[{text:JSON.stringify({reply})}]}}]}};
     const value=await characterGem(id,query,room,[],()=>{});
     return {reply:typeof value==='string'?value:value.text,attempted};
    },[id,room,prior,query,reply,day]);
    if(blocked){assert.match(res.reply,/기다리게/u,label);assert.doesNotMatch(res.reply,/같이 가려고|먼저 와서 기다렸|같이 가기로/u,label);assert.equal(res.attempted,2,label);}
    else assert.equal(res.reply,reply,label);
   }
   await page.evaluate(([late,bad])=>{
    s=initial();Object.assign(s,{playerName:'유리',met:true,mode:'manual',day:9,min:650,events:[],notifs:[],loc:'연습실'});s.settings.notifications=false;cloudToken='test';cloudReady=true;cloudFlush=async()=>{};
    // Test the real submit/render path with the fixture pair already in the same room.
    canTalkHere=()=>true;
    chatMessages('sakuya','scene',true).push({from:'me',text:'드디어왔네요',t:'10:49',day:9},{from:'sakuya',text:late,t:'10:50',day:9});
    gemRequest=async()=>({candidates:[{content:{parts:[{text:JSON.stringify({reply:bad})}]}}]});
    go('life','talk','sakuya');
   },[late,bad]);
   await page.locator('#sceneInput').fill(question);await page.locator('#sceneInput').press('Enter');
   await page.waitForFunction(()=>chatMessages('sakuya','scene').length>=4&&!busy.has('sakuya'),null,{timeout:12000});
   await page.locator('#screen').getByText(/기다리게 해서 미안/u).waitFor({timeout:12000});
   const screen=await page.locator('#screen').innerText();assert.match(screen,/기다리게/u);assert.doesNotMatch(screen,/같이 가려고 기다리고/u);
   assert.deepEqual(errors,[]);console.log(file+' '+width+'px: '+scenarios.length+' dialogue cases + scene submit passed');await page.close();
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
