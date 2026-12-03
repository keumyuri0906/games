const assert=require('node:assert/strict');
const fs=require('node:fs');
const {chromium}=require('playwright');
const html=fs.readFileSync(require('node:path').join(__dirname,'..','WISH.html'),'utf8');
const url='http://127.0.0.1:3225/WISH.html';
const photosPath=html.match(/<script src="\.\/(assets\/wish-photos-[^"]+\.js)"/)[1];
const photos=fs.readFileSync(require('node:path').join(__dirname,'..',photosPath));
const photoUrl=new URL(photosPath,url).href;
const mockAssets=route=>route.request().url()===url?route.fulfill({body:html,contentType:'text/html; charset=utf-8'}):
 route.request().url()===photoUrl?route.fulfill({body:photos,contentType:'application/javascript; charset=utf-8'}):route.abort();
async function setup(browser,width){
 const page=await browser.newPage({viewport:{width,height:852},isMobile:true,hasTouch:true});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',mockAssets);
 await page.goto(url);await page.locator('#playerNameInput').fill('루아');await page.locator('#playerNameInput').press('Enter');
 await page.locator('[data-ios="unlock"]').tap();for(let i=0;i<4;i++)await page.locator('[data-ios="pin-digit"][data-digit="0"]').tap();
 return {page,errors};
}
async function offline(browser,width){
 const {page,errors}=await setup(browser,width);
 const result=await page.evaluate(()=>{
  s=initial();s.playerName='루아';s.met=true;s.mode='manual';s.flags.richDay=1;s.settings.notifications=false;cloudToken='';cloudReady=false;s.events=[];s.notifs=[];
  s.ig=[{id:'ig-own',mine:true,text:'내 인스타 글',comments:[]}];s.bubble=[{id:'sion',kind:'artist',text:'멤버 버블'}];
  const otherApps=JSON.stringify([s.ig[0],s.bubble[0]]);go('x');
  const seen=[];
  for(let i=0;i<35;i++){
   for(const p of s.posts.filter(xIsAutomaticFanPost))
    if(!seen.some(row=>row.id===p.id))seen.push({id:p.id,day:p.day,by:p.by,handle:p.handle,text:p.text,voice:xFanPersona(p).voice,key:xPostFingerprint(p.text)});
   advance(1440,false);go('x');
  }
  const profiles=xFanPersonas.map(p=>({id:p.id,name:p.name,voice:p.voice,samples:xFanPersonaSamples(p)}));
  const topicChecks=xFanTopics.map((row,day)=>row.map((text,index)=>({text,handle:xFanAccounts[xDailyFanAuthors[day][index]][1]})));
  const unknown1={by:'같은 이름',handle:'other_a'},unknown2={by:'같은 이름',handle:'other_b'};
  const unknown={same:xFanPersona(unknown1).voice===xFanPersona({...unknown1}).voice,differentId:xFanIdentity(unknown1)!==xFanIdentity(unknown2),differentVoice:xFanPersona(unknown1).voice!==xFanPersona(unknown2).voice};
  const issue={member:'유우시',status:'온라인 목격담에 대한 반응'};
  const exampleIssue=['wish_log','star_collect','wish_today','wish_optimist','justwatched_'].map(handle=>({handle,lines:xFanIssueCandidates(issue,{handle},3)}));
  const historyLength=(s.xFanRecentTextKeys||[]).length;
  const historyBefore=s.xFanRecentTextKeys;
  s.xFanRecentTextKeys=[...xExtraFanTopics,...xFanPersonas.flatMap(xFanPersonaSamples),...xFanTopics.flat()].map(xPostFingerprint).filter(Boolean);
  const liveKeys=xFanUsedTextKeys(s.posts),fallback=xPickUnusedFanText(['아 잠깐 뒤에 뭐야'],liveKeys,5,{by:'방금봄',handle:'justwatched_'});
  const recycling=!!fallback&&!s.posts.some(p=>xPostFingerprint(p.text)===xPostFingerprint(fallback));
  s.xFanRecentTextKeys=historyBefore;
  const fingerprints=[xPostFingerprint('ㅋㅋㅋㅋ'),xPostFingerprint('아 잠깐 뒤에 뭐야')];
  const persisted=s.posts.filter(p=>xIsAutomaticFanPost(p)).map(p=>({id:p.id,text:p.text,handle:p.handle}));save();
  return {profiles,seen,topicChecks,unknown,exampleIssue,otherApps,otherAppsAfter:JSON.stringify([s.ig.find(p=>p.id==='ig-own'),s.bubble.find(p=>p.text==='멤버 버블')]),historyLength,recycling,fingerprints,persisted};
 });
 assert.equal(result.profiles.length,13);assert.equal(new Set(result.profiles.map(p=>p.id)).size,13);assert.equal(new Set(result.profiles.map(p=>p.voice)).size,13);
 const accounts=new Map(result.profiles.map(p=>[p.id,p]));
 for(const p of result.seen){const expected=accounts.get(p.handle);assert.ok(expected,JSON.stringify(p));assert.equal(p.by,expected.name);assert.equal(p.voice,expected.voice);}
 assert.ok(new Set(result.seen.map(p=>p.handle)).size>=12);
 const fingerprints=result.seen.map(p=>p.key).filter(Boolean);assert.equal(new Set(fingerprints).size,fingerprints.length);assert.ok(result.historyLength<=240);assert.equal(result.recycling,true);assert.equal(result.fingerprints[0],'');assert.ok(result.fingerprints[1]);
 for(const id of ['wish_log','star_collect','wish_today']){
  const profile=accounts.get(id),posts=result.seen.filter(p=>p.handle===id);
  assert.ok(posts.length>=20,`${id} count ${posts.length}`);
  assert.ok(posts.filter(p=>p.day>8&&profile.samples.includes(p.text)).length>=18,`${id} drifts away from its authored voice`);
 }
 assert.ok(result.seen.filter(p=>p.handle==='wish_optimist').some(p=>accounts.get('wish_optimist').samples.includes(p.text)));
 assert.ok(result.seen.filter(p=>p.handle==='justwatched_').some(p=>accounts.get('justwatched_').samples.includes(p.text)));
 assert.deepEqual(result.unknown,{same:true,differentId:true,differentVoice:true});
 assert.ok(new Set(result.exampleIssue.map(item=>item.lines[0])).size>=4);
 assert.equal(result.otherApps,result.otherAppsAfter);
 await page.reload();await page.waitForFunction(()=>typeof xFanPersona==='function');
 const stored=await page.evaluate(()=>s.posts.filter(p=>xIsAutomaticFanPost(p)).map(p=>({id:p.id,text:p.text,handle:p.handle})));
 assert.deepEqual(stored,result.persisted);assert.deepEqual(errors,[]);await page.close();
 console.log(`${width}px: 13 stable accounts, distinct voices and authored fallback posts, public issue variation, isolation and reload passed.`);
}
async function generation(browser){
 const {page,errors}=await setup(browser,393);
 const result=await page.evaluate(async()=>{
  s=initial();s.playerName='루아';s.met=true;s.mode='manual';s.flags.richDay=s.day;s.flags.xFanVoiceV2=true;
  cloudToken='test';cloudReady=true;cloudFlush=async()=>{};
  s.profile.x={...s.profile.x,private:true};
  const base={t:'12:00',likes:0,reposts:0,comments:[],mine:false};
  s.posts=[
   {...base,id:'history-a',by:'위시로그',handle:'wish_log',text:'원문 어디에 올라왔는지 찾는 중'},
   {...base,id:'history-b',by:'별모으는중',handle:'star_collect',text:'포카 바인더 속지를 다시 샀어'},
   {...base,id:'history-c',by:'오늘도위시',handle:'wish_today',text:'아니 이걸 왜 이제 알려줘'},
   {...base,id:'secret',by:'위시로그',handle:'wish_log',privateMember:'sion',text:'MEMBER_SECRET'},
   {...base,id:'mine',by:'루아',handle:'lua',mine:true,text:'PLAYER_PRIVATE'}
  ];
  const before=JSON.stringify(s.posts),calls=[];
  gemRequest=async(path,key,body)=>{
   const input=JSON.parse(body.contents[0].parts[0].text);calls.push({system:body.systemInstruction.parts[0].text,input});
   return {candidates:[{content:{parts:[{text:JSON.stringify(input.drafts.map((d,i)=>({id:d.id,text:['원본은 어디 올라온 거야','속지 크기 다시 확인해봐야겠다','아니 진짜 이게 뭐야'][i]})))}]}}]};
  };
  const drafts=[{...base,id:'x-fan-11-0',by:'위시로그',handle:'wish_log',text:'이 글의 원문이 궁금해'},
   {...base,id:'x-fan-11-1',by:'별모으는중',handle:'star_collect',text:'새로 산 속지 크기 확인'},
   {...base,id:'x-fan-11-2',by:'오늘도위시',handle:'wish_today',text:'이 상황이 말이 되냐고'}];
  await generateFanPosts(drafts,s.day);
  const published=drafts.map(d=>s.posts.find(p=>p.id===d.id));
  const old=s.posts.filter(p=>p.id.startsWith('history-')||p.id==='secret'||p.id==='mine');
  return {calls,published,old,before,unknown:[xFanPersona({by:'낯선팬',handle:'user_111'}).voice,xFanPersona({by:'낯선팬',handle:'user_999'}).voice]};
 });
 const drafts=result.calls[0].input.drafts;
 assert.equal(drafts.length,3);assert.equal(new Set(drafts.map(d=>d.author.voice)).size,3);
 assert.deepEqual(drafts.map(d=>d.author.handle),['wish_log','star_collect','wish_today']);
 assert.deepEqual(drafts.map(d=>d.author.recent),[['원문 어디에 올라왔는지 찾는 중'],['포카 바인더 속지를 다시 샀어'],['아니 이걸 왜 이제 알려줘']]);
 assert.ok(!JSON.stringify(result.calls[0].input).includes('MEMBER_SECRET')&&!JSON.stringify(result.calls[0].input).includes('PLAYER_PRIVATE'));
 assert.ok(result.calls[0].system.includes('author.voice')&&result.calls[0].system.includes('author.examples'));
 assert.ok(drafts.every(d=>d.author.examples.length>=2));
 assert.deepEqual(result.published.map(p=>p.text),['원본은 어디 올라온 거야','속지 크기 다시 확인해봐야겠다','아니 진짜 이게 뭐야']);
 assert.deepEqual(result.old,JSON.parse(result.before));assert.equal(result.unknown[0],result.unknown[1]);assert.deepEqual(errors,[]);
 await page.close();console.log('AI posts receive the actual author-specific voice and public history, without player/private leaks or old-post rewrites.');
}
async function replies(browser){
 const {page,errors}=await setup(browser,393);
 const result=await page.evaluate(async()=>{
  s=initial();s.playerName='루아';s.met=true;s.mode='manual';s.flags.richDay=s.day;s.flags.xFanVoiceV2=true;cloudToken='test';cloudReady=true;cloudFlush=async()=>{};
  const base={t:'12:00',day:1,likes:0,reposts:0,comments:[],mine:false};
  const post={...base,id:'topic',by:'위시로그',handle:'wish_log',text:'이 팬덤 얘기 원문은 어디야',comments:[
   {by:'별모으는중',handle:'star_collect',mine:false,text:'그 얘기 나도 봤어'},
   {by:'옆자리',handle:'beside_wish',mine:false,text:'그건 다른 얘기잖아'},
   {by:'루아',mine:true,text:'왜 팬덤끼리 싸워?'}]};
  s.posts=[post,{...base,id:'saved-star',by:'별모으는중',handle:'star_collect',text:'교환 글 올리기 전에 다시 확인 중'},
   {...base,id:'older-thread',by:'팬',handle:'random_fan',text:'예전 공개 글',comments:[{by:'옆자리',handle:'beside_wish',mine:false,text:'지난번에도 그 얘긴 다르다고 했잖아'}]},
   {...base,id:'secret',by:'방금봄',handle:'justwatched_',privateMember:'sion',text:'PRIVATE_MEMBER_SENTINEL',comments:[{by:'옆자리',handle:'beside_wish',mine:false,text:'PRIVATE_COMMENT_SENTINEL'}]}];
  const calls=[];let batch=0;
  gemRequest=async(path,key,body)=>{
   const input=JSON.parse(body.contents[0].parts[0].text);calls.push({input,system:body.systemInstruction.parts[0].text});
   const roster=input.fanAccounts,n=batch++,others=roster.filter(a=>a.handle!=='wish_log');
   return {candidates:[{content:{parts:[{text:JSON.stringify({replies:Array.from({length:10},(_,i)=>({by:roster[i%roster.length].by,text:'반응 '+n+' '+i+' 각자 다른 이야기',replyTo:i===1?0:null})),
    quotes:n===0?[{by:'위시로그',text:'다른 말이지만 원작성자'},
     {by:others[0].by,text:'그 얘긴 처음 듣는데'}, {by:others[0].by,text:'그 얘긴 처음 듣는데'},
     {by:others[1].by,text:'다르게 들렸을 수도 있지'}]:[]})}]}}]};
  };
  await xGenerateReplies(post.id);
  const generated=post.comments.slice(3),quotes=s.posts.filter(p=>p.quote?.postId===post.id);
  const cast1=calls[0].input.fanAccounts,cast2=calls[1].input.fanAccounts;
  const targetCast=xFanReplyCast(post,xPlayerAliases(post),0,{member:'유우시'});
  const knownQuote=quotes[0];
  const displayedQuoteBy=xDisplayAuthor(knownQuote,xPlayerAliases(post));
  const expectedHandle=cast1.find(p=>p.by===displayedQuoteBy)?.handle;
  const sourceOld={id:'old',by:'낯선사람',handle:'user_1188',text:'예전 게시물',comments:[],mine:false};
  const castOld=xFanReplyCast(sourceOld,xPlayerAliases(sourceOld),0);
  const oldReply=xGeneratedFanContent({by:'낯선사람',text:'다시 한마디'},xPlayerAliases(sourceOld),castOld);
  const oldVoice=xFanPersona(sourceOld).voice,newVoice=xFanPersona(oldReply).voice;
  const redundant=xRedundantSavedQuote({mine:false,xAutoQuote:true,by:'다른사람',handle:'wish_today',text:'같은 본문',quote:{postId:'gone',text:'같은 본문'}});
  const unknownA=xGeneratedFanContent({by:'새로온팬',text:'첫 번째 말'},xPlayerAliases(post));
  const unknownB=xGeneratedFanContent({by:'새로온팬',text:'두 번째 말'},xPlayerAliases(post));
  const unknownStable=unknownA.handle===unknownB.handle&&xFanPersona(unknownA).voice===xFanPersona(unknownB).voice;
  s.posts.push({...base,id:'official-thread',official:true,by:'공식',text:'공식 글',comments:[{by:'오래본팬',handle:'user_258',mine:false,text:'예전 답글'}]});
  s.posts.push({...base,id:'private-thread',privateMember:'sion',by:'비공개',text:'비공개',comments:[{by:'비밀팬',handle:'private_x',mine:false,text:'비공개 댓글'}]});
  const priorOfficial=xGeneratedFanContent({by:'오래본팬',text:'또 왔어'},xPlayerAliases(post));
  const priorPrivate=xGeneratedFanContent({by:'비밀팬',text:'안녕'},xPlayerAliases(post));
  s.playerName='위시로그';s.profile.x={...s.profile.x,handle:'wish_log'};
  const aliasSet=xPlayerAliases(post),aliasCast=xFanReplyCast({...post,mine:true},aliasSet,0);
  const rejected=xGeneratedFanContent({by:'위시로그',text:'내 닉으로 쓰지마'},aliasSet,aliasCast);
  return {calls,generated,quotes,cast1,cast2,targetCast,expectedHandle,displayNames:xFanNicknames,oldReply,oldVoice,newVoice,redundant,unknownStable,priorOfficial,priorPrivate,aliasCast,rejected};
 });
 assert.equal(result.generated.length,20);assert.equal(result.quotes.length,2);
 assert.ok(result.quotes.every(q=>q.xAutoQuote));assert.equal(result.quotes[0].handle,result.expectedHandle);
 assert.notEqual(result.quotes[0].by,'위시로그');assert.equal(new Set(result.quotes.map(q=>q.text)).size,2);
 assert.equal(result.generated[0].replyTo,2);assert.equal(result.generated[1].replyTo,3);
 assert.ok(result.generated.some(c=>c.handle==='star_collect'));
 assert.ok(result.cast1.some(a=>a.by===result.displayNames.wish_log&&a.handle==='wish_log'));
 assert.ok(result.cast1.some(a=>a.by===result.displayNames.star_collect&&a.handle==='star_collect'));
 assert.ok(new Set(result.cast1.map(a=>a.voice)).size>=9);
 assert.ok(result.targetCast.filter(a=>a.supporterOf==='유우시').length>=3);
 const first=new Map(result.cast1.map(a=>[a.by,a.voice]));
 for(const a of result.cast2)if(first.has(a.by))assert.equal(a.voice,first.get(a.by));
 assert.ok(!JSON.stringify(result.cast1).includes('PRIVATE_MEMBER_SENTINEL')&&!JSON.stringify(result.cast1).includes('PRIVATE_COMMENT_SENTINEL'));
 assert.ok(result.cast1.find(a=>a.handle==='beside_wish').recent.includes('지난번에도 그 얘긴 다르다고 했잖아'));assert.equal(result.unknownStable,true);
 assert.equal(result.priorOfficial.handle,'user_258');assert.notEqual(result.priorPrivate.handle,'private_x');
 assert.ok(result.calls[0].system.includes('fanAccounts')&&result.calls[0].system.includes('같은 계정이 다시 말하면'));
 assert.equal(result.oldReply.handle,'user_1188');assert.equal(result.oldVoice,result.newVoice);assert.equal(result.redundant,true);
 assert.ok(result.aliasCast.every(a=>a.by!=='위시로그'&&a.handle!=='wish_log'));assert.equal(result.rejected,null);
 assert.deepEqual(errors,[]);await page.close();
 console.log('AI replies and quotes keep each recurring account’s voice and handle, protect player aliases and reject copied/self quotes.');
}
(async()=>{const browser=await chromium.launch({...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:fs.existsSync('/usr/bin/chromium')?{executablePath:'/usr/bin/chromium'}:{}),args:['--no-sandbox']});try{for(const w of [320,393])await offline(browser,w);await generation(browser);await replies(browser);}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1});
