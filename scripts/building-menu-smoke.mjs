import assert from 'node:assert/strict';
import { BUILDING_MENU_ORDER } from '../src/data/buildingCategories.js';
const frames=page=>page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
async function horizontalStripSmoke(page){
  // Desktop: the open menu is a low horizontal strip with several cards side by side, reachable by buttons, wheel and keyboard.
  // All buildings, whatever category an earlier step left selected.
  await page.locator('[data-building-category="all"]').click();await frames(page);const layout=await page.evaluate(()=>{const panel=document.querySelector('#buildings-panel').getBoundingClientRect(),list=document.querySelector('#building-options'),box=list.getBoundingClientRect();const cards=[...list.querySelectorAll('.building-option')].map(c=>c.getBoundingClientRect());return {height:panel.height,width:panel.width,side:cards.filter(c=>Math.abs(c.top-cards[0].top)<1&&c.left>=box.left-1&&c.right<=box.right+1).length,overflow:list.scrollWidth>list.clientWidth,page:document.documentElement.scrollWidth>innerWidth};});
  assert.ok(layout.side>=3,`at least three building cards side by side (${layout.side})`);assert.ok(layout.height<=420,`Buildings menu stays low (${layout.height}px)`);assert.ok(layout.width>layout.height);assert.equal(layout.page,false);assert.equal(layout.overflow,true);
  const scrollLeft=()=>page.locator('#building-options').evaluate(e=>e.scrollLeft);
  assert.equal(await page.locator('#building-scroll-prev').isDisabled(),true);assert.equal(await page.locator('#building-scroll-next').isDisabled(),false);
  await page.locator('#building-scroll-next').click();await page.waitForFunction(()=>document.querySelector('#building-options').scrollLeft>100);await page.waitForFunction(()=>!document.querySelector('#building-scroll-prev').disabled);
  await page.locator('#building-options').evaluate(e=>{e.scrollLeft=0;});const zoom=await page.evaluate(()=>window.__game.registry.get('application').scene.cameras.main.zoom);
  // After another smoke opened and closed its own page, real wheel input sometimes no longer reaches this page (headless
  // Chromium); then the same wheel event is dispatched on the strip – the handler under test is the same.
  await page.bringToFront();
  for(let i=0;i<3&&!(await scrollLeft());i++){const box=await page.locator('#building-options').boundingBox();await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.wheel(0,300);await page.waitForTimeout(250);}
  if(!(await scrollLeft()))await page.locator('#building-options').evaluate(l=>l.dispatchEvent(new WheelEvent('wheel',{deltaY:300,bubbles:true,cancelable:true})));
  await page.waitForFunction(()=>document.querySelector('#building-options').scrollLeft>0);
  assert.equal(await page.evaluate(()=>window.__game.registry.get('application').scene.cameras.main.zoom),zoom,'the wheel over the strip does not zoom the map');
  // Keys move between the cards that can be chosen; a locked card is a disabled button and cannot take focus (0.151.4).
  await page.locator('#building-options [data-building-id]:not(:disabled)').first().focus();await page.keyboard.press('End');await frames(page);
  const last=await page.evaluate(()=>{const list=document.querySelector('#building-options'),buttons=[...list.querySelectorAll('[data-building-id]:not(:disabled)')],box=list.getBoundingClientRect(),rect=document.activeElement.getBoundingClientRect();return {focused:document.activeElement===buttons.at(-1),visible:rect.left>=box.left-1&&rect.right<=box.right+1};});
  assert.deepEqual(last,{focused:true,visible:true});await page.keyboard.press('ArrowLeft');assert.equal(await page.evaluate(()=>{const b=[...document.querySelectorAll('#building-options [data-building-id]:not(:disabled)')];return document.activeElement===b.at(-2);}),true);
  await page.keyboard.press('Home');assert.equal(await page.evaluate(()=>document.activeElement===document.querySelector('#building-options [data-building-id]:not(:disabled)')),true);
  await page.locator('#building-options').evaluate(e=>{e.scrollLeft=0;});assert.equal(await scrollLeft(),0);
}
async function mobileLastBuildingSmoke(page){
  // Narrow screens: the last building in All can be scrolled into view and selected without page overflow.
  await page.locator('#building-options').evaluate(e=>{e.scrollLeft=e.scrollWidth;});await frames(page);
  const id=await page.locator('#building-options [data-building-id]:not([disabled])').last().getAttribute('data-building-id'),choice=page.locator(`#${id}-choice`);
  const box=await choice.boundingBox();assert.ok(box.x>=0&&box.x+box.width<=390,'the last available building is fully on screen');assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  await choice.click();assert.equal(await page.evaluate(id=>{const s=window.__game.registry.get('application').scene;return s.buildMode&&s.selectedBuilding?.id===id;},id),true);
  await page.locator('#cancel-building').click();assert.equal(await page.evaluate(()=>window.__game.registry.get('application').scene.buildMode),false);await page.locator('#buildings-tab').click();
}
export async function buildingMenuSmoke(page){
  if(!await page.locator('#building-categories').count())return;
  const definitions=await page.evaluate(()=>window.__game.registry.get('application').scene.objectRegistry.buildables().map(d=>({id:d.id,category:d.buildingCategory,menuOrder:d.menuOrder})));
  // #132: menuOrder sorts buildings inside their category; in All each category keeps its slots. Since 0.139.0 (owner's
  // point 63) BUILDING_MENU_ORDER comes first (the smoke expected menuOrder only and stopped here since then).
  const listed=d=>{const i=BUILDING_MENU_ORDER[d.category]?.indexOf(d.id)??-1;return i<0?Number.MAX_SAFE_INTEGER:i;};
  const menuOrder=list=>{const out=list.slice(),slots=new Map();list.forEach((d,i)=>{if(!slots.has(d.category))slots.set(d.category,[]);slots.get(d.category).push(i);});for(const idx of slots.values()){const sorted=idx.map(i=>list[i]).sort((a,b)=>listed(a)-listed(b)||(a.menuOrder??Number.MAX_SAFE_INTEGER)-(b.menuOrder??Number.MAX_SAFE_INTEGER));idx.forEach((i,j)=>{out[i]=sorted[j];});}return out;};
  await page.locator('#buildings-tab').click();await horizontalStripSmoke(page);
  const categories=await page.locator('[data-building-category]').evaluateAll(tabs=>tabs.map(t=>t.dataset.buildingCategory));
  assert.deepEqual(categories,['all','defense','housing','food','industry','logistics','infrastructure']);
  for(const category of categories){
    const tab=page.locator(`[data-building-category="${category}"]`);await tab.click();assert.equal(await tab.getAttribute('aria-pressed'),'true');
    assert.deepEqual(await page.locator('#building-options [data-building-id]').evaluateAll(buttons=>buttons.map(b=>b.dataset.buildingId)),menuOrder(definitions.filter(d=>category==='all'||d.category===category)).map(d=>d.id));
  }
  // Any building that can be chosen: after an earlier step changed the kingdom the Tower may be locked.
  await page.locator('[data-building-category="defense"]').click();if(!await page.locator('#building-options [data-building-id]:not(:disabled)').count())await page.locator('[data-building-category="all"]').click();await page.locator('#building-options [data-building-id]:not(:disabled)').first().click();assert.equal(await page.evaluate(()=>window.__game.registry.get('application').scene.buildMode),true);
  await page.locator('#buildings-tab').click();await page.locator('[data-building-category="food"]').click();assert.equal(await page.evaluate(()=>window.__game.registry.get('application').scene.buildMode),false);
  const hasUnlocks=await page.evaluate(()=>!!window.__game.registry.get('application').scene.buildingUnlocks);
  if(hasUnlocks){
    // Food menu (owner, 7 Nov): nothing is locked; a missing earlier building is a red warning under the choice.
    for(const id of ['granary','farmhouse','wheat_field','orchard','hunting_lodge','fisherman_hut','mill','bakery'])assert.equal(await page.locator(`#${id}-choice`).isDisabled(),false,id);
    assert.match(await page.locator('#farmhouse-availability').textContent(),/Needs a Granary to store food/);assert.match(await page.locator('#hunting_lodge-availability').textContent(),/Needs a Granary to store food/);
    assert.match(await page.locator('#wheat_field-availability').textContent(),/Needs a Farmhouse/);assert.equal(await page.locator('#hunting_lodge-availability.building-warning').count(),1);
    assert.equal(await page.locator('#building-options [data-building-id]').first().getAttribute('data-building-id'),'granary','the Granary leads the Food menu');
    assert.equal(await page.evaluate(()=>{const s=window.__game.registry.get('application').scene,ok=s.startBuilding(s.objectRegistry.require('farmhouse'));s.cancelBuilding?.();return ok;}),true,'a Farmhouse can be chosen before a Granary');
  }
  const before=await page.evaluate(()=>window.__game.registry.get('application').scene.cameras.main.scrollY);await page.keyboard.down('w');await page.waitForTimeout(140);await page.keyboard.up('w');
  assert.ok(await page.evaluate(before=>window.__game.registry.get('application').scene.cameras.main.scrollY<before,before),'Camera remains operable with Buildings open.');
  await page.setViewportSize({width:390,height:844});const overflow=await page.locator('#building-categories').evaluate(e=>e.scrollWidth>e.clientWidth);assert.equal(overflow,true);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
  /* On a phone the start guide's bubble has no free room among the open windows and may lie over the Buildings bar (seen after the in-game language switch of --i18n); this part is about the menu, so the guide is put aside for it. */const guide=await page.evaluate(()=>{const t=window.__game.registry.get('application').scene.tutorial,on=!!t?.active;if(on){t.active=false;t.hide();}return on;});
  await page.locator('[data-building-category="all"]').click();await mobileLastBuildingSmoke(page);await page.locator('#buildings-tab').click();await page.setViewportSize({width:1440,height:1000});if(guide)await page.evaluate(()=>{const t=window.__game.registry.get('application').scene.tutorial;t.active=true;t.update(true);});
  await page.evaluate(async()=>{await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));window.__game.registry.get('application').scene.worldCamera.syncSize();});
  await openAssetLibrary(page);await page.locator('#asset-categories [data-category="building"]').click();await page.locator('#asset-grid [data-object-id="farmhouse"]').click();assert.match(await page.locator('#asset-detail').textContent(),/Food & Farming/);
  if(hasUnlocks)assert.match(await page.locator('#asset-detail').textContent(),/Recommended first \(warning only\)Granary/);
  await page.locator('#close-asset-gallery').click();
  console.log('PASS registered building categories, All/empty tabs, horizontal building strip (buttons, wheel, keyboard), preview cancellation, camera controls and mobile last-building selection');
}

export async function clickWorld(page,point,{forBlueprint=false}={}){
  await page.evaluate(async point=>{await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));const s=window.__game.registry.get('application').scene;s.worldCamera.syncSize();s.worldCamera.following=false;s.cameras.main.setZoom(.9).centerOn(point.x,point.y);s.cameras.main.preRender();await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));},point);
  const camera=await page.evaluate(()=>{const c=window.__game.registry.get('application').scene.cameras.main;return{x:c.scrollX+c.width/2,y:c.scrollY+c.height/2,w:c.width,h:c.height,z:c.zoom};}),bounds=await page.locator('canvas:not(.minimap-canvas):not(.world-preview):not(.we-map):not(.we-iso)').boundingBox();
  // Staffing controls are real DOM overlays. Use an exposed point inside the
  // same 64x32 anchor diamond; never dispatch a synthetic click through them.
  const offsets=forBlueprint?[[0,0],[16,0],[-16,0],[0,-8],[0,8],[12,4],[-12,4],[12,-4],[-12,-4],[24,0],[-24,0]]:[[0,0]];
  for(const [dx,dy]of offsets){
    const target={x:bounds.x+((point.x+dx-camera.x)*camera.z+camera.w/2)*bounds.width/camera.w,y:bounds.y+((point.y+dy-camera.y)*camera.z+camera.h/2)*bounds.height/camera.h};
    if(forBlueprint&&!await page.evaluate(p=>document.elementFromPoint(p.x,p.y)?.tagName==='CANVAS',target))continue;
    await page.mouse.click(target.x,target.y);return;
  }
  throw Error('The blueprint anchor has no exposed canvas point; a real UI control covers it.');
}
export async function clickBuilding(page,id){
  // A ground tile can be covered by a neighbouring isometric roof. Click an
  // actually exposed part of this building through the ordinary mouse path.
  const point=await page.evaluate(id=>{
    const s=window.__game.registry.get('application').scene,b=s.buildings.find(b=>b.id===id),height=b.definition.visualHeight;
    for(const tile of b.tiles)for(let lift=8;lift<=height;lift+=8){const x=s.map.length*32+(tile.x-tile.y)*32,y=128+(tile.x+tile.y+1)*16-lift,horizontal=(x-s.map.length*32)/32,vertical=(y-128)/16,hit=s.pickInteraction(x,y,{x:Math.floor((vertical+horizontal)/2),y:Math.floor((vertical-horizontal)/2)});if(hit?.kind==='building'&&hit.object.id===id)return{x,y};}
    throw Error(`No exposed clickable surface for building ${id}.`);
  },id);await clickWorld(page,point);
}
// A villager or animal can step onto the chosen free footprint between choosing it and the real click; then the game
// rightly refuses the blueprint. Choose a fresh site and click again instead of waiting for a placement that never comes.
export async function placeBlueprint(page,type){
  const placed=()=>page.evaluate(type=>window.__game.registry.get('application').scene.buildings.filter(b=>b.type===type&&b.construction?.state==='planned').length,type);
  // E1 (0.49.0) changed many prices and the starting stores; a smoke that needs a blueprint gets the missing materials
  // added first (only what is missing), so each smoke keeps testing its own feature.
  await page.evaluate(type=>{const s=window.__game.registry.get('application').scene,d=s.objectRegistry.require(type);let added=false;
    for(const [id,n] of Object.entries(d.cost??{})){const have=s.inventory.count(id);if(have<n){s.inventory.add(id,n-have,{source:'Smoke fixture'});added=true;}}if(added)s.updateInventory?.();},type);
  // A site the game refused (for example "The slope is too steep here", m-teren-vyska) is not offered again: the next
  // attempt takes the next free site instead of clicking the same one four times.
  const before=await placed(),refused=[],attempts=8;let point;
  for(let attempt=0;attempt<attempts;attempt++){
    point=await chooseBlueprintSite(page,type,refused);
    if(attempt===0||!await page.evaluate(type=>{const s=window.__game.registry.get('application').scene;return !!s.buildMode&&s.selectedBuilding?.id===type;},type)){await page.locator('#buildings-tab').click();await page.locator('[data-building-category="all"]').click();await page.locator(`#${type}-choice`).click();}
    await clickWorld(page,point,{forBlueprint:true});
    try{await page.waitForFunction(({type,before})=>window.__game.registry.get('application').scene.buildings.filter(b=>b.type===type&&b.construction?.state==='planned').length>before,{type,before},{timeout:8000});break;}
    catch(error){if(attempt===attempts-1)throw new Error(`${type} blueprint not placed after ${attempts} sites; status: ${await page.locator('#status').textContent()}`);refused.push(point.tile);}
  }
  const id=await page.evaluate(type=>window.__game.registry.get('application').scene.buildings.filter(b=>b.type===type&&b.construction?.state==='planned').at(-1).id,type);
  // This helper promises one blueprint; repeat-placement tools must be dismissed before inspecting it.
  if(await page.evaluate(()=>window.__game.registry.get('application').scene.buildMode))await page.keyboard.press('Escape');
  return {id,point};
}
export async function chooseBlueprintSite(page,type,refused=[]){
  return page.evaluate(({type,refused})=>{const skip=new Set(refused.map(t=>`${t.x},${t.y}`));
    const s=window.__game.registry.get('application').scene,d=s.objectRegistry.require(type),occupied=new Set(s.reservedTiles().map(t=>`${t.x},${t.y}`)),start=s.character.tile;
    for(let y=35;y<70;y++)for(let x=35;x<70;x++){
      const distance=Math.hypot(x-start.x,y-start.y);if(distance<5||distance>10||skip.has(`${x},${y}`))continue;const tiles=[];for(let dy=0;dy<d.height;dy++)for(let dx=0;dx<d.width;dx++)tiles.push({x:x+dx,y:y+dy});
      if(!tiles.every(t=>s.map[t.y]?.[t.x]===0&&!occupied.has(`${t.x},${t.y}`)&&!s.resourceOccupancy.has(`${t.x},${t.y}`)))continue;
      return {x:s.map.length*32+(x-y)*32,y:128+(x+y+1)*16,tile:{x,y}};
    }throw Error(`No free ${type} blueprint site.`);
  },{type,refused});
}
export async function supplyAndBuild(page,{id,point}){
  // There is no Deliver Materials button: Build with King first carries the missing materials, then builds.
  // Nightly --full, 2 Jan 2027 (run 53244235262, --building-tooltip): once the click on a fresh site opened no
  // construction window within 30 s. clickBuilding picks an exposed spot first and clicks after; a villager or an animal
  // walking through takes the click in between (units are picked before buildings). The click is tried three times
  // (10 s, 10 s, 30 s); the last timeout names the site and what is open. No Escape between the tries: with one there, two local
  // chain runs of four ended with the materials delivered and the King not building (none of four before it).
  const order=async()=>{
  for(let attempt=1;;attempt++){
    await clickBuilding(page,id);
    if(await page.locator('#construction-dialog[open]').waitFor({timeout:attempt<3?10000:30000}).then(()=>true,error=>{if(attempt<3)return false;throw error;}).catch(async error=>{
      const state=await page.evaluate(id=>{const s=window.__game.registry.get('application').scene,b=s.buildings.find(b=>b.id===id);return {building:b?{type:b.type,state:b.construction?.state??null,tiles:b.tiles}:null,dialogs:[...document.querySelectorAll('dialog[open]')].map(d=>d.id),paused:[...(s.pauseManager?.reasons??[])],king:s.character?.tile??null};},id).catch(e=>String(e));
      throw Error(`the construction window opens on a click on site ${id}: ${String(error?.message??error).split('\n')[0]} ${JSON.stringify(state)}`);}))break;
  }
  assert.equal(await page.locator('#construction-deliver').count(),0);assert.equal(await page.locator('#construction-king-work').isDisabled(),false);await page.locator('#construction-king-work').click();await page.locator('#close-construction').click();};
  await order();
  // Nightly --full, 2 Jan 2027 (GitHub run 53291483476 in --minerals, local runs in --stables and --smelting): the King
  // stood idle by a site that still needed 20 Wood while the stores held none. The materials a scenario adds for a
  // blueprint lie in the ordinary stores, and Haulers take Wood from there to the houses for heating before the King
  // comes for it (nothing reserves it; that is the game's rule, not a fault). When the King has no delivery and no
  // building order for this site for a second, what the site still lacks and the stores do not hold is added (as
  // placeBlueprint adds a missing price) and Build with King is ordered again, three times at most, with a NOTE line.
  const done=()=>page.evaluate(id=>{const s=window.__game.registry.get('application').scene,b=s.buildings.find(b=>b.id===id),ready=s.constructionSystem.materials.ready(b),free=s.kingLogistics.workflowSiteId==null,mine=s.constructionSystem.assignments.get('king')?.siteId===id;
    const lacking={};if(!ready){const have=s.foodStorage.locations.get(s.constructionSystem.materials.owner(id))?.stock??{};for(const [r,n] of Object.entries(b.materialSupply?.required??{})){const need=n-(have[r]??0)-s.inventory.count(r);if(need>0)lacking[r]=need;}}
    return {done:ready&&free&&mine,idle:free&&!mine&&b.construction?.state!=='complete',lacking};},id);
  await (async()=>{const until=Date.now()+120000;let idle=0,orders=0;
    for(;;){const state=await done();if(state.done)return;if(Date.now()>until)throw Error('Timeout 120000ms exceeded.');
      idle=state.idle?idle+1:0;
      if(idle>=2&&orders<3){orders++;idle=0;if(Object.keys(state.lacking).length)await page.evaluate(lacking=>{const s=window.__game.registry.get('application').scene;for(const [r,n] of Object.entries(lacking))s.inventory.add(r,n,{source:'Smoke fixture'});s.updateInventory?.();},state.lacking);
        console.log(`NOTE supplyAndBuild: the King stood idle by site ${id}${Object.keys(state.lacking).length?`; the stores lacked ${JSON.stringify(state.lacking)} (added)`:''}; Build with King ordered again`);await order();}
      await page.waitForTimeout(500);}})().catch(async error=>{
    // Nightly --full, 2 Jan 2027: a timeout here (once locally in --stables) names the site, the King and the stores.
    const state=await page.evaluate(id=>{const s=window.__game.registry.get('application').scene,b=s.buildings.find(b=>b.id===id),k=s.character;return {building:b?{type:b.type,state:b.construction?.state??null,supply:b.materialSupply??null,ready:s.constructionSystem.materials.ready(b)}:null,king:{tile:k?.tile??null,cargo:k?.cargo??null,moving:!!(k?.nextTile||k?.path?.length),workflow:s.kingLogistics?.workflowSiteId??null,assignment:s.constructionSystem.assignments.get('king')??null,hp:k?.health??null},stock:Object.fromEntries(Object.keys(b?.materialSupply?.required??{}).map(r=>[r,s.inventory.count(r)])),dialogs:[...document.querySelectorAll('dialog[open]')].map(d=>d.id),paused:[...(s.pauseManager?.reasons??[])],speed:s.gameSpeed,day:s.gameTime?.day};},id).catch(e=>String(e));
    throw Error(`the King carries the materials to site ${id} and starts building: ${String(error?.message??error).split('\n')[0]} ${JSON.stringify(state)}`);});
  await page.waitForFunction(id=>window.__game.registry.get('application').scene.buildings.find(b=>b.id===id)?.construction?.state==='complete',id,{timeout:65000});
  console.log(`PASS physical construction and material delivery for site ${id}`);
}
export async function buildingUnlockGameplaySmoke(page){
  if(!await page.evaluate(()=>!!window.__game.registry.get('application').scene.buildingUnlocks))return;
  await page.evaluate(()=>{const s=window.__game.registry.get('application').scene;s.inventory.add('stone',10);window.__unlockStone=s.inventory.count('stone');/* E1: the Granary and Farmhouse are wooden (wood comes from the placeBlueprint top-up); the stone stays untouched */s.inventory.add('apple',8);s.updateInventory();});
  const granary=await placeBlueprint(page,'granary');
  await page.locator('#buildings-tab').click();await page.locator('[data-building-category="food"]').click();assert.equal(await page.locator('#farmhouse-choice').isDisabled(),false,'Food menu: never locked');assert.match(await page.locator('#farmhouse-availability').textContent(),/Needs a Granary to store food/);assert.match(await page.locator('#hunting_lodge-availability').textContent(),/Needs a Granary/);assert.equal(await page.locator('#hunting_lodge-availability.building-warning').count(),1,'red warning');await page.locator('#buildings-tab').click();
  await supplyAndBuild(page,granary);
  await page.locator('#buildings-tab').click();assert.equal(await page.locator('#farmhouse-choice').isDisabled(),false);assert.doesNotMatch(await page.locator('#hunting_lodge-availability').textContent(),/Needs/,'the warning goes with a completed Granary');assert.equal(await page.locator('#wheat_field-choice').isDisabled(),false);assert.match(await page.locator('#wheat_field-availability').textContent(),/Needs a Farmhouse/);await page.locator('#buildings-tab').click();
  const farm=await placeBlueprint(page,'farmhouse');
  const saved=await page.evaluate(()=>{const app=window.__game.registry.get('application');app.scene.pauseManager.set('test',true);return app.snapshot();});
  await page.evaluate(async state=>{const app=window.__game.registry.get('application'),ready=app.onGameReady.bind(app);window.__restored=false;app.onGameReady=s=>{ready(s);s.pauseManager.set('test',true);window.__restored=true;app.onGameReady=ready;};await app.load(state);},saved);
  await page.waitForFunction(()=>window.__restored);assert.deepEqual(await page.evaluate(()=>window.__game.registry.get('application').snapshot()),saved);
  assert.equal(await page.locator('#farmhouse-choice').isDisabled(),false);assert.match(await page.locator('#wheat_field-availability').textContent(),/Needs a Farmhouse/);await page.evaluate(()=>window.__game.registry.get('application').scene.pauseManager.set('test',false));
  await supplyAndBuild(page,farm);
  await page.locator('#buildings-tab').click();assert.doesNotMatch(await page.locator('#wheat_field-availability').textContent(),/Needs/);assert.doesNotMatch(await page.locator('#orchard-availability').textContent(),/Needs/);await page.locator('#buildings-tab').click();
  const field=await placeBlueprint(page,'wheat_field');
  // There is no completed-building demolition UI yet. Exercise the actual
  // world-change event with a consistent removal fixture, not a new mechanic.
  const removedFarm=await page.evaluate(id=>{const s=window.__game.registry.get('application').scene,b=s.buildings.find(b=>b.id===id),saved={...b,definition:undefined};s.buildings.splice(s.buildings.indexOf(b),1);for(const t of b.tiles)s.map[t.y][t.x]=s.terrainGrid[t.y][t.x];s.towerViews.get(id).destroy();s.towerViews.delete(id);s.events.emit('buildings:changed');return saved;},farm.id);
  await page.locator('#buildings-tab').click();assert.match(await page.locator('#wheat_field-availability').textContent(),/Needs a Farmhouse/);assert.equal(await page.locator('#orchard-choice').isDisabled(),false);await page.locator('#buildings-tab').click();
  assert.equal(await page.evaluate(id=>{const b=window.__game.registry.get('application').scene.buildings.find(b=>b.id===id);return b.farmId===null&&b.construction.workDone===0;},field.id),true);
  // Restore the same completed-house fixture after testing its removal. Goods
  // are unchanged; establishment must wait for the returned owner and a Farmer.
  await page.evaluate(saved=>{const s=window.__game.registry.get('application').scene,b={...saved,definition:s.objectRegistry.require(saved.type)};s.buildings.push(b);for(const t of b.tiles)s.map[t.y][t.x]=1;s.towerViews.set(b.id,s.createBuildingView(b.definition,b));s.events.emit('buildings:changed');const w=s.workerSystem.liveSubjects().find(w=>w.profession==='idle');if(!w||!s.workplaceSystem.assign(b,w))throw Error('No Farmer available for establishment');s.employment.release(w);s.workerSystem.commands.resume(w);},removedFarm);
  await clickBuilding(page,field.id);await page.locator('#construction-dialog[open]').waitFor();assert.equal(await page.locator('#construction-king-work').isDisabled(),true);assert.equal(await page.locator('#construction-king-work').isVisible(),false);await page.locator('#close-construction').click();
  await page.waitForFunction(id=>window.__game.registry.get('application').scene.buildings.find(b=>b.id===id)?.construction?.state==='complete',field.id,{timeout:60000});
  assert.equal(await page.evaluate(id=>{const s=window.__game.registry.get('application').scene;return s.farmingSystem.records.has(id)&&s.inventory.count('stone')===window.__unlockStone;},field.id),true);
  console.log('PASS actual Granary→Farmhouse physical supply/build, live unlocks and exact mid-blueprint Load; orphan waits, owner reconnects and a Farmer establishes the free field');
  await page.evaluate(()=>{const s=window.__game.registry.get('application').scene;s.inventory.add('stone',3);const need=s.objectRegistry.require('tower').cost.stone??0;if(s.inventory.count('stone')<need)s.inventory.add('stone',need-s.inventory.count('stone'));window.__towerStone=s.inventory.count('stone');s.updateInventory();
    // Reproduce a real staffing button covering the camera-centred anchor.
    const bounds=s.game.canvas.getBoundingClientRect(),control=document.createElement('button');control.id='native-blueprint-ui-obstruction';control.textContent='⚙';window.__blueprintUIHits=0;
    Object.assign(control.style,{position:'fixed',left:`${bounds.left+bounds.width/2-15}px`,top:`${bounds.top+bounds.height/2-15}px`,width:'30px',height:'30px',minWidth:'0',minHeight:'0',padding:'0',margin:'0',border:'0',zIndex:'10000',pointerEvents:'auto'});control.addEventListener('pointerdown',()=>window.__blueprintUIHits++);document.body.append(control);
  });
  let tower;try{tower=await placeBlueprint(page,'tower');assert.equal(await page.evaluate(()=>window.__blueprintUIHits),0,'Blueprint placement uses exposed canvas instead of clicking a UI overlay.');}
  finally{await page.evaluate(()=>{document.querySelector('#native-blueprint-ui-obstruction')?.remove();delete window.__blueprintUIHits;});}
  await clickBuilding(page,tower.id);await page.locator('#construction-dialog[open]').waitFor();await page.locator('#cancel-construction').click();assert.equal(await page.evaluate(id=>{const s=window.__game.registry.get('application').scene;return !s.buildings.some(b=>b.id===id)&&s.inventory.count('stone')===window.__towerStone;},tower.id),true);
  console.log('PASS actual unstarted blueprint cancellation restores the reserved price without duplicating materials');
}

// E2: the Asset Library button lives in the More panel of the top bar.
export async function openAssetLibrary(page){if(await page.locator('#hud-details').isHidden())await page.locator('#hud-details-toggle').click();await page.locator('#asset-library-button').click();}
