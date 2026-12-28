export type Pose={x:number,y:number,z:number,yaw:number,pitch:number,eye:number,bookPage?:number}
export type GuestAction='use'|'alt'|'drop'|'Digit1'|'Digit2'|'Digit3'|'next'|'prev'
export type GuestCommand={id:string,action:GuestAction,pose:Pose}
export type GuestPresence={id:string,pose:Pose,command:GuestCommand|null}
