// One-time sync of the existing woodcuts and rules. No Node runtime in Godot.
import {readFileSync,writeFileSync} from 'node:fs'
import * as game from '../src/game.ts'
import {summits,names,levels,seas,tideNames} from '../src/island.ts'
import * as stamps from '../src/art.ts'
import {keeperPrint,relicPrint,foePrint} from '../src/prints.ts'
const file=(name,data)=>writeFileSync('godot/'+name,data)
const tables={summits,names,levels,seas,tideNames}
for(const k of ['weapons','paths','foes','keepers','conditions','priorities','events','relics','waves','weights','rarity'])tables[k]=game[k]
file('game/book.gd','# Synchronized by tools/prints.mjs\nextends RefCounted\n\n'+Object.entries(tables).map(([name,v])=>'const '+name.toUpperCase()+' = '+JSON.stringify(v,null,'\t')).join('\n')+'\n')
function svg(name,s){
 const box=s.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number)
 s=s.replace('xmlns="http://www.w3.org/2000/svg"','').replace('<svg ',`<svg xmlns="http://www.w3.org/2000/svg" width="${Math.round(box[2]*3)}" height="${Math.round(box[3]*3)}" `)
  .replaceAll('var(--paper)','#fff0cb').replaceAll('var(--pigment)','#e79845').replaceAll('currentColor','#102932').replaceAll('class="pale"','fill="#fff0cb"')
 if (name === 'landingFlag') s=s.replace('viewBox="0 0 36 32" fill="#102932"', 'viewBox="0 0 36 32" fill="#fff0cb"')
 file('ui/'+name+'.svg',s)
}
svg('crest',readFileSync('src/crest.svg','utf8'))
for(const k of ['coin','heart','skull','landingFlag','tideClock','compass'])svg(k,stamps[k])
stamps.art.forEach((s,i)=>svg('weapon'+i,s))
stamps.arsenal.forEach((a,i)=>a.forEach((s,j)=>svg('upgrade'+i+j,s)))
game.foes.forEach((_,i)=>svg('foe'+i,foePrint(i)))
Object.keys(game.keepers).forEach((k,i)=>svg('keeper'+i,keeperPrint(k)))
Object.keys(game.relics).forEach((k,i)=>svg('relic'+i,relicPrint(k)))
