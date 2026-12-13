const {chromium,webkit}=require('playwright'),path=require('path'),assert=require('node:assert/strict');
const engine=process.argv[2]||'cr',root=path.resolve(__dirname,'..'),origin='http://127.0.0.1:3194';
async function run(browser,file){
 const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const errors=[];
 p.setDefaultTimeout(12000);
 p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/*',r=>{
   const u=new URL(r.request().url());
   return u.origin===origin&&(u.pathname==='/'+file||/^\/assets\/[\w.-]+\.js$/.test(u.pathname))?r.fulfill({path:path.join(root,u.pathname)}):r.abort();
 });
 try{
  await p.goto(origin+'/'+file);
  await p.locator('#playerNameInput').fill('테스트');await p.locator('#playerNameInput').press('Enter');
  const unlock=async()=>{await p.locator('[data-ios="unlock"]').tap();for(let i=0;i<4;i++)await p.locator('[data-ios="pin-digit"][data-digit="0"]').tap()};
  await unlock();
  const old='이거 어디 뒀지 했는데 가방 안에 있었어요';
  const result=await p.evaluate(old=>{
   s=initial();s.calendarEpoch=Date.UTC(2026,0,1);s.playerName='루아';s.met=true;s.settings.notifications=false;s.min=1268;s.mode='manual';
   s.flags.xFirstDayPosts=true;s.flags.xFanDay=1;s.flags.xFanVoiceV2=true;
   s.socialFollows={x:{sakuya:true}};s.posts=[];cloudToken='';cloudReady=false;
   seedSocialPostHistory('x');
   const seed=s.posts.find(x=>x.id==='member-photo-x-sakuya');
   seed.text='후드 쓰고 찍은 사진 다 이 표정임';
   const post={privateMember:'sakuya',id:'member-activity-1-5',activityId:'member-activity-1-5',t:'18:45',day:1,
    text:old,by:'39',handle:'s_39note',bookmarked:true,comments:[]};
   s.posts.unshift(post,{...post,id:'mine',mine:true,privateMember:undefined},
    {...post,id:'member-activity-7-5',activityId:'member-activity-7-5',privateMember:'sakuya',comments:[{text:'뭐 찾았어?',mine:true}]});
   go('x','member','sakuya');
   return {post,label:xPostTimeLabel(seed),protected:['mine','member-activity-7-5'].map(id=>s.posts.find(x=>x.id===id).text),seed:seed.text};
  },old);
  assert.match(result.post.text,/게임기.*가방/);assert.equal(result.post.xVoiceOriginal,old);
  assert.ok(result.post.bookmarked);assert.deepEqual(result.protected,[old,old]);
  assert.equal(result.label,'12월 31일');assert.match(result.seed,/후드.*표정이지/);
  assert.ok(await p.getByText(result.post.text,{exact:true}).isVisible());
  await p.evaluate(()=>{s.posts=s.posts.filter(x=>x.id!=='member-activity-7-5');save();render()});
  if(process.env.WISH_SNAP)await p.waitForTimeout(4500);
  if(process.env.WISH_SNAP)await p.screenshot({path:path.join(process.env.WISH_SNAP,engine+'-'+file+'-private.png')});
  await p.reload();
  await p.waitForFunction(()=>typeof privateXLines==='function');
  assert.equal(await p.evaluate(()=>s.posts.find(x=>x.id==='member-activity-1-5').text),result.post.text);
  await p.setViewportSize({width:320,height:568});
  const stats=await p.evaluate(()=>{
   s=initial();s.playerName='루아';s.met=true;s.posts=[];s.events=[];s.min=1439;s.settings.notifications=false;cloudToken='';
   const bad=[],counts={},days=126;
   for(let day=1;day<=days;day++){
    s.day=day;
    publishMemberActivity(day*1440,new Set([5]));
    const x=s.posts[0],member=x.privateMember;
    if(x.day!==day||x.activityId!=='member-activity-'+day+'-5')bad.push(['missing',day]);
    if(day===1&&!x.text.includes('게임기'))bad.push(x.text);
    const count=counts[member]??={photos:0,text:0};
    if(x.photo){
     count.photos++;
     if(!socialPostPhoto(x)||x.text!==x.activityPhotoCaption)bad.push([day,x.photo,x.text]);
    }else{
     count.text++;
     if(!privateXLines(member).includes(x.text)||!privateXRewriteFits(x,x.text))bad.push([day,x.text]);
    }
   }
   const keys=M.map(m=>new Set(privateXLines(m.id)).size);
   return {bad,counts,keys,unique:new Set(s.posts.filter(x=>!x.photo).map(x=>x.text)).size};
  });
  assert.deepEqual(stats.bad,[]);assert.deepEqual(stats.keys,Array(6).fill(14));
  assert.equal(stats.unique,84);assert.equal(Object.keys(stats.counts).length,6);
  for(const n of Object.values(stats.counts))assert.deepEqual(n,{photos:7,text:14});
  const generated=await p.evaluate(async old=>{
   const outputs=[];
   go('life');cloudToken='fixture';cloudReady=true;cloudFlush=async()=>{};
   for(const answer of [old,'게임기 이거 사진 어때요?','시즈니 게임기 찾았어','게임기 찾았어요','게임기 가방 안에 있었네ㅋㅋ',null]){
    s=initial();s.playerName='루아';s.met=true;s.min=1268;s.events=[];s.posts=[];s.settings.notifications=false;
    let input;
    gemRequest=async(_,key,body)=>{
     [input]=JSON.parse(body.contents[0].parts[0].text);
     if(!answer)throw Error('offline');
     return {candidates:[{content:{parts:[{text:JSON.stringify([{id:input.id,text:answer}])}]}}]};
    };
    publishMemberActivity(1440,new Set([5]));
    await new Promise(resolve=>setTimeout(resolve,30));
    outputs.push({answer,draft:input?.draft,photo:input?.hasPhoto,text:s.posts.find(x=>x.activityId==='member-activity-1-5')?.text,count:s.posts.filter(x=>x.activityId==='member-activity-1-5').length});
   }
   return outputs;
  },old);
  for(const entry of generated){
   assert.equal(entry.photo,false);assert.equal(entry.count,1);assert.equal(entry.draft,result.post.text);
   assert.equal(entry.text,entry.answer==='게임기 가방 안에 있었네ㅋㅋ'?entry.answer:entry.draft);
  }
  assert.deepEqual(errors,[]);
  console.log('PASS',engine,file,'saved screenshot, 126 scheduled posts, six mocked AI cases, reload');
 }finally{await p.close()}
}
(async()=>{
 const b=engine==='wk'?await webkit.launch():await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
 try{for(const f of ['WISH.html','WISH2.html'])await run(b,f)}
 finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
