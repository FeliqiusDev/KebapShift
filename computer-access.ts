export type ComputerLease=Readonly<{ownerId:string,token:string}>

// A multiplayer transport can implement this interface with server-owned
// acquire/release operations. Never share this in-memory implementation across
// network clients and assume it is a server lock.
export interface ComputerAccess{
 acquire(ownerId:string):Promise<ComputerLease|null>
 release(lease:ComputerLease):void|Promise<void>
}

export class LocalComputerAccess implements ComputerAccess{
 private lease:ComputerLease|null=null
 private next=0
 async acquire(ownerId:string){
 if(this.lease)return null
 return this.lease=Object.freeze({ownerId,token:'pc-'+ ++this.next})
 }
 release(lease:ComputerLease){
 if(this.lease?.ownerId===lease.ownerId&&this.lease.token===lease.token)this.lease=null
 }
}
