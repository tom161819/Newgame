import assert from 'node:assert/strict';
const frame=page=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
async function pixelHash(page){await frame(page);return page.evaluate(()=>{const s=window.__game.registry.get('application').scene,chunk=s.terrain.chunks.get('5,5');if(!chunk?.visible)throw Error('Expected a visible terrain chunk.');const canvas=chunk.texture.getSourceImage(),pixels=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;let hash=2166136261;for(let i=0;i<pixels.length;i+=64)hash=Math.imul(hash^pixels[i],16777619);return hash>>>0;});}
// m-plynule-prechody: the ground takes a new season look chunk by chunk over frames; wait until chunk 5,5 shows its
// current look (as smooth-transitions-smoke.mjs settle does) before its pixels are read.
async function settled(page,timeout=60000){
  await page.waitForFunction(()=>{const s=window.__game.registry.get('application').scene,t=s.terrain,c=t.groundCache?.get('5,5');s.refreshVisibility();return !!c&&c.stamp.split('|')[0]===t.groundLook(5,5).key&&!t.dirtyChunks.has('5,5');},null,{timeout}).catch(async e=>{console.log('DBG',JSON.stringify(await page.evaluate(()=>{const t=window.__game.registry.get('application').scene.terrain,c=t.groundCache?.get('5,5');return{season:t.season,look:t.groundLook(5,5).key,stamp:c?.stamp,dirty:t.dirtyChunks.has('5,5'),prep:!!t.seasonPrep};})));throw e;});
}
async function loadPaused(page,state){
  await page.evaluate(async state=>{const app=window.__game.registry.get('application'),ready=app.onGameReady.bind(app);window.__restored=false;app.onGameReady=s=>{ready(s);s.pauseManager.set('test',true);window.__restored=true;app.onGameReady=ready;};await app.load(state);},state);await page.waitForFunction(()=>window.__restored);
}
export async function seasonsMenuSmoke(page){
  if(!await page.locator('#seasons-toggle').count())return;
  const original=await page.evaluate(()=>{const app=window.__game.registry.get('application');app.scene.pauseManager.set('test',true);return app.snapshot();});
  assert.equal(original.gameSettings.seasonsEnabled,false);assert.equal(original.seasons.enabled,false);assert.equal(original.seasons.season,'Summer');assert.match(await page.locator('#season-weather').textContent(),/Summer \(Seasons OFF\)/);
  await page.locator('#settings-button').click();assert.equal(await page.locator('#seasons-toggle').isChecked(),false);assert.match(await page.locator('label[for="seasons-toggle"]').getAttribute('title'),/Disable seasonal changes/);await page.locator('#seasons-toggle').check();
  // Nightly --full, 2 Jan 2027 (local chain on Canvas): at the end of the long shared game the clock no longer stands on
  // a whole millisecond, and the time into the day came out as 23455.999999999884. The three reads round to 0.001 ms.
  const winter=await page.evaluate(()=>{const s=window.__game.registry.get('application').scene;s.workerSystem.unsubscribe();s.seasons.random=()=>0;s.gameTime.setPaused(false);s.gameTime.update(15*s.gameTime.dayDuration+23456);s.gameTime.setPaused(true);return {day:s.seasons.cycleDay,elapsed:Math.round(s.seasons.cycleElapsed*1000)/1000,weather:s.seasons.weather};});
  assert.equal(winter.day,16);assert.equal(winter.elapsed,23456);assert.match(await page.locator('#season-weather').textContent(),/Winter/);await settled(page);const winterPixels=await pixelHash(page);
  await page.locator('#seasons-toggle').uncheck();assert.equal(await page.evaluate(()=>window.__game.registry.get('application').scene.terrain.season),'Summer');await settled(page);assert.notEqual(await pixelHash(page),winterPixels,'Terrain pixels change while Settings keeps simulation paused.');
  const record=await page.evaluate(async()=>{const app=window.__game.registry.get('application'),s=app.scene;s.gameTime.setPaused(false);s.gameTime.update(10*s.gameTime.dayDuration+9876);s.gameTime.setPaused(true);return app.saves.save({name:'Season cycle browser smoke',state:app.snapshot()});});
  assert.equal(record.state.seasons.cycleDay,16);assert.equal(Math.round(record.state.seasons.cycleElapsed*1000)/1000,23456);assert.equal(record.state.seasons.season,'Summer');assert.equal(record.state.seasons.rememberedSeason,'Winter');
  await page.locator('#close-settings').click();await loadPaused(page,record.state);assert.deepEqual(await page.evaluate(()=>window.__game.registry.get('application').snapshot()),record.state);await page.evaluate(id=>window.__game.registry.get('application').saves.delete(id),record.id);
  await page.locator('#settings-button').click();assert.equal(await page.locator('#seasons-toggle').isChecked(),false);await page.locator('#seasons-toggle').check();
  const resumed=await page.evaluate(()=>{const s=window.__game.registry.get('application').scene;return {day:s.seasons.cycleDay,elapsed:Math.round(s.seasons.cycleElapsed*1000)/1000,season:s.seasons.season,terrain:s.terrain.season};});assert.deepEqual(resumed,{day:16,elapsed:23456,season:'Winter',terrain:'Winter'});await settled(page);assert.equal(await pixelHash(page),winterPixels);
  await page.locator('#close-settings').click();await loadPaused(page,original);assert.deepEqual(await page.evaluate(()=>window.__game.registry.get('application').snapshot()),original);await page.evaluate(()=>window.__game.registry.get('application').scene.pauseManager.set('test',false));
  console.log('PASS New Game Seasons OFF, winter/summer ground repainted while paused, ten ordinary days with frozen cycle, exact IndexedDB Load and winter resumption');
}
