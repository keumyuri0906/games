const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path'), {chromium}=require('playwright');
const root=process.env.WISH_FIXTURE_ROOT||path.resolve(__dirname,'..');
const expected=['우정','질투','집착','반감','호기심','친밀감','편안함','데이트 만족도','설렘','그리움','의심','경계심','부담감','서운함','어색함','아쉬움','기분','몸 상태'];
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{for(const file of ['WISH.html','WISH2.html'])for(const width of [320,393,1280]){
 const page=await browser.newPage({viewport:{width,height:852},isMobile:width<800,hasTouch:width<800}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 const url='http://localhost:3965/'+file, html=fs.readFileSync(path.join(root,file),'utf8');
 await page.route('**/*',r=>{
  if(r.request().url()===url)return r.fulfill({body:html,contentType:'text/html; charset=utf-8'});
  const f=new URL(r.request().url()).pathname;
  return /^\/assets\/wish-photos-[\w-]+\.js$/.test(f)?r.fulfill({path:path.join(root,f.slice(1)),contentType:'application/javascript'}):r.abort();
 });
 await page.goto(url);
 await page.locator('#playerNameInput').fill('루아');await page.locator('#playerNameInput').press('Enter');
 await page.locator('[data-ios="unlock"]').click();for(let i=0;i<4;i++)await page.locator('[data-ios="pin-digit"][data-digit="0"]').click();
 await page.evaluate(()=>{
  s=initial();s.playerName='루아';s.met=true;s.mode='manual';s.day=7;s.min=600;s.events=[];s.settings.notifications=false;
  s.rel.riku.stage=3;s.rel.riku.trust=22;s.rel.riku.interest=37;
  s.rel.riku.preferences=[{topic:'벚꽃',likes:true}]; // Player taste, never present as a member's taste.
  s.chats.riku=[{from:'riku',day:7,t:'09:00',text:'나는 딸기를 좋아해.'},{from:'me',day:7,t:'09:02',text:'나는 카레를 좋아해.'}];
  save();go('settings');
 });
 await page.getByRole('button',{name:/멤버 상태/}).click();
 await page.getByRole('button',{name:/리쿠/}).click();
 await page.locator('summary').getByText('상세 수치',{exact:true}).click();
 for(const label of expected)await page.locator('.bond-details:not(.wish-member-profile) dt').getByText(label,{exact:true}).waitFor({timeout:2500});
 assert.equal(await page.locator('.bond-details:not(.wish-member-profile) dt').count(),expected.length);
 assert.equal(await page.getByText('관계 행동 방식',{exact:true}).count(),0);
 assert.equal(await page.getByText('최근 변화',{exact:true}).count(),0);
 await page.getByText('멤버 프로필',{exact:true}).click();
 const profile=await page.locator('.wish-member-profile').innerText();
 assert.match(profile,/딸기/);assert.doesNotMatch(profile,/카레|벚꽃/);
 if(process.env.WISH_SCREENSHOT_DIR&&width===393)await page.screenshot({path:path.join(process.env.WISH_SCREENSHOT_DIR,file+'.png')});
 const check=await page.evaluate(()=>{
  const a=s.rel.riku, base=memberScores(M.find(m=>m.id==='riku'));
  const pick=(kind,text,reply)=>wishApplyConversationAssessment('riku',text,'kakao',{kind},reply);
  pick('rivalAffection','어제 유우시랑 같이 밥 먹었어','왜 또 유우시랑 있었어?');
  const meal=memberScores(M.find(m=>m.id==='riku'));
  pick('rivalAffection','내가 유우시랑 사귀고 있어','왜 또 유우시랑 있었어?');
  const first=memberScores(M.find(m=>m.id==='riku'));
  pick('rivalAffection','나 유우시랑 사귀고 있어','왜 또 유우시랑 있었어?'); // same day cannot stack
  const repeat=memberScores(M.find(m=>m.id==='riku'));
  s.day=8;pick('rivalAffection','나 아직 유우시랑 사귀고 있어','아직도 유우시랑 사귀고 있어?');
  s.day=9;pick('rivalAffection','나 유우시랑 정말 사귀고 있어','왜 자꾸 유우시랑 만나?');
  const repeated=memberScores(M.find(m=>m.id==='riku'));
  const other=memberScores(M.find(m=>m.id==='yushi'));
  const startFriend=repeated.우정;
  for(let i=0;i<4;i++){s.day++;pick('play',['같이 게임하자','한 판 하자','같이 내기해 볼까','같이 한 판 할래'][i],'좋아.');}
  const bonded=memberScores(M.find(m=>m.id==='riku'));
  s.day++;pick('harsh','너랑 그만 얘기하고 싶어','알겠어.');
  const harsh=memberScores(M.find(m=>m.id==='riku'));
  save();render();
  return {base,meal,first,repeat,repeated,harsh,other,startFriend,bonded,orig:a.preferences};
 });
 assert.equal(check.meal.질투,0);assert.equal(check.first.질투>0,true);assert.equal(check.first.집착,0);assert.equal(check.repeat.질투,check.first.질투);
 assert.ok(check.repeated.집착>0);assert.ok(check.harsh.반감>0);assert.equal(check.other.집착,0);assert.equal(check.other.질투,0);
 assert.equal(check.first.애정,check.base.애정);assert.equal(check.first.신뢰,check.base.신뢰);
 assert.ok(check.bonded.우정>check.startFriend);assert.equal(check.orig[0].topic,'벚꽃');
 await page.getByText('최근 변화',{exact:true}).waitFor();
 await page.reload();await page.waitForFunction(()=>typeof s!=='undefined'&&Array.isArray(s?.rel?.riku?.relationshipChanges));
 const saved=await page.evaluate(()=>({rows:s.rel.riku.relationshipChanges.length,yes:s.rel.riku.relationshipChanges.some(e=>e.changes.some(x=>x[0]==='질투')),other:s.rel.yushi.relationshipChanges?.length||0}));
 assert.ok(saved.rows>0&&saved.yes);assert.equal(saved.other,0);

 if(width===393){
  const expectedLine='나 유우시랑 사귀고 있어';
  await page.evaluate(()=>{
   s.rel.jaehee.stage=3;s.rel.jaehee.trust=24;s.rel.jaehee.interest=36;s.chats.jaehee=[];
   window.panelQaProviderCalls=0;
   cloudToken='test';cloudReady=true;cloudFlush=async()=>{};
   gemRequest=async()=>{window.panelQaProviderCalls++;return {candidates:[{content:{parts:[{text:JSON.stringify({reply:'그 얘기 직접 들으니까 좀 놀랐어요.',callAction:'none',relationship:{kind:'rivalAffection',target:'member',confidence:'high',evidence:'나 유우시랑 사귀고 있어'}})}]}}]};};
   go('kakao','chat','jaehee');
  });
  await page.locator('#chatInput').fill(expectedLine);
  await page.locator('#chatForm button[type="submit"], #chatForm button:not([type])').last().click();
  await page.waitForFunction(()=>s.rel.jaehee.panelBond?.jealousy>0);
  const e=await page.evaluate(()=>{
   const a=t=>wishValidatedAssessment(JSON.stringify({relationship:{kind:'rivalAffection',target:'member',confidence:'high',evidence:t}}),t,'jaehee');
   return {notDating:a('나는 유우시랑 그냥 밥 먹었어'),hypothetical:a('나는 유우시랑 사귀면 어떨까'),future:a('나는 유우시랑 사귀고 싶어'),providerCalls:window.panelQaProviderCalls,log:s.rel.jaehee.relationshipChanges.at(-1).changes};
  });
  assert.equal(e.notDating,null);assert.equal(e.hypothetical,null);assert.equal(e.future,null);assert.ok(e.providerCalls>=1);
  assert.deepEqual(e.log,[['질투',9]]);
 }
 assert.deepEqual(errors,[]);await page.close();console.log(file,width,'passed');
 }}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
