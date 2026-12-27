import {street} from './layout'

export type StreetSpawn={x:number,z:number,direction:-1|1}

export function streetSpawnPoint(direction:-1|1):StreetSpawn{
 const startFromCenter=11+Math.random()*5
 return {x:-direction*startFromCenter,z:street.sidewalkZ+direction*.9,direction}
}