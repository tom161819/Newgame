import assert from 'node:assert/strict';

// #129: Settings → "Brightness of explored areas outside sight". The real slider repaints remembered ground and rocks live;
// unexplored ground stays black, the area in sight is untouched, the choice is kept per browser and never saved.
export async function memoryBrightnessSmoke(page,{screenshot=null}={}){
  await page.evaluate(()=>{try{const d=JSON.parse(localStorage.getItem('newgame.settings')??'{}');delete d.memoryBrightness;localStorage.setItem('newgame.settings',JSON.stringify(d));}catch{}
    const s=window.__game.registry.get('application').scene;s.pauseManager.set('brightness-smoke',true);window.__brightnessSmoke={position:{...s.character.position},fog:s.fog.enabled,exploration:s.fog.explorationEnabled,subjects:s.fog.providers.get('subjects')};
    s.fog.providers.delete('subjects');s.fog.update();});
  await page.locator('#settings-button').click();await page.locator('#fog-toggle').check();await page.locator('#exploration-toggle').check();
  assert.equal(await page.locator('#memory-brightness').inputValue(),'30');assert.equal(await page.locator('#memory-brightness-value').textContent(),'30 %');
  // Explore a patch away from the king, then come back: it is remembered (explored) but outside sight.
  const tiles=await page.evaluate(()=>{const s=window.__game.registry.get('application').scene,home={...s.character.position},king={...s.character.tile};
    s.character.position={x:king.x+28.5,y:king.y+.5};s.refreshVisibility();s.character.position=home;s.refreshVisibility();
    const remembered={x:king.x+30,y:king.y},unknown={x:Math.min(98,king.x+45),y:Math.min(98,king.y+40)};return {king,remembered,unknown,states:[s.fog.state(king),s.fog.state(remembered),s.fog.state(unknown)]};});
  assert.deepEqual(tiles.states,[2,1,0],JSON.stringify(tiles));
  const set=async value=>{await page.locator('#memory-brightness').evaluate((e,v)=>{e.value=String(v);e.dispatchEvent(new Event('input',{bubbles:true}));},value);
    return page.evaluate(async tiles=>{await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));const s=window.__game.registry.get('application').scene;
      const pixel=tile=>{const texture=s.terrain.chunkTexture(Math.floor(tile.x/10),Math.floor(tile.y/10)),p={x:3200+(tile.x-tile.y)*32,y:128+(tile.x+tile.y+1)*16};return Array.from(s.textures.get(texture.key).getContext().getImageData(p.x-texture.x,p.y-texture.y,1,1).data);};
      const stale=[...s.terrain.chunks.keys()].filter(k=>s.terrain.dirtyChunks.has(k));
      return {stale,fog:s.fog.memoryBrightness,king:pixel(tiles.king),remembered:pixel(tiles.remembered),unknown:pixel(tiles.unknown),states:[s.fog.state(tiles.king),s.fog.state(tiles.remembered),s.fog.state(tiles.unknown)],label:document.querySelector('#memory-brightness-value').textContent};},tiles);};
  const sum=p=>p[0]+p[1]+p[2],shots=[];
  const shot=async value=>{if(!screenshot)return;const path=screenshot.replace(/(\.png)?$/,`-${value}.png`);await page.locator("#close-settings").click();await page.waitForTimeout(400);await page.screenshot({path});shots.push(path);await page.locator('#settings-button').click();};
  // #126: the real canvas pixels of a remembered rock are muted like the ground around it; a rock in sight stays lit.
  // Nightly --full, 2 Jan 2027 (GitHub run 53279105392, the first to get here; Canvas only, so never seen on WebGL): no
  // remembered rock was on screen. The camera stood wherever the scenario before left it; it is now put halfway
  // between the King and the remembered patch 28 tiles east of him, the pixels are read after two frames and the
  // camera goes back. SMOKE_RENDERER=canvas reproduces it locally.
  await set(30);const rockPixels=await page.evaluate(async tiles=>{const s=window.__game.registry.get('application').scene,c=s.cameras.main,ctx=s.game.canvas.getContext('2d');if(!ctx)return null;
    const kept={following:s.worldCamera.following,zoom:c.zoom,x:c.scrollX,y:c.scrollY},mid={x:(tiles.king.x+tiles.remembered.x)/2,y:(tiles.king.y+tiles.remembered.y)/2};
    s.worldCamera.following=false;s.worldCamera.panTarget=null;c.setZoom(.8).centerOn(s.map.length*32+(mid.x-mid.y)*32,128+(mid.x+mid.y+1)*16);c.preRender();s.refreshVisibility();await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
    const read=img=>{const b=img.getBounds(),x=Math.round((b.centerX-c.worldView.x)*c.zoom),y=Math.round((b.centerY-c.worldView.y)*c.zoom);if(x<320||y<0||x>=c.width||y>=c.height)return null;const d=ctx.getImageData(x,y,1,1).data;return d[0]+d[1]+d[2];};
    const out={1:[],2:[]};for(const [k,img]of s.terrain.tiles){const [x,y]=k.split(',').map(Number),state=s.fog.displayState({x,y}),v=img.visible?read(img):null;if(v!==null&&out[state])out[state].push(v);}
    c.setZoom(kept.zoom);c.setScroll(kept.x,kept.y);s.worldCamera.following=kept.following;c.preRender();s.refreshVisibility();return out;},tiles);
  const avg=a=>Math.round(a.reduce((x,y)=>x+y,0)/a.length);
  if(rockPixels){assert.ok(rockPixels[1].length&&rockPixels[2].length,`rocks on screen in sight and remembered ${JSON.stringify(rockPixels)}`);
    assert.ok(avg(rockPixels[1])*2<avg(rockPixels[2]),`remembered rocks are not lit like rocks in sight ${JSON.stringify(rockPixels)}`);}
  const low=await set(15);await shot(15);const normal=await set(30);await shot(30);const high=await set(90);await shot(90);
  assert.deepEqual([low.fog,normal.fog,high.fog],[.15,.3,.9]);assert.equal(high.label,'90 %');
  assert.ok(sum(low.remembered)<sum(normal.remembered)&&sum(normal.remembered)*2<sum(high.remembered),`remembered ground follows the slider ${JSON.stringify([low.remembered,normal.remembered,high.remembered])}`);
  for(const r of [low,normal,high]){assert.deepEqual(r.stale,[],'every shown chunk is repainted at once, although Settings pause the game');assert.deepEqual(r.unknown,[0,0,0,255],'unexplored ground stays black');assert.deepEqual(r.king,low.king,'the area in sight is not darkened');assert.deepEqual(r.states,[2,1,0],'the slider reveals nothing');}
  // Remembered rocks use the same brightness.
  const rocks=await page.evaluate(()=>{const s=window.__game.registry.get('application').scene,t=s.terrain;return [...t.tiles.entries()].map(([k,img])=>{const [x,y]=k.split(',').map(Number);return {state:s.fog.displayState({x,y}),texture:img.texture.key};});});
  assert.ok(rocks.every(r=>r.state===1?r.texture.startsWith('memory-texture:0.9:'):!r.texture.startsWith('memory-texture:')),`remembered rocks are muted copies, rocks in sight the original art ${JSON.stringify(rocks.filter(r=>r.state===1?!r.texture.startsWith("memory-texture:0.9:"):r.texture.startsWith("memory-texture:")).slice(0,6))}`);
  const kept=await page.evaluate(()=>({stored:JSON.parse(localStorage.getItem('newgame.settings')).memoryBrightness,saved:'memoryBrightness' in window.__game.registry.get('application').snapshot().settings}));
  assert.deepEqual(kept,{stored:.9,saved:false},'kept in this browser, never in a save');
  await page.locator('#memory-brightness-reset').click();assert.equal(await page.locator('#memory-brightness').inputValue(),'30');assert.equal(await page.evaluate(()=>window.__game.registry.get('application').scene.fog.memoryBrightness),.3);
  const original=await page.evaluate(()=>window.__brightnessSmoke);await page.locator('#fog-toggle').setChecked(original.fog);await page.locator('#exploration-toggle').setChecked(original.exploration);await page.locator('#close-settings').click();
  await page.evaluate(()=>{const s=window.__game.registry.get('application').scene;if(window.__brightnessSmoke.subjects)s.fog.providers.set('subjects',window.__brightnessSmoke.subjects);s.fog.update();s.pauseManager.set('brightness-smoke',false);delete window.__brightnessSmoke;try{const d=JSON.parse(localStorage.getItem('newgame.settings')??'{}');delete d.memoryBrightness;localStorage.setItem('newgame.settings',JSON.stringify(d));}catch{}});
  console.log(`PASS fog brightness slider: remembered ground ${sum(low.remembered)}→${sum(normal.remembered)}→${sum(high.remembered)} at 15/30/90 %, ${rockPixels?`remembered rocks ${avg(rockPixels[1])} vs ${avg(rockPixels[2])} in sight on the real canvas`:'rocks muted'}, unexplored black, sight untouched, kept per browser, never saved, Default resets${shots.length?`; screenshots ${shots.join(', ')}`:''}`);
}
