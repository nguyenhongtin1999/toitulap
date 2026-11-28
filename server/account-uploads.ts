import {dbFor,HttpError,type AccountEnv} from './account-service.ts';

// Admission is a single SQL statement, serialized with deletion intent. A
// granted PUT can finish after intent; deletion waits for its durable permit.
export async function ownedUpload(env:AccountEnv,owner:string,key:string,write:()=>Promise<unknown>){
 const db=dbFor(env),id=crypto.randomUUID();
 const admitted=await db.prepare("INSERT INTO account_uploads(id,account_id,object_key,state,created_at) SELECT ?,id,?,'active',? FROM accounts WHERE id=? AND NOT EXISTS(SELECT 1 FROM account_deletions WHERE subject=accounts.subject) RETURNING id").bind(id,key,Date.now(),owner).first();
 if(!admitted)throw new HttpError(409,'Tài khoản đang được xoá hoặc phiên đã thay đổi. Không nhận thêm ảnh.');
 try{await write();}
 catch(error){
  // Persist the failed operation before attempting cleanup. If either system
  // fails, its key stays discoverable and account deletion cannot claim success.
  await db.prepare("UPDATE account_uploads SET state='cleanup' WHERE id=?").bind(id).run();
  try{if(!env.BUCKET)throw new Error('Missing bucket');await env.BUCKET.delete(key);await db.prepare('DELETE FROM account_uploads WHERE id=?').bind(id).run();}catch{}
  throw error;
 }
 await db.prepare('DELETE FROM account_uploads WHERE id=?').bind(id).run();
}
