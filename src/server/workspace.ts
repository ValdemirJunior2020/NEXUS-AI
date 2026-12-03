import {mkdir,writeFile,realpath,lstat} from "node:fs/promises";
import {resolve,join} from "node:path";
import {randomUUID} from "node:crypto";
import {safeFilename} from "../lib/workspace";
export async function saveArtifacts(files:{name:string;code:string}[]){
 const names=files.map(f=>safeFilename(f.name));
 if(new Set(names.map(n=>n.toLowerCase())).size!==names.length)throw Error("Duplicate file names");
 const root=resolve(process.env.NEXUS_DATA_DIR||"data","workspaces");
 await mkdir(root,{recursive:true});
 const actual=await realpath(root);const id=randomUUID();const dir=join(actual,id);
 await mkdir(dir,{recursive:false});
 const info=await lstat(dir);if(!info.isDirectory()||info.isSymbolicLink())throw Error("Invalid workspace");
 for(let i=0;i<files.length;i++)await writeFile(join(dir,names[i]),files[i].code,{encoding:"utf8",flag:"wx"});
 return {id,path:dir,files:names};
}
