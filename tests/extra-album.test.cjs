const {chromium}=require('playwright'),path=require('node:path'),assert=require('node:assert/strict');
const root=process.env.WISH_FIXTURE_ROOT||path.resolve(__dirname,'..'),origin='http://127.0.0.1:3198';
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});try{
 for(const file of ['WISH.html','WISH2.html'])for(const width of process.env.ONE_WIDTH?[393]:[320,393,1280]){
  const p=await b.newPage({viewport:{width,height:850},isMobile:width<500,hasTouch:width<500});
  p.setDefaultTimeout(7000);
  const errs=[];p.on('pageerror',e=>errs.push(e.message));
  await p.route('**/*',r=>{const u=new URL(r.request().url());return u.origin===origin&&(u.pathname==='/'+file||/^\/assets\/[\w.-]+\.js$/.test(u.pathname))?r.fulfill({path:path.join(root,u.pathname)}):r.abort();});
  await p.goto(origin+'/'+file);await p.locator('#playerNameInput').fill('검증용');await p.locator('#playerNameInput').press('Enter');
  await p.locator('[data-ios=unlock]').click();for(let i=0;i<4;i++)await p.locator('[data-ios=pin-digit][data-digit="0"]').click();
  const ids=await p.evaluate(()=>{
   s.settings.notifications=false;s.met=true;s.rel.sakuya.trust=23;s.photos.push({id:'qa-existing-album',src:ASSETS['sakuya-1']});save();
   go('photos');return Object.keys(globalThis.WISH_EXTRA_ALBUM);
  });assert.equal(ids.length,4);
  const expected=await p.evaluate(ids=>{
   const [cover,stage,umbrella,field]=ids,rows=memberPackRows('sakuya',['stage','portrait']);
   const old=rows.filter(x=>!ids.includes(x.id)).map(x=>x.id);
   return {
    cover:globalThis.WISH_EXTRA_STAFF_PORTRAIT===cover&&imageFor('staff')===photoSource(cover),
    duplicate:gameAlbumPhotos().filter(x=>ids.includes(x.id)).length,
    own:rows.filter(x=>ids.includes(x.id)).length,
    stage:pickMemberPackPhoto('sakuya',['stage'],old)===stage,
    labels:[stage,umbrella,field].map(x=>memberPackIdentity(x)),
    stray:M.filter(m=>m.id!=='sakuya').some(m=>memberPackRows(m.id,['stage','portrait','selfie']).some(x=>ids.includes(x.id))),
    notSelfie:memberPackRows('sakuya',['selfie']).some(x=>ids.includes(x.id))
   };
  },ids);
  assert.deepEqual(expected,{cover:true,duplicate:4,own:3,stage:true,labels:[{member:'sakuya',kind:'stage'},{member:'sakuya',kind:'portrait'},{member:'sakuya',kind:'portrait'}],stray:false,notSelfie:false});
  for(const id of ids){
   await p.locator('#screen [data-sub=photo][data-id="'+id+'"]').click();
   const pic=p.locator('#screen .photoView img');await pic.evaluate(async im=>{await im.decode();if(im.naturalWidth<400)throw Error('invalid photo');});
   await p.locator('#screen [data-back]').first().click();
  }
  assert.equal(await p.locator('#screen [data-id=qa-existing-album]').count(),1);
  await p.evaluate(()=>go('kakao','friends'));
  const staff=p.locator('#screen [data-chat="staff"] img.avatar').first();await staff.evaluate(im=>im.decode()); 
  assert.equal(await staff.getAttribute('src'),await p.evaluate(()=>imageFor('staff')));
  assert.equal(await p.evaluate(()=>{s.contacts.staff={photo:ASSETS['sakuya-1']};const preserved=imageFor('staff')===ASSETS['sakuya-1'];delete s.contacts.staff;return preserved;}),true);
  for(const [channel,action,id] of [['x','x-add-photo',ids[1]],['instagram','ig-album',ids[2]]]){
   await p.evaluate(ch=>go(ch,'compose'),channel);
   await p.locator('#screen [data-act="'+action+'"]').click();
   await p.locator('[data-act=pickphoto][data-id="'+id+'"]').click();
   assert.equal(await p.evaluate(({channel,id})=>(channel==='x'?xDraft.photo:igDrafts.compose.photo)===photoSource(id),{channel,id}),true);
  }
  await p.evaluate(()=>{
   s.day=9;s.min=700;s.loc='카페';s.events=[];romanceState().dates=[{member:'sakuya',day:9,min:699,place:'카페',choice:'cafe',dialogue:{turn:0}}];
   go('life','talk','sakuya');
  });
  await p.locator('.wish-date-reference img').evaluate(img=>img.decode());
  assert.equal(await p.locator('.wish-date-reference figcaption').count(),0);
  assert.equal(await p.evaluate(()=>wishSakuyaDateFigure('riku')),'');
  await p.evaluate(()=>{s.day=10;});
  assert.equal(await p.evaluate(()=>wishSakuyaDateFigure('sakuya')),'');
  await p.evaluate(()=>go('news'));
  for(let i=1;i<=3;i++){
   await p.locator('[data-sub=article][data-id=wish-photo-story-sakuya-'+i+']').click();
   await p.locator('.wish-article-reference img').evaluate(img=>img.decode());
   assert.equal(await p.locator('.wish-article-reference figcaption').count(),0);
   assert.doesNotMatch(await p.locator('#screen').innerText(),/게임 내 가상|자료 사진|기사 속 장면/u);
   assert.equal(await p.locator('.wish-date-reference').count(),0);
   await p.locator('#screen [data-back]').first().click();
  }
  assert.equal(await p.evaluate(()=>memberPackArticleFigure({id:'ah-news-2',incident:true})),'');
  await p.reload();await p.waitForFunction(()=>typeof go==='function'&&s.playerName==='검증용');
  assert.equal(await p.evaluate(()=>s.rel.sakuya.trust),23);
  assert.equal(await p.evaluate(()=>gameAlbumPhotos().filter(x=>Object.hasOwn(WISH_EXTRA_ALBUM,x.id)).length),4);
  assert.deepEqual(errs,[]);await p.close();console.log(file,width,'4 photos, staff cover, retained save, Sakuya pool, X/IG picker, date, articles PASS');
 }
}finally{await b.close()}})().catch(e=>{console.error(e);process.exitCode=1});
