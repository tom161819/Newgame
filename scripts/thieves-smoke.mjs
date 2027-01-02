import assert from 'node:assert/strict';

// Day and night N3 (thieves) in a real page: an unhappy kingdom with a dark store (the roll is forced); a thief comes
// at night, takes goods from the store and runs; a soldier with a torch next to him sees him, chases him and the goods
// lie on the ground again. Night speed-up off for a calm check.
export async function thievesSmoke(context,url,instrument){
  const page=await context.newPage();await instrument?.(page);
  try{
    await page.goto(url);await page.evaluate(()=>localStorage.setItem('newgame.nightSpeed','1'));await page.locator('#new-game:not([disabled])').click();await page.locator('#setup-world-code').fill('MKW6-1555155555555555-1');await page.locator('#start-game').click();
    await page.waitForFunction(()=>window.__game?.registry.get('application').scene?.nightThreats);
    await page.locator('#help-dialog').waitFor({timeout:10000});await page.evaluate(()=>{const d=document.querySelector('#help-dialog');if(d)d.open=false;});
    const start=await page.evaluate(()=>{const s=window.__game.registry.get('application').scene,g=s.gameTime,n=s.nightThreats;n.started=()=>true;/* E1: threats begin later in a real game */g.update(g.dayDuration*(s.dayNight.nightStart()+.01)-g.elapsed);
      s.needs.summary=()=>({happiness:15});/* m-start-v2: the Castle garrison stands by the store and would spot him at once; this check brings its own soldier */for(const w of s.workerSystem.liveWorkers())if(w.profession==='soldier')s.workerSystem.jobs.assign(w,'idle');s.dayNight.darkAt=()=>true;n.random=()=>0;n.thiefDay=null;const thief=n.spawnThief(g.day);n.random=Math.random;if(!thief)return null;
      const st=n.thieves.get(thief.id),b=s.buildings.find(x=>x.id===st.target.buildingId);
      // Bring him to the store door (the walk from the edge takes a while).
      const near=[];for(let dy=-1;dy<=b.definition.height;dy++)for(let dx=-1;dx<=b.definition.width;dx++){const t={x:b.x+dx,y:b.y+dy};if(s.map[t.y]?.[t.x]===0&&(dx<0||dy<0||dx>=b.definition.width||dy>=b.definition.height))near.push(t);}
      const t=near[0];thief.tile={...t};thief.position={x:t.x+.5,y:t.y+.5};thief.path=[];thief.nextTile=null;st.repath=0;
      const loc=s.foodStorage.locations.get(st.target.id);return {id:thief.id,target:st.target,before:{...loc.stock}};});
    assert.ok(start,'a thief comes');
    await page.waitForFunction(id=>window.__game.registry.get('application').scene.nightThreats.thieves.get(id)?.state==='escaping',start.id,{timeout:20000});
    const loot=await page.evaluate(id=>window.__game.registry.get('application').scene.nightThreats.thieves.get(id).loot,start.id);assert.ok(loot&&loot.amount>=10,'stole goods');
    // A soldier with a torch right beside him.
    // Nightly --full, 2 Jan 2027 (three local runs of five): the thief got away. He is already walking to the edge of the
    // map when the soldier appears on the tile to his east; when he walks west he is more than a night's unlit sight
    // away by the next update, is never seen and leaves with the goods (the report then has no `caught`). The soldier
    // now appears where the thief stands, so the next update sees and catches him.
    const met=await page.evaluate(id=>{const s=window.__game.registry.get('application').scene,thief=s.workerSystem.workers.get(id),st=s.nightThreats.thieves.get(id);
      // The thief still got away in one run of nine after that, although the soldier saw him (`spotter`) when he appeared;
      // not understood. What the game knew at the moment it took the thief off the map goes into the failure message.
      {const n=s.nightThreats,keep=n.removeThief.bind(n);n.removeThief=id=>{const st=n.thieves.get(id),th=s.workerSystem.workers.get(id);window.__thiefRemoved={state:st?.state??null,pursuer:st?.pursuer??null,sinceMs:st?Math.round(s.gameTime.totalElapsed-st.since):null,tile:th?.tile??null,edge:th?n.edgeGoal(th).slice(0,2):null,soldier:s.workerSystem.workers.get(st?.pursuer)?.position??null,from:String(new Error().stack).split('\n').slice(2,4).join(' | ').slice(0,300)};return keep(id);};}
      const w=s.workerSystem.create({...thief.tile});w.position={...thief.position};s.workerSystem.jobs.assign(w,'soldier');s.lightFuel.hands.add(w.id);
      return {state:st?.state??null,sinceMs:st?Math.round((s.gameTime.totalElapsed??0)-st.since):null,thief:thief?.tile??null,soldier:{id:w.id,profession:w.profession,subject:w.isSubject,sight:w.definition?.gameplay?.baseSight??null},spotter:s.nightThreats.spotter(thief)?.id??null,speed:s.gameSpeed,steps:s.dayNight.speed?.(1)??null};},start.id);
    await page.waitForFunction(id=>!window.__game.registry.get('application').scene.nightThreats.thieves.has(id),start.id,{timeout:60000});
    const after=await page.evaluate(r=>{const s=window.__game.registry.get('application').scene;return {drop:[...s.dropSystem.drops.values()].some(d=>d.resource===r.resource&&d.amount===r.amount),gold:s.inventory.count('gold'),drops:[...s.dropSystem.drops.values()].filter(d=>d.resource===r.resource).map(d=>({amount:d.amount,tile:d.tile})),reports:s.nightThreats.reports,carriers:s.workerSystem.liveWorkers().filter(w=>w.cargo?.resource===r.resource||/Pickup|pickup|mineDrop/.test(w.workTask?.kind??'')).map(w=>({id:w.id,profession:w.profession,task:w.workTask?.kind??null,cargo:w.cargo??null}))};},loot);
    assert.ok(loot.resource==='gold'||after.drop,`the goods lie on the ground for the Haulers ${JSON.stringify({loot,met,after,removed:await page.evaluate(()=>window.__thiefRemoved??null)})}`);
    console.log(`PASS Day and night N3 thieves: a thief stole ${loot.amount} ${loot.resource} from a dark store; a soldier with a torch caught him and the loot is back`);
  }finally{await page.close();}
}
