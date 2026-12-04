const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
// Every canned member line must keep one register and get on-topic suggested replies.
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
// A fixed table of every line a member can send to the player.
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
 each('ahVoice',ahVoice);
 each('comebackCast',comebackCast);
 each('memberMealReplies',memberMealReplies);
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
const banned=/링크\s*보내려는|영상\s*소리\s*너무\s*커서\s*아무\s*말|목소리는\s*여기저기|처음부터\s*끝까지\s*들었으면|매니저님(?:에게|한테)[^.!?\n]{0,12}비밀/u;
const pronoun=/(?:^|[^가-힣])(?:네가|니가|너는|너를|너한테|너랑|너도|너의)(?=$|[^가-힣])/u;
const firstPerson=/(?:^|[^가-힣])(?:나는|내가|나한테|나랑)(?=$|[^가-힣])/u;
const polite=/(?:어요|아요|예요|이에요|에요|습니다|세요|죠|네요|니다|까요|니까|[가-힣]게요|[가-힣]래요|[가-힣]지요|[가-힣]군요)[.!?~\s]*$/u;
async function cannedDialogue(browser){
 const {page,errors}=await setup(browser);
 const result=await page.evaluate(`(()=>{
  s=initial();s.playerName='루아';s.met=true;s.mode='manual';s.day=4;s.min=600;s.events=[];s.notifs=[];s.settings.notifications=false;
  return ${collectSource};
 })()`);
 const lines=JSON.parse(result);
 assert.ok(lines.length>700,`the canned table was found (${lines.length} lines)`);
 const problems=[];
 for(const line of lines){
  if(banned.test(line.text))problems.push(`broken phrase: ${line.text}`);
  if(pronoun.test(line.text))problems.push(`plain pronoun in speech: ${line.text}`);
  if(firstPerson.test(line.text)&&polite.test(line.text))problems.push(`mixed register: ${line.text}`);
 }
 assert.deepEqual(problems,[],problems.slice(0,5).join('\n'));
 assert.deepEqual(errors,[]);await page.close();
 console.log(`${lines.length} canned member lines keep a single polite register with no broken phrases.`);
}
async function suggestedRepliesForCanned(browser){
 const {page,errors}=await setup(browser);
 const rows=await page.evaluate(`(()=>{
  s=initial();s.playerName='루아';s.met=true;s.mode='manual';s.day=4;s.min=600;s.events=[];s.notifs=[];s.settings.notifications=false;
  const lines=JSON.parse(${collectSource});
  return JSON.stringify(lines.map(line=>{
   const id=Object.hasOwn(memberMessages,line.owner)?line.owner:'sion';
   return {...line,id,replies:kakaoQuickReplies(id,[{from:id,text:line.text,t:'10:00',day:4}])};
  }));
 })()`);
 const musicReplies=['좋아하는 곡이에요? 제목 알려 줘요.','저도 한번 들어 볼게요.','다음에 같이 들어요.'];
 const foodReplies=['먹고 싶은 거 있어요?','식사할 시간부터 확인할게요.','이따 식사할 때 연락 주세요.'];
 const musicWords=/노래|음악|멜로디|앨범|플레이리스트|스밍|신곡|수록곡|타이틀곡|(?:^|[^가-힣])곡(?=$|[^가-힣])/u;
 const meeting=/(?:편의점|카페|연습실|공원|입구|정문|역|집\s*앞)에서\s*(?:봐|만나)|(?:밥|저녁|점심)\s*먹고\s*(?:봐|보자|만나)|뵐게요|천천히\s*와/u;
 const meetingReply=/뵐게요|늦지 않게|거기서 만나요|그날 봐요|어디서 볼까요|몇 시쯤/u;
 const problems=[];
 for(const row of JSON.parse(rows)){
  const replies=row.replies;
  if(!Array.isArray(replies)||replies.length<2)problems.push(`too few suggestions: ${row.text}`);
  if(replies.some(reply=>String(reply).length>42))problems.push(`suggestion too long: ${row.text}`);
  if(replies.some(reply=>reply===row.text))problems.push(`suggestion repeats the member: ${row.text}`);
  if(replies.some(reply=>musicReplies.includes(reply))&&!musicWords.test(row.text))problems.push(`music suggestion for ${row.text}`);
  if(replies.some(reply=>foodReplies.includes(reply))&&meeting.test(row.text))problems.push(`food suggestion for a meeting: ${row.text}`);
  if(meeting.test(row.text)&&!replies.some(reply=>meetingReply.test(reply)))problems.push(`meeting not answered: ${row.text} -> ${replies.join(' / ')}`);
 }
 assert.deepEqual(problems,[],problems.slice(0,6).join('\n'));
 assert.deepEqual(errors,[]);await page.close();
 console.log('Every canned member line gets at least two on-topic suggestions, never a mismatched one.');
}
async function screenshotCases(browser){
 const {page,errors}=await setup(browser);
 const result=await page.evaluate(()=>{
  s=initial();s.playerName='루아';s.met=true;s.mode='manual';s.day=4;s.min=600;s.events=[];s.notifs=[];s.settings.notifications=false;
  const ask=(id,text)=>kakaoQuickReplies(id,[{from:id,text,t:'11:23',day:4}]);
  return {
   place:ask('yushi','연습실 뒤 편의점에서 봐요. 천천히 와요.'),
   dinner:ask('yushi','영상 소리가 너무 커서 말을 못 했어요. 저녁 먹고 잠깐 걸을래요?'),
   heard:ask('riku','사람들은 목소리만 잘라서 듣는데, 제 말은 끝까지 들어 주셨으면 했어요.'),
   confirmed:ask('sion','저녁 먹고 거기서 봐요. 천천히 와도 돼요.'),
   rice:ask('sion','밥 먹고 보자')
  };
 });
 for(const [key,replies] of Object.entries(result)){
  assert.notDeepEqual(replies,['먹고 싶은 거 있어요?','식사할 시간부터 확인할게요.','이따 식사할 때 연락 주세요.'],`${key} is not read as a meal question`);
 }
 assert.match(result.place.join(' '),/뵐게요|거기서 만나요/u);
 assert.match(result.dinner.join(' '),/볼까요|좋아요/u);
 assert.ok(!result.heard.some(reply=>/곡|노래|음악/u.test(reply)),'a plain "들었으면" line is not treated as music');
 assert.match(result.heard.join(' '),/들/u);
 assert.match(result.confirmed.join(' '),/뵐게요|거기서 만나요/u);
 assert.match(result.rice.join(' '),/뵐게요|거기서 만나요/u);
 assert.deepEqual(errors,[]);await page.close();
 console.log('A confirmed place or a "먹고 걸을래요" line gets meeting answers, and hearing is not music.');
}
async function rejectedSpeech(browser){
 const {page,errors}=await setup(browser);
 const result=await page.evaluate(()=>{
  s=initial();s.playerName='루아';s.met=true;s.mode='manual';s.day=4;s.min=600;
  return {
   mixed:validateCharacter('나는 그 뒤로도 종종 생각났어요.','sion','kakao',''),
   secret:validateCharacter('매니저님한테는 비밀로 해 주세요.','riku','kakao',''),
   ok:validateCharacter('저도 같은 마음이에요.','sion','kakao','')
  };
 });
 assert.match(result.mixed,/반말/u);
 assert.match(result.secret,/모순/u);
 assert.equal(result.ok,'');
 assert.deepEqual(errors,[]);await page.close();
 console.log('Mixed register and "keep it secret from the manager" are rejected before display.');
}
(async()=>{
 const options={...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:fs.existsSync('/usr/bin/chromium')?{executablePath:'/usr/bin/chromium'}:{}),args:['--no-sandbox']};
 const browser=await chromium.launch(options);
 try{await cannedDialogue(browser);await suggestedRepliesForCanned(browser);await screenshotCases(browser);await rejectedSpeech(browser)}
 finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
