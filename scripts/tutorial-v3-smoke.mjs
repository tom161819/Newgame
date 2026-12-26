import assert from 'node:assert/strict';

// m-tutorial-v3 (owner point 74) in its own page, at 1920×1080 and 1366×768, for the start guide that replaced the
// step-by-step tutorial (owner 15 Nov 2026): the big arrow stands beside the Wiki button and points at it – it never lies
// over the button – the bubble keeps clear, and the button stays clickable. A screenshot of the first step goes to
// /tmp/shots/tutorial-v3-<w>x<h>.png (or SMOKE_SHOTS).
export async function tutorialV3Smoke(context,url,instrument){
  for(const [width,height] of [[1920,1080],[1366,768]]){
    const page=await context.newPage();await instrument?.(page);
    try{
      await page.setViewportSize({width,height});
      await page.goto(url);await page.evaluate(()=>localStorage.setItem('newgame.tutorial','on'));await page.reload();
      await page.locator('#new-game:not([disabled])').click();await page.locator('#start-game').click();await page.waitForFunction(()=>window.__game?.registry.get('application').scene?.tutorial?.active);
      await page.waitForFunction(()=>window.__game.registry.get('application').scene.tutorial.progress().current?.id==='wiki');
      const clear=()=>page.waitForFunction(()=>{const a=document.querySelector('#tutorial-arrow'),t=document.querySelector('#wiki-toggle'),b=document.querySelector('#tutorial-bubble');if(!a||a.hidden)return false;
        const r=a.getBoundingClientRect(),q=t.getBoundingClientRect(),w=b.getBoundingClientRect(),ov=(x,y)=>x.left<y.right-1&&x.right>y.left+1&&x.top<y.bottom-1&&x.bottom>y.top+1;
        const gap=Math.max(q.left-r.right,r.left-q.right,q.top-r.bottom,r.top-q.bottom),inside=r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight&&w.left>=0&&w.top>=0&&w.right<=innerWidth&&w.bottom<=innerHeight;
        return !ov(r,q)&&!ov(w,q)&&gap<=40&&inside&&getComputedStyle(a).pointerEvents==='none';},null,{timeout:8000});
      await clear();
      const dir=process.env.SMOKE_SHOTS??'/tmp/shots';await page.screenshot({path:`${dir}/tutorial-v3-${width}x${height}.png`});
      // Resizing re-places the arrow at once; it is still beside the button.
      await page.setViewportSize({width:width-200,height:height-100});await clear();await page.setViewportSize({width,height});await clear();
      // The button is clickable with the arrow beside it and the glowing box over it (the click reaches the button itself).
      const hit=await page.evaluate(()=>{const q=document.querySelector('#wiki-toggle').getBoundingClientRect();return document.elementFromPoint(q.left+q.width/2,q.top+q.height/2)?.closest('#wiki-toggle')!=null;});assert.equal(hit,true);
      await page.locator('#wiki-toggle').click();await page.locator('#wiki-dialog[open]').waitFor();
      console.log(`PASS m-tutorial-v3 ${width}×${height}: the start guide's arrow beside the Wiki button (not over it), bubble clear and on screen, re-placed on resize, button clickable`);
    }finally{await page.close();}
  }
}
