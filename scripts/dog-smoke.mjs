import assert from 'node:assert/strict';
import { tameChance } from '../src/data/domesticAnimals.js';

// Domestic animals Z2 in a real page: a stray dog near the castle, a click opens its panel, "Try to tame" with a
// Hunter (dice fixed for the smoke), the dog joins the Hunter and the hunting bonus applies.
export async function dogSmoke(context,url,instrument){
  const page=await context.newPage();await instrument?.(page);
  try{
    await page.goto(url);await page.locator('#new-game:not([disabled])').click();await page.locator('#setup-world-code').fill('MKW6-1555155555555555-1');await page.locator('#start-game').click();
    await page.waitForFunction(()=>window.__game?.registry.get('application').scene?.domestic);
    await page.locator('#help-dialog').waitFor({timeout:10000});await page.evaluate(()=>{const d=document.querySelector('#help-dialog');if(d)d.open=false;});
    const setup=await page.evaluate(()=>{const s=window.__game.registry.get('application').scene,d=s.domestic,w=s.workerSystem.liveWorkers()[0];w.profession='hunter';
      d.random=()=>.01;d.nextDogAt=0;d.update(16);const dog=[...d.dogs.values()].find(g=>g.state==='stray');const k=s.character.tile,things=[...s.resources.values()].map(v=>v.getData('object')).filter(Boolean),clear=t=>s.map[t.y]?.[t.x]===0&&!things.some(o=>Math.hypot(o.x-t.x,o.y-t.y)<4)&&!s.buildings.some(b=>Math.hypot(b.x-t.x,b.y-t.y)<6);
      // The dog stands on open grass near the King: two tiles below him a grove grows in this world since the fair
      // start (generator 2), and a click there took the tree in front of the dog.
      let spot=null;for(let r=2;r<=10&&!spot;r++)for(const [dx,dy] of [[r,r],[r,0],[0,r],[r,-r],[-r,r],[-r,0],[0,-r],[-r,-r]]){const t={x:k.x+dx,y:k.y+dy};if(clear(t)){spot=t;break;}}if(!spot)throw Error('No open grass near the King for the stray dog.');
      dog.x=spot.x+.5;dog.y=spot.y+.5;dog.home={x:dog.x,y:dog.y};dog.target=null;dog.wait=99;
      s.fog?.setEnabled?.(false);if(s.worldCamera)s.worldCamera.following=false;s.domesticViews.update(16);s.cameras.main.centerOn(dog.view.x,dog.view.y);return {dog:dog.id,hunter:w.id,level:d.huntingLevel(w)};});
    await page.waitForTimeout(400);
    const point=await page.evaluate(id=>{const s=window.__game.registry.get('application').scene,g=s.domestic.dogs.get(id),cam=s.cameras.main,r=s.game.canvas.getBoundingClientRect();s.domesticViews.update(16);
      return {x:r.left+(g.view.x-cam.worldView.x)*cam.zoom*(r.width/s.game.canvas.width),y:r.top+(g.view.y-8-cam.worldView.y)*cam.zoom*(r.height/s.game.canvas.height)};},setup.dog);
    await page.mouse.click(point.x,point.y);await page.locator('#cat-dialog[open]').waitFor({timeout:5000});
    assert.match(await page.locator('#cat-details').textContent(),/stray dog/i);
    // Nightly --full, 2 Jan 2027 (GitHub run 53249791227 and one local run waited for "28 %" in vain; the scenario passes
    // in most runs): 28 % is the chance of a Hunter of level 1, so the expected number now follows the level of the
    // resident made a Hunter, and a timeout names the offered Hunters and the window's text. Cause not proven.
    const chance=`${Math.round(tameChance(setup.level)*100)} %`;
    await page.waitForFunction(({id,chance})=>(document.querySelector(`[data-dog-hunter="${id}"]`)?.textContent??'').includes(chance),{id:setup.hunter,chance},{timeout:5000}).catch(async error=>{
      const state=await page.evaluate(id=>{const s=window.__game.registry.get('application').scene,w=s.workerSystem.workers.get(id);return {buttons:[...document.querySelectorAll('[data-dog-hunter]')].map(b=>[b.dataset.dogHunter,b.textContent]),details:document.querySelector('#cat-details')?.textContent.slice(0,300),hunter:w?{profession:w.profession,alive:w.isAlive,level:s.domestic.huntingLevel(w)}:null,free:s.domestic.freeHunters().map(h=>h.id),dogs:[...s.domestic.dogs.values()].map(g=>({id:g.id,state:g.state,tried:!!g.tried,tamer:g.tamerId??null,leaving:!!g.leaving}))};},setup.hunter).catch(e=>String(e));
      throw Error(`the stray dog's window offers the Hunter with ${chance}: ${String(error?.message??error).split('\n')[0]} ${JSON.stringify({setup,state})}`);});
    if(process.env.SMOKE_SHOTS)await page.screenshot({path:`${process.env.SMOKE_SHOTS}/stray-dog.png`});
    await page.locator(`[data-dog-hunter="${setup.hunter}"]`).click();
    await page.waitForFunction(id=>window.__game.registry.get('application').scene.domestic.dogs.get(id)?.state==='owned',setup.dog,{timeout:60000});
    const owned=await page.evaluate(({dog,hunter})=>{const s=window.__game.registry.get('application').scene,d=s.domestic,w=s.workerSystem.workers.get(hunter),g=d.dogs.get(dog);
      for(let i=0;i<50;i++)d.update(100);return {hunter:g.hunterId,speed:w.speedFactor,damage:w.damageFactor,near:Math.hypot(g.x-w.position.x,g.y-w.position.y)};},setup);
    assert.equal(owned.hunter,setup.hunter);assert.ok(owned.near<=3,`the dog stays with its Hunter (${owned.near})`);assert.equal(owned.speed,1.3);assert.equal(owned.damage,1.5);
    console.log(`PASS Domestic animals Z2: a stray dog clicked, tamed by a Hunter (${chance} shown, dice fixed), it follows him and the hunting bonus applies`);
  }finally{await page.close();}
}
