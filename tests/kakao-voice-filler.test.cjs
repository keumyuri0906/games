const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
// A polite sentence must not open with the filler "어, " — in canned lines, voice samples or AI output.
const html=fs.readFileSync(path.join(__dirname,'..','WISH2.html'),'utf8');
const url='http://127.0.0.1:3268/WISH2.html';
const photosPath=html.match(/<script src="\.\/(assets\/wish-photos-[^"]+\.js)"/)[1];
const photos=fs.readFileSync(path.join(__dirname,'..',photosPath));
const photoUrl=new URL(photosPath,url).href;
const mockAssets=route=>route.request().url()===url?route.fulfill({body:html,contentType:'text/html; charset=utf-8'}):
 route.request().url()===photoUrl?route.fulfill({body:photos,contentType:'application/javascript; charset=utf-8'}):route.abort();
async function setup(browser){
 const page=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true});
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.route('**/*',mockAssets);
 await page.goto(url);await page.locator('#playerNameInput').fill('루아');await page.locator('#playerNameInput').press('Enter');
 await page.locator('[data-ios="unlock"]').tap();for(let i=0;i<4;i++)await page.locator('[data-ios="pin-digit"][data-digit="0"]').tap();
 return {page,errors};
}
// Same table walk as the canned-dialogue check, so every fixed member line is covered.
const collectSource=`(()=>{
 const out=[];
 const push=(table,owner,kind,text)=>{if(typeof text==='string'&&text.trim())out.push({table,owner,kind,text:text.trim()})};
 const each=(table,block)=>{
  for(const [owner,val] of Object.entries(block||{})){
   if(Array.isArray(val))val.forEach(text=>push(table,owner,'line',text));
   else if(typeof val==='string')push(table,owner,'line',val);
   else if(val&&typeof val==='object')for(const [kind,text] of Object.entries(val)){
    if(kind==='example')continue;
    if(Array.isArray(text))text.forEach(line=>push(table,owner,kind,line));
    else if(typeof text==='function'){try{for(const p of ['내일 18:00 연습실','오늘 19:30 카페'])push(table,owner,kind,text(p))}catch{}}
    else if(typeof text==='string')push(table,owner,kind,text);
   }
  }
 };
 each('memberMessages',memberMessages);
 each('everydayCheckIns',everydayCheckIns);
 each('voiceLines',voiceLines);
 each('offlineLocalReplies',offlineLocalReplies);
 each('privateAccountCaughtLines',privateAccountCaughtLines);
 each('familiarReplies',familiarReplies);
 each('fieldEchoLines',fieldEchoLines);
 each('mediaEchoLines',mediaEchoLines);
 each('memberMealReplies',memberMealReplies);
 each('ahVoice',ahVoice);
 each('comebackCast',comebackCast);
 each('memberFanReplies',memberFanReplies);
 each('xFanMoreSamples',xFanMoreSamples);
 for(const [owner,list] of Object.entries(memberStories))for(const story of list){
  push('memberStories',owner,'open',story.open);push('memberStories',owner,'publicOpen',story.publicOpen);
  for(const choice of story.choices||[]){push('memberStories',owner,'reply',choice.reply);push('memberStories',owner,'later',choice.later)}
 }
 for(const [owner,list] of Object.entries(dateConversations)){
  push('dateConversations',owner,'open',list.open);
  for(const branch of list.branches){
   push('dateConversations',owner,'reply',branch.reply);push('dateConversations',owner,'question',branch.question);
   for(const next of branch.next)push('dateConversations',owner,'reply',next.reply);
  }
 }
 for(const [owner,text] of Object.entries(dateRestOpen))push('dateRestOpen',owner,'open',text);
 for(const [owner,route] of Object.entries(privateRoutes))for(const kind of ['invite','scene','confess','later','choice'])push('privateRoutes',owner,kind,route[kind]);
 for(const [owner,style] of Object.entries(relationshipStyles))for(const kind of ['greeting','relief','limit'])push('relationshipStyles',owner,kind,style[kind]);
 for(const [story,text] of Object.entries(ahStories))for(const side of text.dm)for(const line of side)push('ahStoriesDm',story,'dm',line);
 ahContextualReplies.forEach((row,i)=>row.forEach(line=>push('ahContextualReplies',String(i),'line',line)));
 comebackPrivateTopics.forEach((row,i)=>push('comebackPrivateTopics',String(i),'personal',row[1]));
 comebackMemory.forEach((row,i)=>row.forEach(line=>push('comebackMemory',String(i),'line',line)));
 comebackSoft.forEach((line,i)=>push('comebackSoft',String(i),'line',line));
 comebackResponses.forEach((row,i)=>row.forEach(line=>push('comebackResponses',String(i),'line',line)));
 return JSON.stringify(out);
})()`;
// "어, 문장" / "응, 문장" and "어 문장" are fillers; a bare "어" or "어?" is a real answer and stays.
const commaFiller=/^(?:어|응)\s*[,，]/u;
const bareFiller=/^(?:어|응)\s+(?=\S)/u;
async function cannedLinesHaveNoFiller(browser){
 const {page,errors}=await setup(browser);
 const lines=JSON.parse(await page.evaluate(`(()=>{
  s=initial();s.playerName='루아';s.met=true;s.mode='manual';s.day=4;s.min=600;s.events=[];s.notifs=[];s.settings.notifications=false;
  return ${collectSource};
 })()`));
 assert.ok(lines.length>700,`the canned table was found (${lines.length} lines)`);
 const problems=lines.filter(line=>commaFiller.test(line.text)||bareFiller.test(line.text))
  .map(line=>`${line.table}/${line.owner}/${line.kind}: ${line.text}`);
 assert.deepEqual(problems,[],problems.slice(0,6).join('\n'));
 assert.deepEqual(errors,[]);await page.close();
 console.log(`${lines.length} canned member lines open with the sentence itself, never a "어, " filler.`);
}
// The prompt keeps the 응/어 guide, but only scoped to a light affirmative 반말.
async function promptScopesTheGuide(browser){
 const {page,errors}=await setup(browser);
 const rows=await page.evaluate(()=>['sion','riku','yushi','jaehee','ryo','sakuya'].map(id=>({
  id,
  guide:voiceGuide(id,3,'kakao'),
  dm:voiceGuide(id,3,'instagram'),
  rule:M.find(m=>m.id===id).rule,
  samples:JSON.stringify(memberVoiceSamples[id])
 })));
 const wanted='긍정 대답을 아주 가볍게 반말로 할 때만 “응” 대신 “어”를 가끔 쓰며, 존댓말 문장 앞에 “어, ~요”를 습관적으로 붙이지 않는다.';
 for(const row of rows){
  assert.ok(row.guide.includes(wanted),`${row.id}: the scoped 응/어 rule reaches the kakao prompt`);
  assert.ok(row.dm.includes(wanted),`${row.id}: the scoped 응/어 rule reaches the DM prompt`);
  assert.ok(!row.guide.includes('짧은 맞장구로 “어”'),`${row.id}: the old short-backchannel wording is gone`);
  assert.ok(row.guide.includes('“어, 스트레칭하면서 기다리고 있어요” 같은 말은 쓰지 않는다'),`${row.id}: the caught mistake is named`);
  assert.ok(!/“어,\s*/u.test(row.samples),`${row.id}: no voice sample opens with “어, ”`);
 }
 assert.match(rows.find(row=>row.id==='sion').rule,/존댓말 문장 앞에 “어, ”를 습관적으로 붙이지 않는다/u);
 assert.match(rows.find(row=>row.id==='jaehee').rule,/존댓말 문장 앞에 “어, ”를 습관적으로 붙이지 않는다/u);
 assert.match(rows.find(row=>row.id==='sakuya').rule,/존댓말 문장 앞에 “어, ”를 습관적으로 붙이지 않는다/u);
 assert.match(rows.find(row=>row.id==='ryo').rule,/존댓말 문장 앞에 “응, ”이나 “어, ”를 습관적으로 붙이지 않는다/u);
 assert.deepEqual(errors,[]);await page.close();
 console.log('All six members carry the narrow 응/어 rule and no filler sample.');
}
// Whatever the model sends, the filler never reaches the screen.
async function repliesDropTheFiller(browser){
 const {page,errors}=await setup(browser);
 const result=await page.evaluate(()=>({
  caught:normalizeCharacterReply('어, 걱정 마세요! 아직은 괜찮아요. 형들 오면 바로 시작할게요.','sakuya','kakao'),
  waiting:normalizeCharacterReply('어, 스트레칭하면서 형들 기다리고 있어요.','sakuya','kakao'),
  thanks:normalizeCharacterReply('어, 매니저님도 고생 많으셨어요.','sion','kakao'),
  two:normalizeCharacterReply('어, 어, 그냥 앉아 있어요.','sion','kakao'),
  kind:normalizeCharacterReply('응, 들켰어요?ㅋㅋ','ryo','kakao'),
  surprised:normalizeCharacterReply('어? 제가 신랑이에요?ㅋㅋ','jaehee','kakao'),
  alone:normalizeCharacterReply('어','sion','kakao'),
  legacy:['어, 그랬군요.','어. 저도 같은 마음이에요.','어ㅋㅋ','어, 들켰네요 ㅎㅎ 조용히 해 주실 수 있죠?'].map(text=>legacyFixedLines[text]),
  shown:['어, 스트레칭하면서 형들 기다리고 있어요.','어, 걱정 마세요! 아직은 괜찮아요.'].map(text=>ahDisplayedChatText('sakuya',[{from:'sakuya',text}],0))
 }));
 assert.equal(result.caught,'걱정 마세요! 아직은 괜찮아요. 형들 오면 바로 시작할게요.');
 assert.equal(result.waiting,'스트레칭하면서 형들 기다리고 있어요.');
 assert.equal(result.thanks,'매니저님도 고생 많으셨어요.');
 assert.equal(result.two,'그냥 앉아 있어요.');
 assert.equal(result.kind,'들켰어요?ㅋㅋ');
 assert.equal(result.surprised,'어? 제가 신랑이에요?ㅋㅋ','a surprised “어?” is not a filler');
 assert.equal(result.alone,'어','a bare “어” answer survives');
 assert.deepEqual(result.legacy,['그랬군요.','저도 같은 마음이에요.','그렇군요ㅋㅋ','들켰네요 ㅎㅎ 조용히 해 주실 수 있죠?']);
 assert.deepEqual(result.shown,['스트레칭하면서 형들 기다리고 있어요.','걱정 마세요! 아직은 괜찮아요.'],'an old save shows the sentence without the filler');
 assert.deepEqual(errors,[]);await page.close();
 console.log('AI replies and old saves lose the filler before display, and “어?” or a bare “어” stays.');
}
(async()=>{
 const options={...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:fs.existsSync('/usr/bin/chromium')?{executablePath:'/usr/bin/chromium'}:{}),args:['--no-sandbox']};
 const browser=await chromium.launch(options);
 try{await cannedLinesHaveNoFiller(browser);await promptScopesTheGuide(browser);await repliesDropTheFiller(browser)}
 finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
