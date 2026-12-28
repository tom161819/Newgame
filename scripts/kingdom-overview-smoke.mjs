import assert from 'node:assert/strict';

// Plan m-horni-lista-prehled in a real page: the Kingdom overview bar in the HUD's second row shows residents / housing
// room, the unemployed (when there are any) and the average mood; its list under the top bar gives the average needs and
// the attractiveness. Screenshots at 1280, 1920 and 900 px wide.
export async function kingdomOverviewSmoke(context,url,instrument){
  const page=await context.newPage();await instrument?.(page);
  try{
    for(const [width,height] of [[1280,800],[1920,1080],[900,800]]){
      await page.setViewportSize({width,height});await page.goto(url);await page.evaluate(()=>localStorage.removeItem('newgame.helpSeen'));
      await page.locator('#new-game:not([disabled])').click();await page.locator('#setup-world-code').fill('MKW6-1555155555555555-1');await page.locator('#start-game').click();
      await page.waitForFunction(()=>window.__game?.registry.get('application').scene?.kingdomOverview);
      await page.locator('#help-dialog').waitFor({timeout:10000});await page.evaluate(()=>{const d=document.querySelector('#help-dialog');if(d)d.open=false;});
      // Owner 21 Nov 2026 (0.149.29): the three chips are gone; the bar itself sits in the top bar and its strip shows
      // "👥 residents / room · Unemployed n · ☺ mood" (the unemployed part only when there are any).
      await page.waitForFunction(()=>/\d+ \/ \d+/.test(document.querySelector('#kingdom-bar-summary')?.textContent??''));
      const summary=await page.locator('#kingdom-bar-summary').textContent();assert.equal(await page.locator('#overview-population').count(),0,'no summary chips');
      assert.ok(await page.evaluate(()=>!!document.querySelector('#kingdom-bar').closest('.inventory')),'the overview bar is in the top bar');
      // m-start-v2 start: King, two residents and the Castle garrison, so the chip shows the live resident count.
      const residents=await page.evaluate(()=>window.__game.registry.get('application').scene.workerSystem.liveSubjects().length);
      assert.ok(residents>=3);assert.match(summary,new RegExp(`${residents} \\/ \\d+`));assert.match(summary,/%|—/);
      {const idle=await page.evaluate(()=>Number([...document.querySelectorAll('#kingdom-bar-body .overview-row')].find(r=>r.querySelector('span')?.textContent==='Unemployed')?.querySelector('strong')?.textContent??NaN));
        if(Number.isFinite(idle))assert.equal(/Unemployed \d/.test(summary),idle>0,`Unemployed only when there are any (${idle}, "${summary}")`);}
      // No overlap between the overview and the food status.
      const boxes=await page.evaluate(()=>['#kingdom-bar','.food-status','.hud-status'].map(q=>{const r=document.querySelector(q).getBoundingClientRect();return {l:r.left,r:r.right,t:r.top,b:r.bottom};}));
      const overlap=(a,b)=>a.l<b.r-1&&b.l<a.r-1&&a.t<b.b-1&&b.t<a.b-1;assert.ok(!overlap(boxes[0],boxes[1])&&!overlap(boxes[0],boxes[2]),`no overlap at ${width}px: ${JSON.stringify(boxes)}`);
      // The needs and attractiveness are in the list that drops down under the top bar (open by default, no hover popup).
      await page.locator('#kingdom-bar-body').waitFor({state:'visible'});
      const panel=await page.locator('#kingdom-bar-body').textContent();for(const word of ['Happiness','Food','Rest','Housing','Safety','Average mood','Attractiveness'])assert.ok(panel.includes(word),word);
      if(process.env.SMOKE_SHOTS)await page.screenshot({path:`${process.env.SMOKE_SHOTS}/overview-${width}.png`,clip:{x:0,y:0,width,height:Math.min(height,420)}});
      await page.mouse.move(width/2,height-100);await page.setViewportSize({width:1440,height:1000});
    }
    console.log('PASS HUD overview: residents / room and mood on the overview bar in the top bar (no overlap at 1280, 1920, 900 px), its list with needs and attractiveness');
  }finally{await page.evaluate(()=>localStorage.removeItem('newgame.helpSeen')).catch(()=>{});await page.close();await context.pages()[0]?.bringToFront?.();}
}
