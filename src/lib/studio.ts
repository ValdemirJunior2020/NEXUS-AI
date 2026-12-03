export type LibraryKind="prompt"|"assistant"|"knowledge"|"project";
export type LibraryItem={id:string;kind:LibraryKind;name:string;body:string};
export function routeModel(installed:string[],fallback:string,prompt:string,agentMode:boolean,hasImage:boolean){
 if(hasImage)return fallback;
 const complex=agentMode||/\b(code|debug|architect|implement|security|analyze|develop|build|review|reason|research)\b/i.test(prompt)||prompt.length>700;
 const preferred=complex?["qwen3:14b","qwen3:8b","qwen3:4b"]:["qwen3:4b","qwen3:8b","qwen3:14b"];
 // Avoid automatically loading a larger model than the user selected.
 const allowed=preferred.filter(n=>n!=="qwen3:14b"||fallback==="qwen3:14b");
 return allowed.find(n=>installed.includes(n))||fallback;
}
export function searchLibrary(items:LibraryItem[],query:string){
 const words=query.toLowerCase().trim().split(/\s+/).filter(Boolean);
 return items.filter(i=>words.every(w=>(i.name+" "+i.body).toLowerCase().includes(w)));
}
