export function requestOriginAllowed(host:string|null,origin:string|null,method:string,publicOrigin?:string,fetchSite?:string|null){
 const local=["localhost:41873","127.0.0.1:41873"];
 let publicHost:string|undefined;try{if(publicOrigin){const u=new URL(publicOrigin);if(u.protocol==="https:"&&u.origin===publicOrigin)publicHost=u.host;}}catch{}
 if(!host||(!local.includes(host)&&host!==publicHost))return false;
 if(fetchSite==="cross-site")return false;
 const expected=host===publicHost?publicOrigin:"http://"+host;
 if(origin)return origin===expected;
 return ["GET","HEAD"].includes(method);
}
export const validEmail=(email:string)=>email.trim().toLowerCase();
