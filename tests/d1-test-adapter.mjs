import {DatabaseSync} from 'node:sqlite'
import {build} from 'esbuild'

// Exercise the actual Pages handler against SQLite, including atomic batches.
export async function testApi(sqlite=new DatabaseSync(':memory:'),developerContent=false){
 const bundle=await build({entryPoints:['functions/api/game/[operation].ts'],bundle:true,format:'esm',platform:'neutral',write:false})
 const {onRequest}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'))
 const db={
  prepare(sql){
   let args=[]
   return {bind(...values){args=values;return this},async first(){return sqlite.prepare(sql).get(...args)??null},async run(){return {meta:{changes:Number(sqlite.prepare(sql).run(...args).changes)}}}}
  },
  async batch(statements){
   sqlite.exec('BEGIN')
   try{const results=[];for(const statement of statements)results.push(await statement.run());sqlite.exec('COMMIT');return results}
   catch(error){sqlite.exec('ROLLBACK');throw error}
  }
 }
 return (request)=>onRequest({request,env:{DB:db,DEVELOPER_CONTENT:developerContent?'1':undefined},params:{operation:new URL(request.url).pathname.split('/').pop()}})
}
