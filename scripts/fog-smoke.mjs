import { unknownFogSeam } from './fog-sampling.mjs';
import assert from 'node:assert/strict';
import { DAY_NIGHT } from '../src/data/dayNight.js';

export async function explorationMenuSmoke(page){
  await page.evaluate(()=>{const s=window.__game.registry.get('application').scene;s.pauseManager.set('fog-smoke',true);window.__fogSmoke={position:{...s.character.position},tile:{...s.character.tile},fog:s.fog.enabled,exploration:s.fog.explorationEnabled,subjects:s.fog.providers.get('subjects')};
    // These pixels are measured around the king's own sight circle; wandering subjects would light parts of it.
    s.fog.providers.delete('subjects');s.fog.update();
    // The pixels are measured in daylight: at night the additive light glow of the night overlay tints even unknown ground.
    const o=s.nightOverlay;if(o){window.__fogSmoke.nightUpdate=o.update;o.update=()=>{};o.dark?.setVisible(false);o.glow?.setVisible(false);}});
  await page.locator('#settings-button').click();await page.locator('#fog-toggle').check();await page.locator('#exploration-toggle').check();
  const seam=await page.evaluate(()=>{const s=window.__game.registry.get('application').scene,c=s.cameras.main;return {king:{...s.character.tile},camera:{scrollX:c.scrollX,scrollY:c.scrollY,width:c.width,height:c.height,zoom:c.zoom},width:s.fog.width,height:s.fog.height,states:Array.from({length:s.fog.width*s.fog.height},(_,i)=>s.fog.state({x:i%s.fog.width,y:Math.floor(i/s.fog.width)}))};});
  const seamPoint=unknownFogSeam({...seam,state:tile=>seam.states[tile.y*seam.width+tile.x]},seam.camera,seam.king);
  const sample=()=>page.evaluate(async seamPoint=>{await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
    const s=window.__game.registry.get('application').scene,tile={x:95,y:95},cx=Math.floor(tile.x/10),cy=Math.floor(tile.y/10),texture=s.terrain.chunkTexture(cx,cy),point={x:3200+(tile.x-tile.y)*32,y:128+(tile.x+tile.y+1)*16};
    const pixel=Array.from(s.textures.get(texture.key).getContext().getImageData(point.x-texture.x,point.y-texture.y,1,1).data);
    const c=s.cameras.main,screen=seamPoint.screen,/* 0.138.5: WebGL is the default, its canvas has no 2d context; Phaser's own pixel snapshot reads both renderers */seam=await new Promise(resolve=>s.game.renderer.snapshotPixel(screen.x,screen.y,p=>resolve([p.red,p.green,p.blue,p.alpha])));
    return {pixel,seam,seamStates:seamPoint.neighbors.map(tile=>s.fog.state(tile)),backgroundAlpha:c.backgroundColor.alpha,seen:s.fog.explored.reduce((a,b)=>a+b,0),state:s.fog.state(tile),display:s.fog.displayState(tile),memory:s.mapMemory.terrain.has(9595)};
  },seamPoint);
  const black=await sample();assert.deepEqual(black.seamStates,[0,0,0,0]);assert.deepEqual(black.pixel,[0,0,0,255]);assert.deepEqual(black.seam,[0,0,0,255],JSON.stringify(black));assert.equal(black.backgroundAlpha,255);assert.equal(black.state,0);assert.equal(black.memory,false);
  await page.locator('#exploration-toggle').uncheck();const grey=await sample();assert.equal(grey.display,1);assert.ok(grey.pixel.slice(0,3).some(v=>v>0));assert.equal(grey.seen,black.seen);
  await page.locator('#fog-toggle').uncheck();const clear=await sample();assert.equal(clear.display,2);assert.ok(clear.pixel.slice(0,3).reduce((a,b)=>a+b,0)>grey.pixel.slice(0,3).reduce((a,b)=>a+b,0)*1.5);assert.equal(clear.seen,black.seen);
  await page.locator('#exploration-toggle').check();await page.locator('#fog-toggle').check();const restored=await sample();assert.deepEqual(restored,black);
  const history=await page.evaluate(()=>{
    const s=window.__game.registry.get('application').scene,old={...s.character.tile},index=old.y*100+old.x;
    // Subjects standing near the king still see his old tile; leave only the king as a source for this check.
    const subjects=s.fog.providers.get('subjects');s.fog.providers.delete('subjects');
    const before=s.mapMemory.terrain.get(index)?.slice();s.character.position={x:80.5,y:80.5};s.refreshVisibility();
    const result={state:s.fog.state(old),old:before,remembered:s.mapMemory.terrain.get(index)?.slice(),unknown:s.fog.state({x:95,y:95}),count:s.fog.explored.reduce((a,b)=>a+b,0)};
    s.character.position={...window.__fogSmoke.position};if(subjects)s.fog.providers.set('subjects',subjects);s.refreshVisibility();return result;
  });
  assert.equal(history.state,1);assert.deepEqual(history.remembered,history.old);assert.equal(history.unknown,0);assert.ok(history.count>black.seen);
  const original=await page.evaluate(()=>window.__fogSmoke);await page.locator('#fog-toggle').setChecked(original.fog);await page.locator('#exploration-toggle').setChecked(original.exploration);await page.locator('#close-settings').click();
  await page.evaluate(()=>{const s=window.__game.registry.get('application').scene;if(window.__fogSmoke.subjects)s.fog.providers.set('subjects',window.__fogSmoke.subjects);s.fog.update();if(window.__fogSmoke.nightUpdate)s.nightOverlay.update=window.__fogSmoke.nightUpdate;s.pauseManager.set('fog-smoke',false);delete window.__fogSmoke;});
  console.log('PASS native circular exploration, black/grey/normal terrain pixels, independent runtime switches, unchanged discovery on test reveal and frozen known terrain');
}

export async function staticMemoryRendererSmoke(page){
  const result=await page.evaluate(()=>{
    const app=window.__game.registry.get('application'),s=app.scene;s.pauseManager.set('memory-smoke',true);
    const position={...s.character.position},enabled=s.fog.enabled,before=app.snapshot(),memory=new s.mapMemory.constructor(s.fog),renderer=new s.memoryRenderer.constructor(s,memory);
    const types=['tower','castle','wall','granary','wheat_field','orchard','stone','treasure_chest'];
    const entries=types.map((type,index)=>{const d=s.objectRegistry.require(type),kind=d.category==='building'?'building':type==='treasure_chest'?'chest':'resource';return {key:`fixture:${type}`,kind,type,x:s.character.tile.x+2,y:s.character.tile.y+2,width:d.width,height:d.height,visual:{...(d.crop?{stage:3,season:'Summer'}:{}),...(type==='tower'?{construction:{state:'building',progress:50,workDone:10}}:{}),...(type==='treasure_chest'?{opened:true,lid:{y:-38,rotation:-.65}}:{})}};});
    // Only the king's sight here: subjects standing near his old tile would still see the fixtures.
    const subjects=s.fog.providers.get('subjects');s.fog.providers.delete('subjects');
    s.fog.setEnabled(true);memory.observeObjects(entries);s.character.position={x:80.5,y:80.5};s.fog.update();renderer.update(s.cameras.main.worldView);
    const rendered=[...renderer.views.keys()],chest=renderer.views.get('fixture:treasure_chest')?.view,field=renderer.views.get('fixture:wheat_field')?.view;
    const visual={chestOpened:chest?.opened,chestLid:chest?.lid?.rotation,fieldStage:field?.stage,fieldSeason:field?.season,fieldTexture:field?.plants[0].texture.key};
    renderer.destroy();s.character.position=position;if(subjects)s.fog.providers.set('subjects',subjects);s.fog.setEnabled(enabled);s.refreshVisibility();const after=app.snapshot();
    const keys=['inventory','buildings','workers','resources','drops','foodStorage','foodProduction','farming','production','constructionSystem'];
    const unchanged=keys.every(key=>JSON.stringify(before[key])===JSON.stringify(after[key]));s.pauseManager.set('memory-smoke',false);
    return {rendered,visual,unchanged};
  });
  assert.equal(result.rendered.length,8);assert.equal(result.unchanged,true);assert.equal(result.visual.chestOpened,true);assert.ok(Math.abs(result.visual.chestLid+.65)<1e-12);assert.equal(result.visual.fieldStage,3);assert.equal(result.visual.fieldSeason,'Summer');assert.match(result.visual.fieldTexture,/^memory-texture:/);
  console.log('PASS native frozen tower/scaffold, castle, wall, granary, crops, orchard, stone and opened chest; muted full-height copies leave actual world, workers, stocks and production unchanged');
}

export async function hiddenInteractionSmoke(page){
  await page.locator('#settings-button').click();await page.locator('#fog-toggle').check();await page.locator('#exploration-toggle').check();await page.locator('#path-wear-toggle').check();await page.locator('#close-settings').click();
  // Every living subject is its own sight source next to the king's: radius 7.5 by day, falling in steps of a sixth to
  // DAY_NIGHT.nightSight at night, per subject (a light nearby keeps it larger): DayNightSystem.sightFactor.
  const sight=await page.evaluate(()=>{const s=window.__game.registry.get('application').scene,f=s.fog;f.update();const subjects=s.workerSystem.liveSubjects();return {sources:f.sources.length,subjects:subjects.length,radii:[...new Set(f.sources.slice(1).map(x=>x.radius))],own:subjects.every(w=>f.isInSightTile({x:Math.floor(w.position.x),y:Math.floor(w.position.y)}))};});
  assert.ok(sight.subjects>0);assert.equal(sight.sources,sight.subjects+1);assert.ok(sight.radii.length>=1&&sight.radii.every(r=>{const sixths=r/7.5*6;return Math.abs(sixths-Math.round(sixths))<1e-9&&r<=7.5&&r>=7.5*DAY_NIGHT.nightSight-1e-9;}),`subject sight 7.5 by day, down to a third at night in steps of a sixth, more beside a light (${sight.radii})`);assert.equal(sight.own,true);
  const original=await page.evaluate(()=>{const s=window.__game.registry.get('application').scene,c=s.cameras.main;const state={x:c.scrollX+c.width/2,y:c.scrollY+c.height/2,zoom:c.zoom,following:s.worldCamera.following,count:s.buildings.length};s.worldCamera.following=false;/* zoom 2: at .9 the tiles lay under the bar of the selected King (bottom centre) */c.setZoom(2).centerOn(3200,3150);c.preRender();return state;});
  const clickTile=async(tile,button='left')=>{const point=await page.evaluate(tile=>{const s=window.__game.registry.get('application').scene,c=s.cameras.main,p={x:3200+(tile.x-tile.y)*32,y:128+(tile.x+tile.y+1)*16};return{x:(p.x-(c.scrollX+c.width/2))*c.zoom+c.width/2,y:(p.y-(c.scrollY+c.height/2))*c.zoom+c.height/2,w:c.width,h:c.height};},tile),bounds=await page.locator('canvas:not(.minimap-canvas):not(.world-preview):not(.we-map):not(.we-iso)').boundingBox();await page.mouse.move(bounds.x+point.x*bounds.width/point.w,bounds.y+point.y*bounds.height/point.h);await page.mouse.click(bounds.x+point.x*bounds.width/point.w,bounds.y+point.y*bounds.height/point.h,{button});};
  // 0.126.0: the left click only selects; the selected King is sent with the right button. Phaser handles
  // the click in its next frame, so wait for the order before reading the reply.
  const sendKing=async tile=>{await page.evaluate(()=>{const s=window.__game.registry.get('application').scene;s.unitSelection.set([s.character]);});await clickTile(tile,'right');await page.waitForFunction(goal=>{const o=window.__game.registry.get('application').scene.character.order;return o?.goal?.x===goal.x&&o?.goal?.y===goal.y;},tile,{timeout:10000});};
  // Unseen ground is a valid destination: the king sets out, and the reply is the same whatever lies hidden there.
  await sendKing({x:95,y:95});const first=await page.locator('#status').textContent();assert.equal(first,'The king sets out into unexplored land.');assert.equal(await page.locator('#path-wear-info').textContent(),'Path Wear: outside current sight.');
  assert.deepEqual(await page.evaluate(()=>{const o=window.__game.registry.get('application').scene.character.order;return {explore:o?.explore,goal:o?.goal};}),{explore:true,goal:{x:95,y:95}});
  await sendKing({x:96,y:95});assert.equal(await page.locator('#status').textContent(),first);assert.equal(await page.locator('#object-tooltip').evaluate(e=>e.hidden),true);
  // Stop the king and the camera that followed him, so the next clicks land on the same hidden tiles.
  await page.evaluate(()=>{const s=window.__game.registry.get('application').scene,c=s.cameras.main;s.character.stopForBuilding();s.worldCamera.following=false;s.worldCamera.panTarget=null;c.centerOn(3200,3150);c.preRender();});
  const stone=await page.evaluate(()=>{const s=window.__game.registry.get('application').scene,cost=s.objectRegistry.require('tower').cost.stone;s.inventory.add('stone',cost);s.updateInventory();return cost;});
  await page.locator('#buildings-tab').click();await page.locator('[data-building-category="defense"]').click();await page.locator('#tower-choice').click();await clickTile({x:95,y:95});
  // A blueprint outside sight is provisional: placed without revealing anything, claiming no hidden ground until seen.
  assert.match(await page.locator('#status').textContent(),/blueprint placed in unexplored land/);
  const provisional=await page.evaluate(()=>{const s=window.__game.registry.get('application').scene,b=s.buildings.at(-1);return {count:s.buildings.length,unverified:b.unverified,map:b.tiles.map(t=>s.map[t.y][t.x]),terrain:b.tiles.map(t=>s.terrainGrid[t.y][t.x]),remembered:s.mapMemory.objects.has(`building:${b.id}`)};});
  assert.equal(provisional.count,original.count+1);assert.equal(provisional.unverified,true);assert.deepEqual(provisional.map,provisional.terrain);assert.equal(provisional.remembered,true);
  await page.evaluate(stone=>{const s=window.__game.registry.get('application').scene;s.constructionSystem.cancel(s.buildings.at(-1));s.inventory.spend('stone',stone);s.updateInventory();},stone);assert.equal(await page.evaluate(()=>window.__game.registry.get('application').scene.buildings.length),original.count);
  await page.locator('#settings-button').click();await page.locator('#fog-toggle').uncheck();await page.locator('#path-wear-toggle').uncheck();await page.locator('#close-settings').click();
  await page.evaluate(original=>{const s=window.__game.registry.get('application').scene,c=s.cameras.main;c.setZoom(original.zoom).centerOn(original.x,original.y);c.preRender();s.worldCamera.following=original.following;s.refreshVisibility();},original);
  console.log('PASS real hidden map clicks send the king into the unknown with one generic message, no tooltip or live path-wear data; a hidden tower blueprint is provisional and claims no hidden ground');
}
