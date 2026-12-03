export function safeFilename(name:string){
 if(!/^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,100}$/.test(name)||name.includes("..")||/[. ]$/.test(name)||/^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(name))throw Error("Unsafe filename");
 return name;
}
export function githubRepo(input:string){
 const u=new URL(input);
 if(u.origin!=="https://github.com"||u.username||u.password||u.search||u.hash)throw Error("Use a public GitHub repository URL");
 const parts=u.pathname.replace(/\/$/,"").split("/").filter(Boolean);
 if(parts.length!==2||parts.some(p=>! /^[A-Za-z0-9_.-]+$/.test(p)||p==="."||p===".."))throw Error("Use owner/repository URL");
 return {owner:parts[0],repo:parts[1].replace(/\.git$/,"")};
}
