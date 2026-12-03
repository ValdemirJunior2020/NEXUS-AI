export const contextLimits=[8192,16384,32768] as const;
export const outputLimits=[2048,4096,8192] as const;
export function generationOptions(ctx=16384,predict=8192){
 if(!Number.isInteger(ctx)||ctx<4096||ctx>32768||!Number.isInteger(predict)||predict<256||predict>8192||predict>ctx/2)throw Error("Invalid generation budget");
 return {numCtx:ctx,numPredict:predict};
}
export type GenerationOptions=ReturnType<typeof generationOptions>;
export class OutputLimitError extends Error{constructor(){super("Output limit reached");this.name="OutputLimitError";}}
export function checkFinish(reason?:string){if(reason==="length")throw new OutputLimitError();}
export function codeFiles(markdown:string){
 const files:{name:string;code:string}[]=[];const pattern=/^```([\w+-]*)[^\n]*\n([\s\S]*?)^\s*```[ \t]*$/gm;
 const exts:Record<string,string>={html:"html",css:"css",javascript:"js",js:"js",typescript:"ts",ts:"ts",tsx:"tsx",jsx:"jsx",python:"py",json:"json",bash:"sh",powershell:"ps1",sql:"sql",md:"md"};
 for(const m of markdown.matchAll(pattern)){const ext=exts[m[1].toLowerCase()]||"txt";files.push({name:(ext==="html"?"index":"code")+(files.length?"-"+(files.length+1):"")+"."+ext,code:m[2]});}
 return files;
}
