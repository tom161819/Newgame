import assert from 'node:assert/strict';

// m-hrad-urovne (0.137.0, owner 15 Nov 2026): the Castle of a new game is level 1, the wooden hall. In a real page it
// draws the approved level sprite (`art-l1`) on a 4 x 4 footprint, without the stone keep's front battlement layer and
// its lights, and the King cannot climb it. The stone keep 3 x 3 with a platform (castle-keep v1) stays only for a
// Castle of an older save without a level, which a new game cannot make. Screenshot: SMOKE_SHOTS/castle-level-1.png.
export async function castleArtSmoke(context,url,instrument){
  const page=await context.newPage();await instrument?.(page);
  try{
    await page.goto(url);await page.locator('#new-game:not([disabled])').click();await page.locator('#setup-world-code').fill('MKW6-1555155555555555-1');await page.locator('#start-game').click();
    await page.waitForFunction(()=>window.__game?.registry.get('application').scene?.towerViews);
    await page.locator('#help-dialog').waitFor({timeout:10000});await page.evaluate(()=>{const d=document.querySelector('#help-dialog');if(d)d.open=false;});
    await page.waitForFunction(()=>{const s=window.__game.registry.get('application').scene;return s.textures.exists(s.assets.key('castle','art-l1'));},null,{timeout:20000});
    const view=await page.evaluate(()=>{const s=window.__game.registry.get('application').scene,c=s.buildings.find(b=>b.type==='castle'),v=s.towerViews.get(c.id),d=c.definition;
      return {level:c.level,sprite:v.back?.sprite?.texture?.key??null,expected:s.assets.key('castle','art-l1'),front:v.front?.sprite?.texture?.key??null,width:d.width,height:d.height,
        interactions:[...(d.interactions??[])],lights:(d.lights??[]).length,platform:d.platform??null,id:c.id};});
    assert.equal(view.level,1,`the start Castle is level 1: ${JSON.stringify(view)}`);
    assert.equal(view.sprite,view.expected,`the level 1 sprite: ${JSON.stringify(view)}`);
    assert.equal(view.front,null,'a levelled Castle has no front battlement layer');
    assert.deepEqual([view.width,view.height],[4,4],'level 1 stands on 4 x 4 tiles');
    assert.deepEqual(view.interactions,[],'the King cannot climb the wooden hall');
    assert.equal(view.lights,0);assert.equal(view.platform,null);
    // An "enter" command changes nothing: the King stays on the ground.
    await page.evaluate(id=>{const s=window.__game.registry.get('application').scene;s.character.command({kind:'enter',tower:s.buildings.find(b=>b.id===id)});},view.id);
    await page.waitForTimeout(1500);
    const state=await page.evaluate(()=>String(window.__game.registry.get('application').scene.character.state));
    assert.doesNotMatch(state,/tower|platform/i,`the King is not on the Castle (${state})`);
    if(process.env.SMOKE_SHOTS){await page.evaluate(()=>{const s=window.__game.registry.get('application').scene;s.cameras.main.setZoom(1.4);s.cameras.main.centerOn(s.player.x,s.player.y);});await page.waitForTimeout(700);await page.screenshot({path:`${process.env.SMOKE_SHOTS}/castle-level-1.png`});}
    console.log('PASS Castle level 1: approved level sprite on 4 x 4 tiles, no front layer or lights, the King stays on the ground');
  }finally{await page.close();}
}
