// Looking from the staff door towards the street, X increases to the right.
export const tables=[-3.52,.62]
export const seats=tables.flatMap((x,table)=>[-1,1].flatMap(side=>[-6.33,-5.27].map(z=>({
 table,side,z,x:x+side*1.04,approach:z<-5.8?-7.39:-4.03,plateX:x+side*.37
}))))
export const panX=(i:number)=>-2.295+i*.75
export const sauceX=(i:number)=>-3.87+i*.4
export const entranceX=4.75
export const street={halfLength:48,fogStart:32,fogEnd:43,sidewalkZ:-9.61}
export const counterX=3.55
export const passX=counterX-.3,drinkX=counterX+.3
export const handoff={left:.83,right:2.25,z:3.46,wallZ:3.5,depth:.46,top:1.13,lintel:1.45,reach:4.8}
