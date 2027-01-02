import assert from 'node:assert/strict';

// Day and night N1 in a real page: day → dusk → night → dawn. The HUD shows the part of the day, the light map
// darkens the world at night (lights cut holes), sight shrinks to a third outside light, Skip to dawn runs the night
// fast and stops at dawn, and the frame rate at night. Screenshots: SMOKE_SHOTS/night-*.png.
export async function dayNightSmoke(context,url,instrument){
  const page=await context.newPage();await instrument?.(page);
  try{
    await page.goto(url);await page.locator('#new-game:not([disabled])').click();await page.locator('#setup-world-code').fill('MKW6-1555155555555555-1');await page.locator('#start-game').click();
    await page.waitForFunction(()=>window.__game?.registry.get('application').scene?.dayNight);
    await page.locator('#help-dialog').waitFor({timeout:10000});await page.evaluate(()=>{const d=document.querySelector('#help-dialog');if(d)d.open=false;});
    const state=()=>page.evaluate(()=>{const s=window.__game.registry.get('application').scene,radii=Object.fromEntries([...s.fog.painted].map(([id,v])=>[id,Number(v.key.split(',')[2])]));return {radii,part:s.dayNight.part(),hud:document.querySelector('#day-part').dataset.part,overlay:!!s.nightOverlay.image?.visible,
      king:radii.character,skip:!document.querySelector('#skip-to-dawn').hidden,elapsed:s.gameTime.elapsed/s.gameTime.dayDuration,day:s.gameTime.day};});
    await page.evaluate(()=>window.__game.registry.get('application').scene.fog?.setEnabled?.(true));
    // A new game starts at dawn, the first 5 % of the day. A slow machine can be past it by the time the page is ready.
    {const first=await state();assert.equal(first.part,first.elapsed<.05?'dawn':'day',`day fraction ${first.elapsed}`);}
    await page.evaluate(()=>{const s=window.__game.registry.get('application').scene,g=s.gameTime;g.update(g.dayDuration*.3-g.elapsed);});await page.waitForTimeout(400);
    const day=await state();assert.equal(day.part,'day');assert.equal(day.hud,'day');assert.equal(day.overlay,false,'no light map by day');
    await page.evaluate(()=>{const s=window.__game.registry.get('application').scene,g=s.gameTime;g.update(g.dayDuration*(s.dayNight.nightStart()-.04)-g.elapsed);});await page.waitForTimeout(500);
    const dusk=await state();assert.equal(dusk.part,'dusk');assert.equal(dusk.overlay,true);
    if(process.env.SMOKE_SHOTS)await page.screenshot({path:`${process.env.SMOKE_SHOTS}/night-dusk.png`});
    await page.evaluate(()=>{const s=window.__game.registry.get('application').scene,g=s.gameTime;g.update(g.dayDuration*(s.dayNight.nightStart()+.02)-g.elapsed);});await page.waitForTimeout(800);
    const night=await state();assert.equal(night.part,'night');assert.equal(night.hud,'night');assert.equal(night.skip,true,'Skip to dawn at night');
    // Sight sources: those outside light shrink to a third; the King by the castle gate stands in its torch light.
    // The full sight of the same moment, read with the night factor switched off for a moment: a resident's sight also
    // changes with his profession (a recruit becomes a soldier), so the radii of the day sample do not compare. m-teren-vyska:
    // a source on a hill sees whole tiles further and that bonus is not shrunk (FogOfWarSystem.update), so on a hill of
    // one tile 8.5 becomes 7.5 / 3 + 1 = 3.5 and the King's 11 becomes 10 / 3 + 1.
    const full=await page.evaluate(async()=>{const s=window.__game.registry.get('application').scene,scale=s.fog.sightScale;s.fog.sightScale=()=>null;await new Promise(r=>setTimeout(r,600));
      const radii=Object.fromEntries([...s.fog.painted].map(([id,v])=>[id,Number(v.key.split(',')[2])]));s.fog.sightScale=scale;await new Promise(r=>setTimeout(r,600));return radii;});
    const third=(d,n)=>[0,1,2,3,4].some(hill=>Math.abs(n-((d-hill)/3+hill))<.01),ids=Object.keys(night.radii).filter(id=>full[id]),shrunk=ids.filter(id=>night.radii[id]!==full[id]&&third(full[id],night.radii[id])),kept=ids.filter(id=>night.radii[id]===full[id]);
    const far=await page.evaluate(()=>{const s=window.__game.registry.get('application').scene,c=s.character.position,scale=s.fog.sightScale();return {far:scale({x:c.x+25,y:c.y+25}),gate:scale(c)};});
    assert.ok(Math.abs(far.far-1/3)<1e-9,`a third of the sight away from any light at night (${far.far})`);
    // Residents sleep by the castle, inside its torch light, and keep their sight there.
    assert.ok(ids.length>0&&kept.length+shrunk.length===ids.length,`every sight source keeps its sight or sees a third: ${JSON.stringify({full,night:night.radii})}`);
    const kingInLight=await page.evaluate(()=>{const s=window.__game.registry.get('application').scene;return s.dayNight.inLight(s.character.position);});
    assert.equal(night.king===full.character,kingInLight,'the King keeps his sight only in light');
    const fps=await page.evaluate(()=>new Promise(resolve=>{let frames=0;const start=performance.now();const tick=()=>{frames++;if(performance.now()-start<2500)requestAnimationFrame(tick);else resolve(frames/((performance.now()-start)/1000));};requestAnimationFrame(tick);}));
    if(process.env.SMOKE_SHOTS){await page.evaluate(()=>{const s=window.__game.registry.get('application').scene,c=s.buildings.find(b=>b.type==='castle');if(s.worldCamera)s.worldCamera.following=false;const v=s.towerViews.get(c.id);s.cameras.main.centerOn(v.back?.x??v.base?.x??0,(v.back?.y??v.base?.y??0)-80);});
      await page.waitForTimeout(600);await page.screenshot({path:`${process.env.SMOKE_SHOTS}/night-night.png`});}
    // Skip to dawn: the night runs fast and stops at dawn by itself.
    const before=await state();await page.locator('#skip-to-dawn').click();
    await page.waitForFunction(day=>{const s=window.__game.registry.get('application').scene;return s.gameTime.day>day&&s.dayNight.part()!=='night';},before.day,{timeout:120000});
    const dawn=await state();assert.notEqual(dawn.part,'night');assert.equal(dawn.skip,false);
    // Nightly --full, 2 Jan 2027 (GitHub run 53267599982): the game drops `skipping` when the next frame asks for the
    // night's speed (DayNightSystem.speed), one frame after the step that crossed the dawn; at 11 frames a second this
    // read came before that frame. Up to 5 s for it.
    await page.waitForFunction(()=>!window.__game.registry.get('application').scene.dayNight.skipping,null,{timeout:5000}).catch(()=>{});
    const after=await page.evaluate(()=>window.__game.registry.get('application').scene.dayNight.skipping);assert.equal(after,false,'skip stops at dawn');
    console.log(`PASS Day and night N1: dawn → day → dusk → night (light map, sight a third away from light, ${kept.length} source(s) in the castle light keep it, Skip to dawn shown) → Skip to dawn ends at dawn of day ${dawn.day}; ${fps.toFixed(0)} FPS at night`);
  }finally{await page.close();}
}
