// Live changes can arrive between two scheduled builds.
export async function resolvePublished(snapshot,hostname,request){
 if(hostname!=='cloud.lhsy.online')return snapshot.model;
 try{
  const r=await request('https://account.zhanjhn.cn/campus-live.php',{
   credentials:'omit',cache:'no-store',signal:AbortSignal.timeout(5000)
  });
  if(!r.ok)return snapshot.model;
  const doc=await r.json();
  if(doc?.base==='zhimei-81' && Number.isSafeInteger(doc.revision) &&
     doc.revision>=snapshot.revision && Array.isArray(doc.items) && Array.isArray(doc.hidden) &&
     (doc.overrides===undefined||Array.isArray(doc.overrides)))return doc;
 }catch{console.warn('建模接口暂不可用，使用仓库快照。')}
 return snapshot.model;
}
