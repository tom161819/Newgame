import assert from 'node:assert/strict';

export async function unitCommandSmoke(page){
 const saved=await page.evaluate(()=>window.__game.registry.get('application').snapshot());
 const fixture=await page.evaluate(()=>{
  const s=window.__game.registry.get('application').scene;s.workerSystem.unsubscribe();s.employment.setEnabled(false);s.fog.setEnabled(false);
  for(const w of s.workerSystem.liveSubjects())s.workerSystem.commands.hold(w);
  const occupied=new Set(s.reservedTiles().map(t=>`${t.x},${t.y}`));let room;
  for(let y=8;y<85&&!room;y++)for(let x=8;x<85&&!room;x++){
   let clear=true;for(let dy=0;dy<9;dy++)for(let dx=0;dx<9;dx++)if(s.map[y+dy]?.[x+dx]!==0||s.resourceOccupancy.has(`${x+dx},${y+dy}`)||occupied.has(`${x+dx},${y+dy}`))clear=false;
   if(clear)room={x,y};
  }
  if(!room)throw Error('No clear command smoke room');
  const ws=[0,2,4].map(dy=>s.workerSystem.create({x:room.x+1,y:room.y+1+dy}));for(const w of ws)s.workerSystem.commands.hold(w);
  const visitor=s.workerSystem.create({x:room.x+1,y:room.y+7},{isSubject:false});visitor.aiCooldown=1e8;
  s.worldCamera.following=false;s.worldCamera.panTarget=null;const c=s.cameras.main;c.setZoom(1.3).centerOn(ws[1].view.x+35,ws[1].view.y);c.preRender();s.refreshVisibility();
  return {ids:ws.map(w=>w.id),visitor:visitor.id,target:{x:room.x+6,y:room.y+4}};
 });
 const screen=async(id,feet=false)=>page.evaluate(({id,feet})=>{const s=window.__game.registry.get('application').scene,w=s.workerSystem.workers.get(id),c=s.cameras.main,r=s.game.canvas.getBoundingClientRect(),p={x:w.view.x,y:w.view.y-(feet?0:12)};return{x:r.x+((p.x-c.scrollX-c.width/2)*c.zoom+c.width/2)*r.width/c.width,y:r.y+((p.y-c.scrollY-c.height/2)*c.zoom+c.height/2)*r.height/c.height};},{id,feet});
 // #120: one click opens the villager's compact detail at once (docked, not modal); its icon commands use UnitCommands.
 const name=id=>page.evaluate(id=>window.__game.registry.get('application').scene.workerSystem.workers.get(id).fullName,id); // the detail shows the full name (m-obyvatele-jmena-spanek-pohyb)
 let p=await screen(fixture.ids[0]);await page.mouse.click(p.x,p.y);await page.locator('#unit-dialog[open]').waitFor();
 assert.deepEqual(await page.evaluate(()=>[...window.__game.registry.get('application').scene.unitSelection.ids]),[fixture.ids[0]]);assert.equal(await page.locator('#unit-name').textContent(),await name(fixture.ids[0]));
 assert.equal(await page.locator('#unit-dialog').evaluate(d=>d.matches(':modal')),false,'no modal backdrop over the map');assert.equal(await page.locator('#unit-command-bar').isHidden(),true,'no extra selection step');
 const box=await page.locator('#unit-dialog').boundingBox();assert.ok(box.width<=360,`compact panel ${box.width}px`);
 const hold=page.locator('#unit-dialog [data-unit-command="hold"]'),resume=page.locator('#unit-dialog [data-unit-command="resume"]');
 assert.deepEqual([await hold.getAttribute('aria-pressed'),await hold.isDisabled(),await resume.isDisabled(),await hold.getAttribute('aria-label')],['true',true,false,'Hold Here'],'the held villager: Hold active, Resume available');
 await resume.hover();await page.waitForTimeout(250);if(process.env.UNIT_SHOT)await page.screenshot({path:process.env.UNIT_SHOT});assert.equal(await resume.evaluate(b=>getComputedStyle(b,'::after').opacity),'1','tooltip on hover');assert.equal(await resume.evaluate(b=>getComputedStyle(b,'::after').content),'"Resume Previous Job"');
 await resume.click();assert.equal(await page.evaluate(id=>window.__game.registry.get('application').scene.workerSystem.workers.get(id).commandState.state,fixture.ids[0]),'Working');assert.deepEqual([await hold.getAttribute('aria-pressed'),await resume.isDisabled()],['false',true]);
 await hold.focus();await page.keyboard.press('Enter');assert.equal(await page.evaluate(id=>window.__game.registry.get('application').scene.workerSystem.workers.get(id).commandState.state,fixture.ids[0]),'Holding');
 p=await screen(fixture.ids[1]);await page.mouse.click(p.x,p.y);await page.waitForFunction(id=>window.__game.registry.get('application').scene.unitPanel.unit?.id===id,fixture.ids[1]);assert.equal(await page.locator('#unit-name').textContent(),await name(fixture.ids[1]),'a click on another villager switches the detail');
 await page.keyboard.press('Escape');await page.locator('#unit-dialog:not([open])').waitFor({state:'attached'});
 for(const zoom of [.65,1.3]){
  // Nightly --full, 2 Jan 2027: in the chain the camera had moved since the start, and at zoom 1.3 the upper corner of
  // the box lay under the top bar (#inventory-items), so the drag never reached the map and nobody was selected. The
  // camera is centred on the three villagers before each box.
  await page.evaluate(({zoom,ids})=>{const s=window.__game.registry.get('application').scene,v=ids.map(id=>s.workerSystem.workers.get(id).view);s.unitSelection.clear();s.worldCamera.following=false;s.worldCamera.panTarget=null;s.cameras.main.setZoom(zoom).centerOn(v.reduce((n,p)=>n+p.x,0)/v.length,v.reduce((n,p)=>n+p.y,0)/v.length);s.cameras.main.preRender();},{zoom,ids:fixture.ids});
  const points=await Promise.all(fixture.ids.map(id=>screen(id,true))),a={x:Math.min(...points.map(p=>p.x))-24*zoom,y:Math.min(...points.map(p=>p.y))-32*zoom},b={x:Math.max(...points.map(p=>p.x))+24*zoom,y:Math.max(...points.map(p=>p.y))+8*zoom};
  await page.mouse.move(a.x,a.y);await page.mouse.down();await page.mouse.move(b.x,b.y,{steps:8});await page.mouse.up();
  await page.waitForFunction(n=>window.__game.registry.get('application').scene.unitSelection.ids.size>=n,fixture.ids.length,{timeout:5000}).catch(()=>{});
  assert.deepEqual((await page.evaluate(()=>[...window.__game.registry.get('application').scene.unitSelection.ids])).sort(),[...fixture.ids].sort(),`a box drawn at zoom ${zoom} selects the three villagers ${JSON.stringify(await page.evaluate(({a,b})=>{const at=p=>{const e=document.elementFromPoint(p.x,p.y);return e?`${e.tagName}#${e.id}.${String(e.className).slice(0,40)}`:null;},r=document.querySelector('canvas').getBoundingClientRect(),s=window.__game.registry.get('application').scene;return {a,b,atA:at(a),atB:at(b),canvas:[r.x,r.y,r.width,r.height],window:[innerWidth,innerHeight],dialogs:[...document.querySelectorAll('dialog[open]')].map(d=>d.id),buildMode:!!s.buildMode,tool:s.rockMiningTool?.active?.()??null,pavement:s.pavementTool?.active?.()??null};},{a,b}))}`);
 }
 const kingBefore=await page.evaluate(()=>window.__game.registry.get('application').scene.character.tile);
 await page.evaluate(id=>{window.__commandFirst=id;},fixture.ids[0]);
 const destination=await page.evaluate(tile=>{const s=window.__game.registry.get('application').scene,w=s.workerSystem.workers.get(window.__commandFirst),c=s.cameras.main,r=s.game.canvas.getBoundingClientRect(),dx=tile.x+.5-w.position.x,dy=tile.y+.5-w.position.y,p={x:w.view.x+(dx-dy)*32,y:w.view.y+(dx+dy)*16};return{x:r.x+((p.x-c.scrollX-c.width/2)*c.zoom+c.width/2)*r.width/c.width,y:r.y+((p.y-c.scrollY-c.height/2)*c.zoom+c.height/2)*r.height/c.height};},fixture.target);
 await page.mouse.click(destination.x,destination.y,{button:'right'});
 await page.waitForFunction(ids=>{const s=window.__game.registry.get('application').scene;return ids.every(id=>s.workerSystem.workers.get(id).commandState.state==='Holding');},fixture.ids,{timeout:25000});
 const held=await page.evaluate(ids=>{const s=window.__game.registry.get('application').scene;return ids.map(id=>{const w=s.workerSystem.workers.get(id);return {tile:w.tile,goal:w.commandState.goal};});},fixture.ids);assert.ok(held.every(w=>JSON.stringify(w.tile)===JSON.stringify(w.goal)));assert.equal(new Set(held.map(w=>JSON.stringify(w.tile))).size,3);
 assert.deepEqual(await page.evaluate(()=>window.__game.registry.get('application').scene.character.tile),kingBefore);
 await page.keyboard.press('Escape');assert.equal(await page.locator('#unit-command-bar').isHidden(),true);await page.waitForTimeout(1200);assert.deepEqual(await page.evaluate(ids=>ids.map(id=>window.__game.registry.get('application').scene.workerSystem.workers.get(id).tile),fixture.ids),held.map(w=>w.tile));
 await page.evaluate(ids=>{const s=window.__game.registry.get('application').scene;s.unitSelection.set(ids.map(id=>s.workerSystem.workers.get(id)));},fixture.ids);await page.locator('#unit-command-bar [data-unit-command="resume"]').click();assert.ok(await page.evaluate(ids=>ids.every(id=>window.__game.registry.get('application').scene.workerSystem.workers.get(id).commandState.state==='Working'),fixture.ids));
 await page.evaluate(async state=>{const app=window.__game.registry.get('application');window.__commandReady=false;const original=app.onGameReady.bind(app);app.onGameReady=s=>{original(s);window.__commandReady=true;app.onGameReady=original;};await app.load(state);},saved);await page.waitForFunction(()=>window.__commandReady);
 console.log('PASS C05: real mouse selection and drag at two zooms, distinct group targets, right-click Move/Hold, Escape deselect, one-click docked detail with icon Hold/Resume, tooltips and switching, Resume; king unchanged');
}
