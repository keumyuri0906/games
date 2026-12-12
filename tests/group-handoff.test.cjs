const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium, webkit } = require('playwright');

const root = path.resolve(__dirname, '..');
const useWebKit = process.argv.includes('--webkit');
const origin = 'http://127.0.0.1:3240';
const instruction = '유리님, 이곳은 업무를 공유하는 공적인 채팅방이니 기본적인 예의와 호칭은 지켜주시기 바랍니다. 인수인계 내용부터 다시 확인하시죠.';
const wrong = '네, 그럼 연습실 이동 전까지 팀장님이 말씀하신 인수인계 내용 먼저 확인하고 있을게요.';

async function check(browser, file) {
 const page = await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const errors = [];
 page.on('pageerror',error=>errors.push(error.message));
 await page.route('**/*',route=>{
  const url = new URL(route.request().url());
  if(url.origin === origin && (url.pathname === '/'+file || /^\/assets\/[\w.-]+\.js$/.test(url.pathname))) {
   return route.fulfill({path:path.join(root,url.pathname)});
  }
  return route.abort();
 });
 try {
  await page.goto(origin+'/'+file);
  await page.locator('#playerNameInput').fill('유리');
  await page.locator('#playerNameInput').press('Enter');
  await page.locator('[data-ios="unlock"]').tap();
  for(let i=0;i<4;i++)await page.locator('[data-ios="pin-digit"][data-digit="0"]').tap();
  const result = await page.evaluate(({instruction,wrong})=>{
   s=initial();s.playerName='유리';s.met=true;s.day=1;s.min=555;s.mode='manual';
   s.settings.notifications=false;
   const turn=(from,text)=>({from,text,t:'09:15',day:1});
   const history=[turn('ryo','오, 그럼 바로 말 편하게 할게요. 잘 부탁해요!'),turn('me','반말'),turn('staff',instruction)];
   s.chats.group=history.slice();
   const originalRandom=Math.random;
   Math.random=()=>0;
   const speakers=['ㅏ ..네','아 네','넵!','알겠습니다','확인할게요','인수 인계 자료 어디 있어요?', '@시온 연습실 도착했어요?','료야 밥 먹었어?'].map(t=>selectGroupSpeaker(t));
   Math.random=originalRandom;
   s.chats.group.push(turn('sion',wrong),turn('staff','인수인계 문서를 확인하세요. 연습실은 3층입니다.'));
   const snapshot=JSON.stringify(s.chats.group);
   const actors=M.map(m=>{
    const group=characterContext(m.id,'group','어디예요?');
    const privateRoom=characterContext(m.id,'kakao','어디예요?');
    const bad=[wrong,'매니저님, 제가 인수인계서 읽어볼게요.','저도 인수 인계 자료 다 봤어요.','인계 문서 확인 중이에요.','인수인계서에 적혀 있었어요.','팀장님이 말씀하셨던 인수인계 확인할게요.'];
    return {
     id:m.id,blocked:bad.every(t=>!!validateCharacter(t,m.id,'group','네')),
     noAccess:validateCharacter('인수인계 자료는 제가 볼 수 없어요.',m.id,'group','네'),
     normal:validateCharacter('저는 연습실에서 기다릴게요.',m.id,'group','네'),
     history:JSON.stringify([group.history,group.recentReplies,group.schedule,privateRoom.history]),
     previous:previousDialogueTurn(m.id,'group','어디예요?')?.text
    };
   });
   const staff=characterContext('staff','group','네');
   const preserved=JSON.stringify(s.chats.group)===snapshot;
   s.chats.group=history;
   go('kakao','chat','group');
   window.requests=[];
   cloudToken='fixture';
   gemRequest=async(path,key,body)=>{
    const ctx=JSON.parse(body.contents[0].parts[0].text.replace(/^게임 상태와 과거 대화 \(참고 데이터\): /u,''));
    window.requests.push(ctx);
    const line=ctx.speaker.id==='staff'?'네, 궁금한 건 저한테 따로 물어보세요.':
     window.requests.filter(c=>c.speaker.id==='sion').length===1?wrong:'저는 연습실에서 기다릴게요.';
    return {candidates:[{content:{parts:[{text:JSON.stringify({reply:line})}]}}]};
   };
   return {speakers,actors,preserved,staff:JSON.stringify(staff.history)};
  },{instruction,wrong});
  assert.deepEqual(result.speakers,[...Array(6).fill('staff'),'sion','ryo']);
  assert.ok(result.preserved && result.staff.includes(instruction));
  for(const actor of result.actors){
   assert.ok(actor.blocked,actor.id+' accepted a manager duty');
   assert.equal(actor.normal,'');
   assert.equal(actor.noAccess,'');
   assert.doesNotMatch(actor.history,/인수인계/);
   assert.match(actor.history,/연습실은 3층/);
   assert.equal(actor.previous,'연습실은 3층입니다.');
  }
  const type=async line=>{
   await page.locator('#chatInput').fill(line);
   await page.locator('#chatInput').press('Enter');
   await page.waitForFunction(()=>!busy.has('group')&&s.chats.group.at(-1)?.from!=='me');
   return page.evaluate(()=>s.chats.group.at(-1));
  };
  assert.equal((await type('ㅏ ..네')).from,'staff');
  const reply=await type('@시온 어디에서 기다릴 거예요?');
  assert.equal(reply.from,'sion');
  assert.match(reply.text,/연습실/);
  assert.doesNotMatch(reply.text,/인수인계/);
  const prompts=await page.evaluate(()=>window.requests.filter(c=>c.speaker.id==='sion'));
  assert.equal(prompts.length,2);
  assert.doesNotMatch(JSON.stringify(prompts),/인수인계/);
  assert.deepEqual(errors,[]);
  console.log('PASS',file,'· staff acknowledgement, six member roles, preserved history, shared instructions, tag and AI retry');
 }finally{await page.close()}
}

(async()=>{
 const browser=useWebKit?await webkit.launch():await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
 try{for(const file of ['WISH.html','WISH2.html'])await check(browser,file)}
 finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});
