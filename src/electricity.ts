// Wall switches retain their state when a breaker disconnects the circuit.
export const circuits=['Licht Mitarbeiterbereich','Licht Arbeitsbereich','Licht Kundenbereich','Hauptschalter']
export const electrical={breakers:[true,true,true,true],open:false,brightness:100,warmth:68}
export const mains=()=>electrical.breakers[3]
export const supplied=(zone:number)=>mains()&&electrical.breakers[zone]
export const spitPowered=()=>supplied(1)
export const panelZ=5.64
export const breakerY=(i:number)=>1.795-i*.225
