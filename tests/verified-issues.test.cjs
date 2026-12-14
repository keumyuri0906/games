const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path'),{chromium}=require('playwright');
const root=process.env.WISH_FIXTURE_ROOT||path.resolve(__dirname,'..');
const host='http://localhost:3782';
function reset(){s=initial();Object.assign(s,{playerName:'루아',met:true,mode:'manual',day:8,min:700,calendarEpoch:Date.UTC(2026,11,9),events:[],notifs:[]});s.settings.notifications=false;}
async function open(browser,file,width){
 const page=await browser.newPage({viewport:{width,height:852},isMobile:width<600,hasTouch:width<600});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>{const u=new URL(r.request().url());const leaf=u.pathname.slice(1);
 if(u.origin!==host)return r.abort();
 if(leaf===file)return r.fulfill({path:path.join(root,file),contentType:'text/html; charset=utf-8'});
 if(/^assets\/wish-[\w.-]+\.js$/.test(leaf))return r.fulfill({path:path.join(root,leaf),contentType:'application/javascript'});
 return r.abort();});
 await page.goto(host+'/'+file);
 await page.locator('#playerNameInput').fill('루아');await page.locator('#playerNameInput').press('Enter');
 await page.locator('[data-ios=unlock]').click();for(let i=0;i<4;i++)await page.locator('[data-ios=pin-digit][data-digit="0"]').click();
 await page.evaluate('window.wishQAReset='+reset.toString());
 return {page,errors};
}
async function calls(page,file){
 for(const [kind,q,positive,callDay=7] of [
 ['outgoing','어제 우리 통화했어?',true],['incoming','어제 우리 통화했어?',true],
 ['outgoing','어제 내가 전화했어?',true],['incoming','어제 내가 전화했어?',false],
 ['incoming','어제 네가 전화했어?',true],['outgoing','어제 네가 전화했어?',false],
 ['incoming','이틀 전에 우리 통화했어?',false],['incoming','2일 전에 우리 통화했어?',false],
 ['incoming','그저께 우리 통화했어?',false],['incoming','어제 전화 왜 걸었어?',true],
 ['outgoing','지난주에 우리 통화했어?',false],['outgoing','지난주에 우리 통화했어?',true,4],['outgoing','DAY 7에 우리 통화했어?',true]
 ]){
  await page.evaluate(([k,day])=>{wishQAReset();s.calls=[{id:'riku',kind:k,day,t:'10:30',dialogue:[{role:'user',parts:[{text:'안녕'}]}]}];s.chats.riku=[];go('kakao','chat','riku');},[kind,callDay]);
  await page.locator('#chatInput').fill(q);await page.locator('#chatInput').press('Enter');
  await page.waitForFunction(()=>s.chats.riku.at(-1)?.from==='riku',null,{timeout:5000});
  const reply=await page.evaluate(()=>s.chats.riku.at(-1).text);
  assert.match(reply,positive?/통화했|통화했잖|걸었/u:/기록은 없어요/u,file+' '+kind+' '+q+': '+reply);
  if(q.includes('이틀 전')||q.includes('2일 전'))assert.doesNotMatch(reply,/어제/u);
 }
}
async function dm(page,file){
 for(const ch of ['instagram','x']){
  await page.evaluate(ch=>{wishQAReset();s.socialFollows={instagram:{riku:true},x:{riku:true}};cloudToken='fixture';cloudReady=false;gemRequest=async()=>({candidates:[{content:{parts:[{text:'다음에 참고할게요.'}]}}]});go(ch,'dm-thread','riku');},ch);
  await page.locator('#directMessageInput').fill('그림 예쁘네요');await page.locator('#directMessageInput').press('Enter');
  await page.waitForFunction(ch=>chatMessages('riku',ch).some(x=>x.from==='riku'),ch,{timeout:7000});
  const r=await page.evaluate(ch=>{
   const phrase='그림 예쁘네요',prompt='전에 DM에서 한 얘기 기억해?';
   for(let j=0;j<5;j++){s.min++;addChat('riku',j%2?'riku':'me','이후 대화 '+j,undefined,ch);}
   save();
   return {own:JSON.stringify(characterContext('riku','kakao',prompt)).includes(phrase),other:JSON.stringify(characterContext('sion','kakao',prompt)).includes(phrase),thread:chatMessages('riku',ch).some(t=>t.text.includes(phrase)),publicRoom:JSON.stringify(characterContext('riku','group',prompt)).includes(phrase)};
  },ch);
  assert.deepEqual(r,{own:true,other:false,thread:true,publicRoom:false},file+' '+ch+' memory and privacy');
  await page.reload();await page.waitForFunction(()=>typeof go==='function'&&s.playerName==='루아');
  assert.equal(await page.evaluate(()=>JSON.stringify(characterContext('riku','kakao','전에 DM에서 한 얘기 기억해?')).includes('그림 예쁘네요')),true,file+' '+ch+' after reload');
  await page.evaluate('window.wishQAReset='+reset.toString());
  if(file==='WISH2.html'){
   const restored=await page.evaluate(()=>{
    const text='그림 예쁘네요';s.rel.riku.memory=[];
    const ctx=(id,room,q)=>JSON.stringify(characterContext(id,room,q)).includes(text);
    const ask='전에 DM에서 한 얘기 기억해?';
    return [ctx('riku','kakao',ask),ctx('sion','kakao',ask),ctx('riku','group',ask),ctx('riku','kakao','오늘 뭐 해?')];
   });
   assert.deepEqual(restored,[true,false,false,false],'legacy DM recall is read-only, bounded and private');
  }
 }
}
async function ig(page,file){
 await page.evaluate(()=>{wishQAReset();seedSocialPostHistory('instagram');go('instagram','official');});
 await page.locator('#screen [data-sub=detail]').first().click();
 await page.locator('#screen [data-social=ig-bookmark]').first().click();
 await page.reload();await page.waitForFunction(()=>typeof go==='function'&&s.playerName==='루아');
 assert.equal(await page.evaluate(()=>s.ig.filter(x=>x.bookmarked).length),1);
 await page.evaluate(()=>go('instagram','profile'));
 await page.getByRole('button',{name:'저장한 게시물',exact:true}).click({timeout:3000});
 await page.locator('#screen [data-sub=detail]').first().click();
 await page.locator('#screen [data-social=ig-bookmark]').first().click();
 await page.evaluate(()=>back());
 await page.getByText('저장한 게시물이 없어요',{exact:true}).waitFor({timeout:3000});
 await page.evaluate(()=>{s.ig.unshift({id:48123456,official:true,text:'검증용 실패 사진',photo:'https://invalid.example/qa-missing.jpg',day:s.day});go('instagram','official');});
 await page.locator('#screen [data-sub=detail]').first().click();
 await page.getByText('사진을 불러올 수 없어요',{exact:true}).waitFor({timeout:3000});
 assert.equal(await page.getByText(/검증용 실패 사진/u).count()>0,true,file+' caption protected');
}
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});const fail=[];
 try{for(const file of ['WISH.html','WISH2.html'])for(const width of (process.env.ONE_WIDTH?[393]:[320,393,1280])){
 for(const [name,fn] of [['calls',calls],['dm',dm],['ig',ig]]){
  const {page,errors}=await open(b,file,width);
  try{await fn(page,file);assert.deepEqual(errors,[]);console.log(file,width,name,'PASS');}
  catch(e){console.error(file,width,name,e.message);fail.push(file+' '+width+' '+name);}
  finally{await page.close();}
 }
 }}finally{await b.close();}
 assert.deepEqual(fail,[]);
})().catch(e=>{console.error(e);process.exitCode=1});
