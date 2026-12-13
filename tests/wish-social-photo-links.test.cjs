const {chromium,webkit}=require('playwright'),path=require('path'),assert=require('node:assert/strict');
const engine=process.argv[2]||'cr',root=path.resolve(__dirname,'..'),origin='http://127.0.0.1:3194';
async function run(browser,file){
 const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const errors=[];
 p.setDefaultTimeout(45000);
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
  const result=await p.evaluate(async()=>{
   s=initial();s.playerName='루아';s.met=true;s.mode='manual';s.min=1439;s.events=[];s.ig=[];s.posts=[];
   s.settings.notifications=false;s.flags.xFirstDayPosts=true;s.flags.xFanVoiceV2=true;
   s.socialFollows={x:{official:true},instagram:{official:true,...Object.fromEntries(M.map(m=>[m.id,true]))}};
   cloudToken='';cloudReady=false;
   seedSocialPostHistory('instagram');seedSocialPostHistory('x');
   const group=s.ig.find(post=>post.official);
   const bad=[];
   for(const [id,row] of wishBuiltInPackRows()){
    const [,member,kind,hash]=id.match(/^wish-member-photo-(\w+)-(\w+)-([a-f0-9]+)$/);
    const key=hash.slice(0,10),official=kind!=='selfie',m=M.find(m=>m.id===member);
    if(!m||!(official?officialPhotoDetails:instagramMemberCaptions)[key]||
     memberInPhoto({photo:id,official})?.id!==member||!albumCaption(id,official,member)||
     (official&&!albumCaption(id,true).startsWith(m.n+' |')))bad.push(id);
    const image=new Image();image.src=row.src;await image.decode();
   }
   s.day=96;publishMemberActivity(1440,new Set([1,4,6]));
   const rows=[...s.posts,...s.ig].filter(post=>post.activityId);
   for(const post of rows){
    const m=memberInPhoto(post),slot=Number(post.activityId.split('-').at(-1));
    if(!m||m.id!==M[(post.day-1+memberActivityWindows[slot][3])%M.length].id||
       !socialPostPhoto(post)||!post.text||post.text!==scheduledPhotoCaption(slot===1?'x':'instagram',post)||
       (post.official?(!post.text.startsWith(m.n+' |')||namesAnotherPhotoMember(post.text,m.n)):post.privateMember!==m.id))bad.push(post.activityId);
   }
   return {bad:bad.slice(0,8),pack:wishBuiltInPackRows().size,rows:rows.length,
    group:!memberInPhoto(group)&&group.text.includes('NCT WISH')&&!group.text.includes('리쿠'),
    accounts:M.map(m=>rows.filter(post=>post.privateMember===m.id).length),
    mismatch:[albumCaption('sion-10',false,'ryo'),albumCaption('sion-999',true),socialPostPhoto({privateMember:'ryo',photo:'sion-10'})]};
  });
  assert.deepEqual(result.bad,[]);assert.equal(result.pack,78);assert.equal(result.rows,288);
  assert.deepEqual(result.accounts,Array(6).fill(16));assert.ok(result.group);assert.deepEqual(result.mismatch,['','','']);
  const repaired=await p.evaluate(()=>{
   s.day=5;s.min=1320;s.flags.xFanDay=s.day;
   const stale=(slot,photo)=>{
    const id='member-activity-5-'+slot,text='카메라 뒤에서 만난 료 ➳✩';
    return {id,activityId:id,day:5,t:'18:38',official:true,photo,bookmarked:true,by:'NCT WISH',handle:'nctwish_official',text,activityPhotoCaption:text,
     comments:[{mine:true,by:'루아',text:'시온인데?',fanReactionAdded:true},{mine:false,by:'wish_log',text:'료 옆모습 진짜 미쳤다'}]};
   };
   const pack=memberPackRows('sion',['portrait','stage'])[0].id;
   const x=stale(1,pack),ig=stale(4,'sion-10');
   const filler={...stale(1,''),id:'member-activity-4-1',activityId:'member-activity-4-1',day:4,comments:[],text:'카메라 뒤에서 만난 NCT WISH 📸'};
   const legacy={id:'member-activity-4-6',activityId:'member-activity-4-6',day:4,privateMember:'sakuya',text:'이 사진 어때요?',comments:[]};
   s.posts=[x,filler];s.ig=[ig,legacy];
   const before=socialCaption(x);
   if(socialCaption({...x,mine:true})!==x.text)throw Error('Player caption changed');
   if(socialCaption({...x,photo:'missing'})===x.text)throw Error('Caption still claims a missing photo');
   go('x','official');go('instagram','detail','0');
   const unchanged=!repairSavedPhotoThreads('instagram')&&!repairSavedPhotoThreads('x');
   return {before,x,ig,unchanged,legacy:memberInPhoto(legacy)?.id,filler:!!socialPostPhoto(filler)};
  });
  assert.match(repaired.before,/^시온/);assert.ok(repaired.filler);assert.equal(repaired.legacy,'sakuya');assert.ok(repaired.unchanged);
  for(const post of [repaired.x,repaired.ig]){
   assert.match(post.text,/^시온 \|/);assert.equal(post.text,post.activityPhotoCaption);
   assert.match(post.originalSocialCaption,/료/);assert.ok(post.bookmarked);
   assert.equal(post.comments[0].text,'시온인데?');assert.doesNotMatch(post.comments[1].text,/료/);
  }
  assert.match(await p.locator('.ig-post-text p').first().innerText(),/시온 \|/);
  await p.locator('.ig-post > img').first().evaluate(img=>img.decode());
  if(process.env.WISH_SNAP)await p.waitForTimeout(4100);
  if(process.env.WISH_SNAP)await p.screenshot({path:path.join(process.env.WISH_SNAP,file+'-'+engine+'-ig.png')});
  await p.reload();await p.waitForFunction(()=>typeof socialCaption==='function');
  if(await p.locator('[data-ios=unlock]').isVisible())await unlock();
  await p.evaluate(()=>go('x','official'));
  assert.ok((await p.locator('.x-entry').filter({hasText:'시온 |'}).count())>0);
  if(process.env.WISH_SNAP)await p.waitForTimeout(4100);
  if(process.env.WISH_SNAP)await p.screenshot({path:path.join(process.env.WISH_SNAP,file+'-'+engine+'-x.png')});
  const replies=await p.evaluate(async()=>{
   const notice={id:'news',official:true,text:'오늘 공연은 7시에 시작합니다',comments:[]};
   const photo=s.posts.find(post=>post.id==='member-activity-5-1');
   const mock=(post,text)=>xAppendReplyBatch(post,{replies:[{by:'팬',text}],quotes:[]},1,{count:0,focus:-1},new Set(),false);
   const x=[mock(notice,'이 사진 너무 예쁘다'),mock(photo,'료 진짜 귀여워'),mock(photo,'어떡해 #RYO'),mock(notice,'일곱 시까지 어떻게 기다려')];
   notice.comments.push({mine:false,text:'이 사진 귀여워'},{mine:true,text:'이 사진 어디에 있어?'});
   const ig=[];
   for(const [hasPhoto,text] of [[false,'이 사진 너무 예쁘다'],[true,'료가 귀엽다'],[true,'시온 너무 잘 나왔네']]){
    gemRequest=async()=>({candidates:[{content:{parts:[{text:JSON.stringify([text])}]}}]});
    ig.push(...await requestSocialReplyLines('instagram',null,{post:hasPhoto?photo.text:notice.text,
      hasPhoto,photo:hasPhoto?{member:'시온'}:undefined,postComment:true},['fallback']));
   }
   return {x,ig,count:commentCount(notice,'instagram'),notice:socialCaption(notice),saved:s.ig[0].text};
  });
  assert.deepEqual(replies.x,[0,0,0,1]);assert.deepEqual(replies.ig,['fallback','fallback','시온 너무 잘 나왔네']);
  assert.equal(replies.count,2);assert.equal(replies.notice,'오늘 공연은 7시에 시작합니다');assert.equal(replies.saved,repaired.ig.text);
  assert.deepEqual(errors,[]);
  console.log('PASS',engine,file,'78 decoded pack photos, 288 posts, legacy repair, group, reload, mocked replies');
 }finally{await p.close()}
}
(async()=>{
 const b=engine==='wk'?await webkit.launch():await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
 try{for(const f of ['WISH.html','WISH2.html'])await run(b,f)}
 finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
