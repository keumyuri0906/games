const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const {chromium}=require('playwright');
// WISH2 keeps every kakao fix; WISH.html stays the untouched original.
const html=fs.readFileSync(path.join(__dirname,'..','WISH2.html'),'utf8');
const url='http://127.0.0.1:3268/WISH2.html';
const photosPath=html.match(/<script src="\.\/(assets\/wish-photos-[^"]+\.js)"/)[1];
const photos=fs.readFileSync(path.join(__dirname,'..',photosPath));
const photoUrl=new URL(photosPath,url).href;
const mockAssets=route=>route.request().url()===url?route.fulfill({body:html,contentType:'text/html; charset=utf-8'}):
 route.request().url()===photoUrl?route.fulfill({body:photos,contentType:'application/javascript; charset=utf-8'}):route.abort();

// The reported line: a sign-off in the last sentence used to fall through to the
// "기억해 둘게요" work-report fallback.
const rikuLine='매니저님도요! 새벽이라 벌써 날이 밝으려고 하네요. 우리 이따 봐요.';
const oldFallback=['아, 그렇군요.','알겠어요. 저도 기억해 둘게요.','더 있으면 편하게 말해 줘요.'];
const banned=/기억해\s*둘게요|더\s*있으면\s*편하게|그래서\s*어떻게\s*됐어요|어떤\s*뜻으로\s*물어본|뭐부터\s*얘기할지|확인해서\s*알려드릴게요/u;
// AI-written member lines of the everyday kind, each with what the reply must carry.
const everydayCases=[
 {text:rikuLine,want:/이따 봐요|그때 봐요|눈 좀 붙여/},
 {text:'오늘은 푹 쉬어요. 저도 이제 자려고요.',want:/이따 봐요|눈 좀 붙여|그때 봐요/},
 {text:'그럼 내일 봐요!',want:/내일 봐요|조심히|수고/},
 {text:'조심히 들어가세요. 저는 먼저 자요.',want:/조심히|눈 좀 붙여|이따 봐요/},
 {text:'잘 자요, 매니저님.',want:/이따 봐요|눈 좀 붙여|그때 봐요/},
 {text:'오늘 하루도 고생 많으셨어요. 저는 이만 들어갈게요.',want:/조심히|수고|내일/},
 {text:'좀 이따 봐요. 그때 얘기해요.',want:/그때 봐요|이따 봐요/},
 {text:'그때 봐요! 늦지 말아요.',want:/그때 봐요|이따 봐요/},
 {text:'매니저님도 푹 쉬세요.',want:/쉴게요|이따 봐요|푹 쉬/},
 {text:'다음에 또 봐요.',want:/그때 봐요|이따 봐요|수고/},
 {text:'이만 가볼게요. 오늘 정말 수고하셨어요.',want:/조심히|수고|내일/},
 {text:'굿나잇! 좋은 꿈 꾸세요.',want:/이따 봐요|눈 좀 붙여|그때 봐요/},
 {text:'그럼 이만. 좋은 밤 보내요.',want:/이따 봐요|눈 좀 붙여|그때 봐요/},
 {text:'저 이제 자러 갈게요. 안녕히 주무세요.',want:/이따 봐요|눈 좀 붙여|그때 봐요/},
 {text:'오늘 얘기 많이 했네요. 다음에 또 해요.',want:/그때 봐요|이따 봐요|수고/},
 {text:'좀 있다가 또 톡할게요.',want:/기다릴|톡|그때/},
 {text:'저녁 먹고 다시 연락드릴게요.',want:/드시고|천천히|기다/},
 {text:'고마워요, 매니저님.',want:/고마|별말씀/},
 {text:'감사해요. 덕분에 잘 끝났어요.',want:/고마|별말씀/},
 {text:'말해 주셔서 고마워요.',want:/고마|별말씀/},
 {text:'다행이에요. 걱정했는데.',want:/다행|놓이|괜찮/},
 {text:'든든해요. 매니저님이 있어서.',want:/든든|좋네요|편하게/},
 {text:'힘이 나요. 오늘도 화이팅이에요.',want:/힘이 나|화이팅|힘내/},
 {text:'오늘 매니저님 덕분에 웃었어요.',want:/고마|별말씀/},
 {text:'걱정하던 일이 잘 풀렸어요.',want:/다행|놓이|괜찮/},
 {text:'역시 매니저님이 최고예요.',want:/감사|부탁|힘내/},
 {text:'오늘 기분이 정말 좋아요.',want:/좋네요|힘|느껴/},
 {text:'왠지 오늘은 하루가 잘 풀리네요.',want:/좋네요|힘|느껴/},
 {text:'내일이 기대돼요.',want:/기대|잘 됐으면|무슨 일/},
 {text:'오늘은 왠지 좀 울적하네요.',want:/그런 날|바람|무슨 일/},
 {text:'오늘은 좀 슬픈 일이 있었어요.',want:/그런 날|바람|무슨 일/},
 {text:'괜히 마음이 무거운 날이에요.',want:/그런 날|바람|무슨 일/},
 {text:'요즘 잠을 잘 못 자요.',want:/피곤|잠|누워/},
 {text:'요즘 잠이 잘 안 와요.',want:/피곤|잠|누워/},
 {text:'제가 너무 예민한 걸까요?',want:/그럴 수|지쳤|무슨 일/},
 {text:'오늘 실수해서 속상해요.',want:/속상|실수|괜찮/},
 {text:'오늘 실수한 게 계속 생각나요.',want:/붙잡지|실수|괜찮/},
 {text:'오늘 하늘 진짜 예쁘네요.',want:/하늘|예쁘/},
 {text:'창밖에 노을이 엄청 예뻐요.',want:/하늘|예쁘/},
 {text:'오늘 해가 진 게 너무 예뻐서 사진 찍었어요.',want:/하늘|예쁘/},
 {text:'밖에 비가 와요. 우산 챙기셨어요?',want:/챙겼|안 챙겼|같이 쓸/},
 {text:'오늘 비가 와서 우산 챙겼어요.',want:/챙겼|촉촉|조심/},
 {text:'오늘 아침에 눈이 왔어요.',want:/눈/},
 {text:'아침에 일어나니까 눈이 와 있더라고요.',want:/눈/},
 {text:'오늘 날씨가 갑자기 추워졌어요.',want:/날씨|입고|감기/},
 {text:'벌써 12월이라니 신기해요.',want:/12월|올해/},
 {text:'날이 밝으려고 하네요. 벌써 새벽이에요.',want:/시간|빨리 가|쉬어요/},
 {text:'새벽인데 아직 안 주무세요?',want:/자려고|깨어|안 자요/},
 {text:'방금 라면 먹었어요. 역시 야식이 최고예요.',want:/야식|라면|양치/},
 {text:'간식 사 왔는데 같이 먹어요.',want:/같이 먹|사 왔|조금만/},
 {text:'간식으로 과자 먹었어요.',want:/간식|과자|같이/},
 {text:'커피 마시고 있는데 쌉쌀해서 좋네요.',want:/커피|한 잔|잠이/},
 {text:'오늘 처음으로 요리했어요.',want:/만들었|맛|먹여/},
 {text:'요즘 물을 자주 마시려고 해요.',want:/습관|마시|물병/},
 {text:'오늘 처음으로 혼자 밥 먹었어요.',want:/혼자|외로|같이/},
 {text:'오늘 저녁은 뭐 드세요?',want:/먹었|먹어|먹을까/},
 {text:'오늘 같이 밥 먹을 수 있어요?',want:/좋아요|어떻게|어디서|몇 시/},
 {text:'저 지금 드라마 보고 있어요.',want:/재밌|볼까|같이/},
 {text:'오늘 운동했어요. 팔이 후들거려요.',want:/운동|쉬어|스트레칭/},
 {text:'이제 퇴근하려고요.',want:/고생|쉬어|조심히/},
 {text:'오늘 촬영이 일찍 끝났어요.',want:/수고|쉬어|어땠/},
 {text:'연습 끝났어요. 오늘은 유난히 힘드네요.',want:/고생|쉬어|무리/},
 {text:'이번 주 연습은 다 끝났어요.',want:/수고|쉬어|어땠/},
 {text:'안무가 바뀌어서 조금 헷갈려요.',want:/안무|영상|연습실/},
 {text:'오늘 안무 연습을 많이 했어요.',want:/연습|익숙|쉬어/},
 {text:'오늘 녹음했는데 생각보다 잘 나왔어요.',want:/다행|듣고|곡/},
 {text:'오늘 촬영장 분위기가 좋았어요.',want:/좋았|수고|분위기/},
 {text:'내일 일정이 갑자기 바뀌었어요.',want:/바뀐 일정|몇 시|공유/},
 {text:'새 앨범 노래 계속 듣고 있어요.',want:/좋네요|들어|같이/},
 {text:'오늘 신곡 들었어요. 너무 좋아요.',want:/좋네요|들어|같이/},
 {text:'플레이리스트 추천해 주실래요?',want:/곡|추천|분위기/},
 {text:'요즘 플레이리스트를 새로 짰어요.',want:/곡|추천|듣고/},
 {text:'연습 영상 봤어요? 제 표정이 너무 웃겨요.',want:/봤어요|못 봤/},
 {text:'심심한데 얘기해요.',want:/심심|얘기|뭐 하고/},
 {text:'심심해서 이렇게 톡했어요.',want:/심심|얘기|뭐 하고/},
 {text:'문자보다 이렇게 얘기하니까 좋네요.',want:/편해|좋네요|길게/},
 {text:'문자로 얘기하니까 좀 어색하네요.',want:/편해|좋네요|길게/},
 {text:'이번 주말에 뭐 해요?',want:/주말|비어|쉬려고/},
 {text:'주말에는 아무 계획 없어요.',want:/주말|비어|쉬려고/},
 {text:'우리 다음 주에 한번 볼까요?',want:/봬요|몇 시|비어/},
 {text:'요즘 잘 지내세요?',want:/지내|바빴|그쪽/},
 {text:'별일 없으세요?',want:/지내|바빴|그쪽/},
 {text:'요즘 많이 바쁘세요?',want:/바빠|괜찮|그쪽/},
 {text:'오늘 하루 어떻게 보내셨어요?',want:/정신없|나쁘지|어땠/},
 {text:'요즘 뭐 하고 지내세요?',want:/일정|특별|바빴/},
 {text:'매니저님은 힘들 때 어떻게 해요?',want:/저는|멍하니|눈을 감/},
 {text:'매니저님은 힘들 때 어떻게 푸세요?',want:/저는|멍하니|눈을 감/},
 {text:'매니저님 알람은 몇 시예요?',want:/알람|시 반|몇 시/},
 {text:'매니저님도 아직 안 주무세요?',want:/자려고|깨어|안 자요/}
];
const placeholderLine='오늘은 그냥 아무 생각 없이 하루를 보냈어요.';

// The three everyday functions carry no DOM or game state, so V8 can run them alone.
function extract(name,stop){
 const start=html.indexOf(`function ${name}(`);
 assert.ok(start>0,`${name} is present in WISH2.html`);
 const end=html.indexOf(stop,start);
 assert.ok(end>start,`${name} ends before ${stop}`);
 return html.slice(start,end);
}
function v8Everyday(){
 const context={};
 vm.createContext(context);
 const source=extract('kakaoEverydayReplies','// Questions that ask about the manager')+
  extract('kakaoManagerQuestion','// Last resort after every topic rule')+
  extract('kakaoEverydayFallback','function kakaoNaturalReplies(')+
  '\nthis.everyday=kakaoEverydayReplies;this.manager=kakaoManagerQuestion;this.fallback=kakaoEverydayFallback;';
 vm.runInContext(source,context,{filename:'WISH2-everyday.js'});
 const bye=context.everyday(rikuLine,true);
 assert.deepEqual([...bye],['네, 이따 봐요!','얼른 눈 좀 붙여요.','네, 그때 봐요!'],'the reported sign-off gets the farewell lines in plain V8');
 assert.ok(context.everyday('고마워요, 매니저님.',true).includes('별말씀을요, 저도 고마워요.'));
 assert.deepEqual([...context.everyday(rikuLine,false)],[],'group and staff rooms keep their own rules');
 assert.deepEqual([...context.manager('매니저님은 힘들 때 어떻게 해요?')],['저는 그럴 때 잠깐 눈을 감아요.','그냥 멍하니 쉬는 편이에요.','그쪽은 어떻게 풀어요?']);
 const fallback=context.fallback(placeholderLine);
 assert.ok(fallback.length>=2);
 assert.ok(!fallback.some(line=>oldFallback.includes(line)),'the old report fallback is gone');
 console.log('V8: the everyday, manager-question and fallback functions run without a page and answer the reported line.');
}
async function setup(browser){
 const page=await browser.newPage({viewport:{width:393,height:852},isMobile:true,hasTouch:true});
 const errors=[];page.on('pageerror',error=>errors.push(error.message));
 await page.route('**/*',mockAssets);
 await page.goto(url);await page.locator('#playerNameInput').fill('루아');await page.locator('#playerNameInput').press('Enter');
 await page.locator('[data-ios="unlock"]').tap();for(let i=0;i<4;i++)await page.locator('[data-ios="pin-digit"][data-digit="0"]').tap();
 return {page,errors};
}
async function everydaySuggestions(browser){
 const {page,errors}=await setup(browser);
 const rows=await page.evaluate(list=>{
  s=initial();s.playerName='루아';s.met=true;s.mode='manual';s.day=4;s.min=600;s.events=[];s.notifs=[];s.settings.notifications=false;
  return list.map(text=>({text,replies:kakaoQuickReplies('riku',[{from:'riku',text,t:'04:46',day:4}])}));
 },everydayCases.map(item=>item.text));
 const bare=text=>String(text).replace(/[.!?~…\s]/gu,'');
 const problems=[];
 rows.forEach((row,index)=>{
  const {want}=everydayCases[index];
  if(!Array.isArray(row.replies)||row.replies.length<2)problems.push(`too few suggestions: ${row.text} -> ${row.replies.join(' / ')}`);
  if(row.replies.some(reply=>String(reply).length>42))problems.push(`suggestion too long: ${row.text}`);
  if(row.replies.some(reply=>banned.test(reply)))problems.push(`work-report fallback: ${row.text} -> ${row.replies.join(' / ')}`);
  if(row.replies.some(reply=>bare(reply)===bare(row.text)))problems.push(`suggestion repeats the member: ${row.text}`);
  if(Array.isArray(want)===false&&want&&!want.test(row.replies.join(' ')))problems.push(`off-topic answer: ${row.text} -> ${row.replies.join(' / ')}`);
 });
 assert.deepEqual(problems,[],problems.slice(0,8).join('\n'));
 // An unknown everyday statement still ends on a conversational line, not a memo note.
 const unknown=await page.evaluate(text=>kakaoQuickReplies('riku',[{from:'riku',text,t:'04:46',day:4}]),placeholderLine);
 assert.ok(unknown.length>=2,'an unmatched statement still gets suggestions');
 assert.ok(!unknown.some(line=>banned.test(line)),'the unmatched statement keeps the old fallback away');
 assert.deepEqual(errors,[]);
 await page.close();
 console.log(`${rows.length} everyday messages get at least two on-topic suggestions, never the old report fallback.`);
}
async function screenshotScenario(browser){
 const {page,errors}=await setup(browser);
 await page.evaluate(line=>{
  s=initial();s.playerName='루아';s.met=true;s.mode='manual';s.day=4;s.min=600;s.events=[];s.notifs=[];s.settings.notifications=false;
  s.afterhoursFlow={version:2,steps:[],closed:true,arrived:99,posted:0,seen:0,opened:true,nextAt:0,lens:0,publicMoves:{},history:[]};
  s.rel.riku.storyArc=null;
  s.chats.riku=[{from:'me',text:'오늘은 푹 쉬어요.',t:'04:44',day:4},{from:'riku',text:line,t:'04:46',day:4}];
  app='kakao';view='chat';selected='riku';render();
 },rikuLine);
 await page.waitForTimeout(300);
 await page.evaluate(()=>document.querySelectorAll('.toast').forEach(element=>element.remove()));
 const reply=page.locator('.choices .choice');
 const labels=await reply.allTextContents();
 assert.ok(labels.length>=2,`the chat shows the suggested replies (${labels.join(' / ')})`);
 assert.ok(labels.some(label=>label===oldFallback[1])===false,'the work-report line is gone from the chat');
 assert.match(labels.join(' '),/이따 봐요|그때 봐요|눈 좀 붙여/u);
 const target=path.join(require('node:os').tmpdir(),'wish-test','kakao-riku-farewell.png');
 fs.mkdirSync(path.dirname(target),{recursive:true});
 await page.screenshot({path:target,fullPage:false});
 await page.locator('.choices').screenshot({path:target.replace(/\.png$/u,'-choices.png')});
 assert.deepEqual(errors,[]);
 await page.close();
 console.log(`The riku 04:46 chat shows: ${labels.join(' / ')} (screenshot: ${target}).`);
}
(async()=>{
 v8Everyday();
 const options={...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:fs.existsSync('/usr/bin/chromium')?{executablePath:'/usr/bin/chromium'}:{}),args:['--no-sandbox']};
 const browser=await chromium.launch(options);
 try{await everydaySuggestions(browser);await screenshotScenario(browser)}
 finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
