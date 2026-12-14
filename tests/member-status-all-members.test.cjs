const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path'), {chromium}=require('playwright');
const root=process.env.WISH_FIXTURE_ROOT||path.resolve(__dirname,'..');
const original=process.env.WISH_ORIGINAL_ROOT;
const old=['호감도','애정','매력','신뢰','호기심','설렘','그리움','친밀감','편안함','데이트 만족도','의심','경계심','부담감','서운함','어색함','아쉬움','기분','몸 상태'];
const fresh=['우정','질투','집착','반감'];
async function exercise(browser,dir,file,isNew){
 const page=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true});
 const url='http://localhost:3966/'+file, errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>{
  const f=new URL(r.request().url()).pathname;
  return r.request().url()===url?r.fulfill({path:path.join(dir,file),contentType:'text/html; charset=utf-8'}):
  /^\/assets\/wish-photos-[\w-]+\.js$/.test(f)?r.fulfill({path:path.join(dir,f.slice(1)),contentType:'application/javascript'}):r.abort();
 });
 await page.goto(url);
 await page.locator('#playerNameInput').fill('루아');await page.locator('#playerNameInput').press('Enter');
 await page.locator('[data-ios="unlock"]').click();for(let i=0;i<4;i++)await page.locator('[data-ios="pin-digit"][data-digit="0"]').click();
 const result=await page.evaluate(({old,fresh,isNew})=>{
  const projection=(m,labels)=>Object.fromEntries(labels.map(label=>[label,memberScores(m)[label]]));
  const init=()=>{s=initial();s.playerName='루아';s.met=true;s.mode='manual';s.day=8;s.min=600;s.events=[];s.settings.notifications=false;(s.romance??={}).dates=[];for(const m of M)Object.assign(s.rel[m.id],{stage:3,interest:40,trust:30,last:s.day*1440+s.min-1});};
  const report=M.map((m,i)=>{
   init();
   const r=s.rel[m.id],other=M.filter(p=>p.id!==m.id),rival=M[(i+1)%M.length];
   const stages={},snap=label=>stages[label]=projection(m,old);
   snap('start');
   wishApplyConversationAssessment(m.id,'같이 게임 한 판 하자','kakao',{kind:'play'},'좋아.');
   const friendship=projection(m,fresh).우정;
   snap('friendly');
   s.min+=75;wishApplyConversationAssessment(m.id,'좋아해','kakao',{kind:'affection'},'고마워.');
   snap('romantic');
   s.min+=75;wishApplyConversationAssessment(m.id,'내가 아까 거짓말했어','kakao',{kind:'lie'},'그건 좀 속상해.');
   snap('lie');
   const resentment=projection(m,fresh).반감;
   s.min+=75;wishApplyConversationAssessment(m.id,'미안해. 다음엔 솔직하게 말할게','kakao',{kind:'apology'},'알겠어.');
   snap('repair');
   const repaired=projection(m,fresh).반감;
   s.day+=5;s.min=600;snap('timeApart');
   s.romance.dates.push({member:m.id,day:s.day,min:s.min,place:'공원',decision:'stay',needsRest:false});
   rememberFeeling(r,'date',1);snap('date');
   rememberFeeling(r,'pressure',1);snap('pressure');
   rememberFeeling(r,'awkward',1);snap('awkward');
   rememberFeeling(r,'breakup',1);snap('breakup');
   rememberFeeling(r,'lingering',1);snap('lingering');
   // A private, fictional disclosure is the only rival evidence in this fixture.
   const trained={
    friends:friendship,resentment,repaired,
    beforeOther:Object.fromEntries(other.map(p=>[p.id,projection(p,fresh)]))
   };
   const noRomance=()=>wishApplyConversationAssessment(m.id,'나는 '+rival.n+'랑 밥 먹었어','kakao',{kind:'rivalAffection'},'또 '+rival.n+'랑 있었어?');
   noRomance();trained.meal=projection(m,fresh);
   for(const day of [0,1,2]){
    if(day)s.day++;
    const oldBefore=projection(m,old);
    wishApplyConversationAssessment(m.id,'나는 '+rival.n+'랑 '+['사귀고 있어','아직 사귀고 있어','정말 사귀고 있어'][day],'kakao',{kind:'rivalAffection'},'왜 자꾸 '+rival.n+'랑 만나?');
    const after=projection(m,fresh);
    if(day===0){trained.first=after;const sameDay='나는 '+rival.n+'랑 연애 중이야';wishApplyConversationAssessment(m.id,sameDay,'kakao',{kind:'rivalAffection'},'아직도 '+rival.n+'랑 사귀어?');trained.duplicate=projection(m,fresh);}
    if(day===2)trained.repeat=after;
    if(isNew&&JSON.stringify(oldBefore)!==JSON.stringify(projection(m,old)))throw Error(m.id+' rival event modified an existing score');
   }
   trained.afterOther=Object.fromEntries(other.map(p=>[p.id,projection(p,fresh)]));
   return {id:m.id,stages,trained};
  });
  init();
  if(isNew){
   for(let i=0;i<M.length;i++){
    const m=M[i],rival=M[(i+1)%M.length];
    wishApplyConversationAssessment(m.id,'같이 게임 한 판 하자','kakao',{kind:'play'},'좋아.');
    wishApplyConversationAssessment(m.id,'나는 '+rival.n+'랑 사귀고 있어','kakao',{kind:'rivalAffection'},'그 얘기는 좀 놀랐어.');
   }
   save();
  }
  return {report,saved:Object.fromEntries(M.map(m=>[m.id,projection(m,fresh)]))};
 },{old,fresh,isNew});
 if(isNew){
  await page.reload();await page.waitForFunction(()=>typeof s!=='undefined'&&s?.rel?.sakuya?.panelBond?.friendship>0);
  const saved=await page.evaluate(keys=>Object.fromEntries(M.map(m=>[m.id,Object.fromEntries(keys.map(key=>[key,memberScores(m)[key]]))])),fresh);
  assert.deepEqual(saved,result.saved,file+' all six members retain independent new scores after reload');
 }
 assert.deepEqual(errors,[]);await page.close();return result.report;
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{for(const f of ['WISH.html','WISH2.html']){
  const after=await exercise(browser,root,f,true);
  const before=original?await exercise(browser,original,f,false):null;
  for(const [i,x] of after.entries()){
   if(before)assert.deepEqual(x.stages,before[i].stages,f+' '+x.id+' existing 18 values match original at all stages');
   assert.ok(x.stages.friendly.신뢰>x.stages.start.신뢰);
   assert.ok(x.stages.romantic.애정>x.stages.friendly.애정);
   assert.ok(x.stages.romantic.설렘>x.stages.friendly.설렘);
   assert.ok(x.stages.lie.의심>x.stages.romantic.의심);
   const unchanged=old.filter(label=>new Set(Object.values(x.stages).map(row=>row[label])).size===1);
   assert.deepEqual(unchanged,[],f+' '+x.id+' controlled scenarios exercise each existing value');
   const q=x.trained;
   assert.ok(q.friends>0&&q.resentment>q.repaired);
   assert.equal(q.meal.질투,0);
   assert.ok(q.first.질투>0);
   assert.equal(q.first.집착,0);
   assert.deepEqual(q.first,q.duplicate);
   assert.ok(q.repeat.집착>0);
   assert.deepEqual(q.beforeOther,q.afterOther,f+' '+x.id+' keeps other members isolated');
   console.log(f,x.id,'four new scores, eighteen existing scores, isolation and persistence');
  }
 }}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
