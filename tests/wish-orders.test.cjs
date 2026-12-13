const {chromium,webkit}=require('playwright'),path=require('path'),assert=require('node:assert/strict');
const engine=process.argv[2]||'cr',root=path.resolve(__dirname,'..'),origin='http://127.0.0.1:3194';
async function run(browser,file){
 const p=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});
 const errors=[];
 p.setDefaultTimeout(12000);
 p.on('pageerror',e=>errors.push(e.message));
 await p.route('**/*',r=>{
   const u=new URL(r.request().url());
   return u.origin===origin&&(u.pathname==='/'+file||/^\/assets\/[\w.-]+\.js$/.test(u.pathname))?r.fulfill({path:path.join(root,u.pathname)}):r.abort();
 });
 try{
  await p.goto(origin+'/'+file);
  await p.locator('#playerNameInput').fill('테스트');await p.locator('#playerNameInput').press('Enter');
  const unlock=async()=>{await p.locator('[data-ios="unlock"]').tap();for(let i=0;i<4;i++)await p.locator('[data-ios="pin-digit"][data-digit="0"]').tap()};
  await unlock();
  const action=(a,more='')=>p.locator('[data-act="'+a+'"]'+more);
  const tap=async(a,more='')=>action(a,more).tap();
  const snap=async what=>{
   assert.equal(await p.evaluate(()=>[...document.querySelectorAll('.sheet,.romance-inline')].every(el=>el.scrollWidth<=el.clientWidth+1)),true);
   if(process.env.WISH_SNAP)await p.screenshot({path:path.join(process.env.WISH_SNAP,engine+'-'+file+'-'+what+'.png')});
  };
  const buy=async (market,i)=>{
   await p.evaluate(m=>go(m),market);
   await tap('buy','[data-id="'+i+'"]');await tap('buyok');
  };
  const reload=async()=>{
   await p.reload();
   await p.locator('[data-ios="unlock"],[data-go="bank"]').first().waitFor();
   if(await p.locator('[data-ios="unlock"]').isVisible())await unlock();
  };
  await p.evaluate(()=>{
   s.mode='manual';s.settings.notifications=false;s.met=true;s.day=4;s.min=573;
   s.loc='본사';s.fatigue=35;s.events=[];go('life');
  });
  await tap('meals');
  assert.equal(await p.evaluate(()=>app),'life');
  assert.equal(await action('meal-confirm').count(),0);
  await p.locator('.sheet [data-go="delivery"]').tap();
  await buy('shopping',4);
  assert.equal(await action('gift-members').count(),0);
  await buy('delivery',3);
  const paid=await p.evaluate(()=>[s.balance,s.ledger.length]);
  assert.equal(paid[0],1661000);
  await p.evaluate(()=>go('life'));await tap('meals');
  assert.equal(await action('meal-confirm').count(),0);
  await snap('waiting');await tap('meal-wait');
  assert.deepEqual(await p.evaluate(()=>[s.day,s.min,s.orders[1].status]),[4,603,'완료']);
  await p.waitForTimeout(2800);await snap('meal');await tap('meal-confirm');
  const fatigue=await p.evaluate(()=>s.fatigue);
  await tap('meal-use');
  await p.evaluate(()=>useMeal(1,'0'));
  assert.deepEqual(await p.evaluate(()=>[s.fatigue,s.min,s.orders[1].servingsUsed]),[fatigue-5,618,1]);
  assert.equal(await action('meal-confirm').count(),0);
  // Existing saves may contain multiple identical purchases with no other fields.
  await p.evaluate(()=>{
   advance(1440-45,false);
   s.orders.push(...['향수','향수'].map(t=>({app:'shopping',t,price:79000,status:'완료',eta:6100})));
   s.orders.push({app:'shopping',t:'생수 500mL 20병',price:8900,status:'완료',eta:6100});
   s.events=[{day:s.day,min:550,t:'식사 대기',where:'본사',duration:120,team:true}];s.loc='본사';
   save();go('shopping','orders');
  });
  await p.setViewportSize({width:320,height:568});
  assert.equal(await action('gift-members').count(),4);
  await snap('both');
  assert.equal(await p.locator('.order-actions .btn').evaluateAll(bs=>bs.every(b=>b.getBoundingClientRect().height>=44)),true);
  await tap('meal-confirm','[data-id="4"]');await tap('meal-use');
  await p.evaluate(()=>useMeal(4,'0'));
  assert.deepEqual(await p.evaluate(()=>[s.orders[4].servingsUsed,orderFood(s.orders[4]).left,canGiveOrder(s.orders[4])]),[1,19,false]);
  await tap('gift-members','[data-id="0"]');
  await snap('members');
  const recipient='[data-member="sion"]';
  await tap('gift-confirm',recipient);
  await p.locator('.sheet button[data-close].btn').tap();
  assert.equal(await p.evaluate(()=>!!s.orders[0].gift),false);
  await tap('gift-members','[data-id="0"]');await tap('gift-confirm',recipient);
  await p.evaluate(()=>{s.loc='집'});await tap('gift-give');
  assert.equal(await p.evaluate(()=>!!s.orders[0].gift),false);
  await p.evaluate(()=>go('shopping','orders'));await tap('gift-members','[data-id="0"]');
  assert.equal(await action('gift-confirm').count(),0);
  await p.waitForTimeout(2800);await snap('away');
  await p.evaluate(()=>{closeSheet();s.loc='본사';go('life','talk','sion')});
  await p.waitForTimeout(2900);
  await snap('scene');
  await tap('gift-items');await tap('gift-confirm','[data-id="2"]');
  await snap('gift');await tap('gift-give');
  const trust=await p.evaluate(()=>s.rel.sion.trust);
  assert.ok(trust>0);
  await p.evaluate(()=>giveOrder(2,'sion',true));
  await p.evaluate(()=>go('shopping','orders'));
  await tap('gift-members','[data-id="0"]');await tap('gift-confirm',recipient);await tap('gift-give');
  assert.equal(await p.evaluate(()=>s.rel.sion.trust),trust);
  await reload();
  assert.deepEqual(await p.evaluate(()=>[s.balance,s.ledger.length]),paid);
  assert.deepEqual(await p.evaluate(()=>s.orders.map(o=>o.gift?.id||o.servingsUsed||0)),['sion',1,'sion',0,1]);
  assert.deepEqual(await p.evaluate(()=>['sion','riku','public'].map(id=>wishMemoryRecords(id==='public'?'sion':id,{publicOnly:id==='public'}).filter(x=>x.kind==='received_gift').length)),[2,0,0]);
  assert.ok(await p.evaluate(()=>wishMemoryFind('sion','kakao','내가 준 선물 기억해?').some(x=>x.kind==='received_gift')));
  await p.evaluate(()=>go('shopping','orders'));await snap('orders');
  assert.equal(await action('gift-members').count(),1);
  assert.deepEqual(errors,[]);
  console.log('PASS',file,engine,'meals, waiting, gifts, availability, memory, duplicate use, reload');
 }catch(e){console.error(file,errors,await p.evaluate(()=>document.body.innerText.slice(-480)));throw e}
 finally{await p.close()}
}
(async()=>{
 const b=engine==='wk'?await webkit.launch():await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
 try{for(const f of ['WISH.html','WISH2.html'])await run(b,f)}
 finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
