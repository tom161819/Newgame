import assert from 'node:assert/strict';
// The start guide (owner 15 Nov 2026, `GUIDE` in src/data/guide.js) in its own page. It replaced the step-by-step E3
// arrow tutorial, whose 15 steps this smoke followed until then. A New Game shows the big arrow at the Wiki button with
// the glowing box over it; opening the Wiki moves the arrow to the Getting started panel; "Got it" ends the guide and
// remembers it. The map is never blocked by a modal window, and arrow and box never take clicks. Then a one-time tip.
const scene=page=>page.evaluate(()=>{const s=window.__game.registry.get('application').scene;return {step:s.tutorial.progress().current?.id??null,active:s.tutorial.active};});
// The big arrow stands beside `selector` (never over it) and the glowing box lies over it; neither takes clicks.
async function arrowAt(page,selector){
  await page.waitForFunction(sel=>{const a=document.querySelector('#tutorial-arrow'),p=document.querySelector('#tutorial-spot'),t=document.querySelector(sel);if(!a||a.hidden||!p||p.hidden||!t)return false;
    const r=a.getBoundingClientRect(),q=t.getBoundingClientRect(),o=p.getBoundingClientRect(),ov=(x,y)=>x.left<y.right-1&&x.right>y.left+1&&x.top<y.bottom-1&&x.bottom>y.top+1;
    const gap=Math.max(q.left-r.right,r.left-q.right,q.top-r.bottom,r.top-q.bottom);
    return !ov(r,q)&&gap<=40&&o.left<=q.left+1&&o.right>=q.right-1&&o.top<=q.top+1&&o.bottom>=q.bottom-1&&getComputedStyle(a).pointerEvents==='none'&&getComputedStyle(p).pointerEvents==='none';},selector,{timeout:8000});
}
const bubbleClearOf=(page,selector)=>page.evaluate(sel=>{const [w,b]=[sel,'#tutorial-bubble'].map(q=>{const r=document.querySelector(q).getBoundingClientRect();return {l:r.left,r:r.right,t:r.top,b:r.bottom};});return w.r<=b.l||b.r<=w.l||w.b<=b.t||b.b<=w.t;},selector);
export async function tutorialSmoke(context,url,instrument){
  const page=await context.newPage();await instrument?.(page);
  try{
    await page.goto(url);await page.evaluate(()=>{localStorage.setItem('newgame.tutorial','on');localStorage.removeItem('newgame.guide.intro');});await page.reload();
    await page.locator('#new-game:not([disabled])').click();await page.locator('#start-game').click();await page.waitForFunction(()=>window.__game?.registry.get('application').scene?.tutorial?.active);
    assert.equal(await page.locator('dialog[open]').count(),0,'no modal window over the map');
    assert.equal(await bubbleClearOf(page,'#help-dialog'),true,'the guide bubble keeps clear of Getting started');
    // Step 1: the Wiki. Only "Show me" and "Skip" are offered; the step ends when the Wiki opens.
    assert.equal((await scene(page)).step,'wiki');assert.equal(await page.locator('#tutorial-bubble').isVisible(),true);
    assert.match(await page.locator('#tutorial-bubble .tutorial-text').textContent(),/Wiki/);assert.equal(await page.locator('#tutorial-bubble .tutorial-next').isVisible(),false);
    await arrowAt(page,'#wiki-toggle');
    await page.locator('#wiki-toggle').click();await page.locator('#wiki-dialog[open]').waitFor();
    await page.waitForFunction(()=>window.__game.registry.get('application').scene.tutorial.progress().current?.id==='tasks');
    await page.keyboard.press('Escape');await page.locator('#wiki-dialog[open]').waitFor({state:'detached'}).catch(()=>{});assert.equal(await page.locator('#wiki-dialog[open]').count(),0);
    // Step 2: the Getting started panel, acknowledged with "Got it".
    await arrowAt(page,'#help-dialog summary');assert.match(await page.locator('#tutorial-bubble .tutorial-text').textContent(),/Getting started/);
    await page.waitForFunction(()=>{const [w,b]=['#help-dialog','#tutorial-bubble'].map(q=>document.querySelector(q).getBoundingClientRect());return w.right<=b.left||b.right<=w.left||w.bottom<=b.top||b.bottom<=w.top;},null,{timeout:5000});
    if(process.env.SMOKE_SHOTS)await page.screenshot({path:`${process.env.SMOKE_SHOTS}/start-guide-tasks.png`});
    assert.equal(await page.locator('#tutorial-bubble .tutorial-show').isVisible(),false);await page.locator('#tutorial-bubble .tutorial-next').click();
    assert.deepEqual(await scene(page),{step:null,active:false});
    assert.deepEqual(await page.evaluate(()=>['#tutorial-bubble','#tutorial-arrow','#tutorial-spot'].map(q=>document.querySelector(q).hidden)),[true,true,true]);
    assert.equal(await page.evaluate(()=>localStorage.getItem('newgame.guide.intro')),'done','the guide is remembered as seen');
    assert.equal(await page.locator('#help-steps .help-step').count()>=3,true,'Getting started stays with its tasks');
    // Tips (m-e3-tipy): after the guide, the first time more than 3 residents are idle a tip points at Population.
    await page.evaluate(()=>{localStorage.setItem('newgame.tips','on');localStorage.removeItem('newgame.tipsSeen');const s=window.__game.registry.get('application').scene;s.tutorial.tipsSeen.clear();for(let i=0;i<4;i++)s.workerSystem.create({x:s.character.tile.x+1,y:s.character.tile.y+i});});
    await page.waitForFunction(()=>document.querySelector('#tutorial-bubble.is-tip')&&!document.querySelector('#tutorial-bubble').hidden,null,{timeout:8000});
    assert.match(await page.locator('#tutorial-bubble .tutorial-text').textContent(),/no work/);
    await page.waitForFunction(()=>{const a=document.querySelector('#tutorial-arrow'),t=document.querySelector('#population-tab');if(!a||a.hidden||!t)return false;const r=a.getBoundingClientRect(),q=t.getBoundingClientRect();return Math.hypot(r.left+r.width/2-(q.left+q.width/2),r.top+r.height/2-(q.top+q.height/2))<Math.max(q.width,q.height)/2+60;},null,{timeout:8000});
    await page.locator('#tutorial-bubble .tutorial-next').click();assert.equal(await page.locator('#tutorial-bubble').isVisible(),false);
    assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('newgame.tipsSeen'))),['unemployed'],'a tip shows once');
    await page.evaluate(()=>localStorage.setItem('newgame.tips','off'));
    console.log('PASS start guide: a New Game shows the big arrow and the glowing box at the Wiki button (no modal window, clicks pass through), opening the Wiki moves the arrow to Getting started, "Got it" ends and remembers the guide; a one-time tip with an arrow');
  }finally{await page.evaluate(()=>localStorage.setItem('newgame.tutorial','off')).catch(()=>{});await page.close();}
}
