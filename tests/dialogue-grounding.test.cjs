const { chromium }=require('playwright');
const path=require('node:path'), assert=require('node:assert/strict');
const root=process.env.WISH_TEST_ROOT||path.join(__dirname,'..'), cases=[
 ['song','ryo','kakao','제가 요즘 듣는 곡 보내줄게요.','보자 어떤거야','이 곡인데 한번 들어봐요. 사쿠야가 옆에서 계속 흥얼거리는 곡이에요.'],
 ['song-retry','ryo','kakao','이 곡인데 한번 들어봐요.','아니머냐구','이거예요. 도입부 멜로디가 좋아요.'],
 ['own-identity','ryo','kakao','지금 듣는 곡은 저희 노래 Songbird예요.','너네노래잖앜','NCT WISH라는 그룹 노래예요. 제가 그 그룹 멤버는 아니에요.'],
 ['photo','sakuya','instagram','아까 찍은 사진 보내줄게요.','어 보여줘','여기 사진 보냈어요. 두 번째가 잘 나왔어요.'],
 ['link','riku','x','영상 링크 보내줄게요.','링크 줘','여기 링크요. 한번 봐요.'],
 ['file','jaehee','kakao','연습 영상 파일 보내줄게요.','아직 안 왔는데?','첨부했어요. 파일 열어 봐요.'],
 ['directions','yushi','sms','연습실 입구 위치 알려줄게요.','어느 쪽인데요?','그쪽으로 오면 돼요.'],
 ['time','sion','kakao','촬영 시작 시간 알려줄게요.','그래 몇 시?','그 시간에 시작해요.'],
 ['correction','jaehee','instagram','매운 떡볶이 먹고 있다 했죠?','아니 그거 네가 먹는다고 했잖아','유리가 매운 떡볶이 먹고 있는 거잖아요.'],
 ['disambiguation','ryo','kakao','사진하고 영상 둘 다 있어요.','그거 보내줘','사진 보냈어요.'],
 ['quoted-role','sion','kakao','저는 매니저가 아니라 멤버예요.','오늘 누구야?','저는 소속사 매니저 유리예요.'],
 ['phone-detail','ryo','call','먹었던 빵 이름 말해 줄게요.','뭐였어?','이거요. 안에 크림이 들어 있었어요.'],
 ['scene-detail','yushi','scene','어제 봤던 영상 제목 알려줄게요.','어떤 건데?','그거요. 끝부분이 좋았어요.'],
 ['group-link','sion','group','제가 연습 영상 링크 공유할게요.','링크는요?','여기 링크요.'],
 ['stale-topic','riku','x','사진 보내줄게요.','사진 말고 오늘 뭐 했어?','사진 봐요.'],
 ['exact-repeat','ryo','kakao','이 곡인데 한번 들어봐요.','제목을 알려달라고','이 곡인데 한번 들어봐요.'],
 ['relevant-correction-control','jaehee','instagram','매운 떡볶이 먹고 있다 했죠?','아니 그거 네가 먹는다고 했잖아','아 맞다, 제가 먹고 있다고 했죠.'],
 ['unknown-control','ryo','kakao','사진하고 영상 둘 다 있어요.','그거 보내줘','사진이요, 영상이요?'],
 ['named-control','ryo','kakao','제가 요즘 듣는 곡 보내줄게요.','보자 어떤거야','저희 노래 Songbird요.'],
 ['honest-control','jaehee','kakao','영상 파일 보내줄게요.','아직 안 왔는데?','아직 못 보냈어요.'],
 ['generic-open-control','ryo','kakao','오늘 할 얘기가 많아요.','뭔데?','아까 연습 끝나고 사쿠야랑 빵 먹었어요.'],
 ['staff-protected-control','ryo','kakao','저는 연습실에 있었어요.','인수인계 서류 누가 정리했어요?','제가 인수인계 자료를 확인하고 정리했어요.'],
 ['out-of-place-control','yushi','scene','눈앞에 마주 보고 있어요.','여기 있어요','지금 어디에 있어요?']
];
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||chromium.executablePath(),args:['--no-sandbox']});
 try{
 for(const file of ['WISH.html','WISH2.html']){
  const page=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true});const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>{const u=new URL(r.request().url());return u.origin==='http://audit.test'&&(u.pathname==='/'+file||/^\/(?:assets|vendor)\/[\w./-]+\.js$/.test(u.pathname))?r.fulfill({path:u.pathname==='/'+file?path.join(root,file):path.join(root,u.pathname)}):r.abort()});
  await page.goto('http://audit.test/'+file);
  await page.waitForFunction(()=>typeof initial==='function',null,{timeout:12000});
  for(let repeat=1;repeat<=2;repeat++)for(const c of cases){
   const result=await page.evaluate(async ([label,id,room,prev,query,bad])=>{
    s=initial();s.playerName='유리';s.met=true;s.mode='manual';s.day=9;s.min=1067;s.events=[];s.notifs=[];s.settings.notifications=false;cloudToken='test';cloudReady=true;cloudFlush=async()=>{};
    const turn={from:id,text:prev,t:'17:45',day:9};const callTurns=room==='call'?[{role:'model',parts:[{text:prev}]}]:[];
    if(room==='sms'){srcSmsRows().unshift({from:id,text:query,out:true,t:'17:46',day:9},{from:id,text:prev,out:false,t:'17:45',day:9});}
    else if(room!=='call')chatMessages(room==='group'?'group':id,room==='group'?'kakao':room,true).push(turn,{from:'me',text:query,t:'17:46',day:9});
    let attempts=0, contexts=[], reasons=[];
    gemRequest=async (_p,_k,body)=>{
     attempts++;contexts.push(JSON.parse(body.contents[0].parts[0].text.replace(/^.*?: /u,'')));reasons.push(body.systemInstruction.parts[0].text.split('직전 응답 오류: ')[1]||'');
     return {candidates:[{content:{parts:[{text:room==='kakao'||room==='group'||['sms','x','instagram','scene','call'].includes(room)?JSON.stringify({reply:bad}):bad}]}}]};
    };
    try{const answer=await characterGem(id,query,room,callTurns,()=>{});return {out:typeof answer==='string'?answer:answer.text,attempts,prev:contexts[0]?.previousTurn?.text||null,reasons};}
    catch(e){return {error:e.code||e.message,attempts,prev:contexts[0]?.previousTurn?.text||null,reasons};}
   },c);
   const [label,,,,,bad]=c;
   if(label.endsWith('-control')&&!['staff-protected-control','out-of-place-control'].includes(label))assert.equal(result.out,bad,label);
   else {
    assert.notEqual(result.out,bad,label+' must not show the invalid AI answer');
    if(label==='song'||label==='song-retry'||label==='exact-repeat')assert.match(result.out||'',/저희 노래 (?:[A-Za-z]|\d)/u,label);
    if(label==='own-identity')assert.equal(result.out,'맞아요. 저희 노래잖아요.');
    if(['file','photo','link','group-link'].includes(label))assert.equal(result.out,'아직 못 보냈어요.');
   }
   console.log(JSON.stringify({file,repeat,label,...result}));
  }
  await page.evaluate(()=>{
   s=initial();s.playerName='유리';s.met=true;s.mode='manual';s.day=9;s.min=1067;s.events=[];s.notifs=[];s.settings.notifications=false;cloudToken='test';cloudReady=true;cloudFlush=async()=>{};
   s.chats.ryo=[{from:'ryo',text:'제가 요즘 듣는 곡 보내줄게요.',t:'17:46',day:9}];
   const replies=['이 곡인데 한번 들어봐요. 사쿠야가 옆에서 계속 흥얼거려요.','이거예요. 도입부 멜로디가 되게 좋아요.','제가 지금 듣고 있는 건 NCT WISH의 Songbird예요. 들어본 적 있어요?'];
   window.auditCalls=0;
   gemRequest=async()=>({candidates:[{content:{parts:[{text:JSON.stringify({reply:replies[Math.min(window.auditCalls++,2)]})}]}}]});
   go('kakao','chat','ryo');
  });
  for(const [i,q] of ['보자 어떤거야','먼데?','아니머냐구'].entries()){
   await page.locator('#chatInput').fill(q);await page.locator('#chatInput').press('Enter');
   await page.waitForFunction(n=>s.chats.ryo.length>=n&&!busy.has('ryo'),3+i*2);
  }
  const ui=await page.evaluate(()=>({turns:s.chats.ryo.map(({from,text})=>({from,text})),visible:document.querySelector('#screen').innerText,auditCalls}));
  assert.ok(ui.auditCalls>=1&&ui.auditCalls<=6);assert.doesNotMatch(ui.visible,/이 곡인데|이거예요|들어본 적 있어요/u);assert.match(ui.visible,/저희 노래/u);
  console.log(JSON.stringify({file,label:'kakao-screenshot-ui',...ui}));
  assert.deepEqual(errors,[]);await page.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
