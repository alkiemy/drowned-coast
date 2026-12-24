// Gather the original painted components for Blender. Coordinates remain Y-up
// until the Blender import. Each independently moving part gets its own pivot.
import {writeFileSync} from 'node:fs'
import {Group} from 'three'
import {bake,pine,gull} from '../../src/models.ts'
import {enemyModel} from '../../src/crew.ts'
import {pad,towerModel} from '../../src/towers.ts'
import {paths} from '../../src/game.ts'
import {landmark} from '../../src/landmarks.ts'
import {landmarks} from '../../src/island.ts'
import {lighthouse} from '../../src/beacon.ts'

const parts={}
function add(name, mesh, scale=1){
  const {position,color}=mesh.geometry.attributes
  const round=x=>Math.round(x*100000)/100000
  parts[name]={xyz:Array.from(position.array,v=>round(v*scale)),rgb:Array.from(color.array,round)}
}
add('Beacon',lighthouse())
add('Plinth',pad(false))
add('High',pad(true))
for(const key of landmarks)add(key,landmark(key))
for(let k=0;k<3;k++){
 for(let level=1;level<=3;level++)add('Base'+k+level,towerModel(k,level))
 for(let branch=0;branch<=2;branch++)add('Gun'+k+branch,towerModel(k,branch?2:1,paths[k][branch-1]?.name).children[0])
 for(let j=0;j<3;j++){
   const p=new Group()
   pine(p,0,0,0,1,j,k)
   add('Fir'+k+j,bake(p))
 }
}
for(let k=0;k<4;k++){
 const body=enemyModel(k)
 add('Foe'+k,body)
 add('Boot'+k,body.children[0])
}
gull().children.forEach((m,i)=>add('Gull'+i,m))
writeFileSync(process.argv[2],JSON.stringify(parts))
