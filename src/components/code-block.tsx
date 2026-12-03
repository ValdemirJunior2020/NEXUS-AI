"use client";
import {useRef,useState,useEffect} from "react";
import {Check,Copy,Code2} from "lucide-react";
import type {Components} from "react-markdown";
import type {Element,ElementContent} from "hast";

function nodeText(node:ElementContent):string{
 if(node.type==="text")return node.value;
 return node.type==="element"?node.children.map(nodeText).join(""):"";
}
const labels:Record<string,string>={xml:"HTML / XML",html:"HTML",css:"CSS",javascript:"JavaScript",js:"JavaScript",typescript:"TypeScript",ts:"TypeScript",tsx:"TSX",jsx:"JSX",python:"Python",py:"Python",json:"JSON",bash:"Bash",powershell:"PowerShell",sql:"SQL",plaintext:"Plain text",text:"Plain text"};
export const CodeBlock:NonNullable<Components["pre"]>=({node,children,...props})=>{
 const code=node?.children.find((child):child is Element=>child.type==="element"&&child.tagName==="code");
 const names=code?.properties.className;
 const classes=Array.isArray(names)?names.map(String):String(names||"").split(/\s+/);
 const language=classes.find(c=>c.startsWith("language-"))?.slice(9)||"plaintext";
 const raw=code?.children.map(nodeText).join("")||"";
 const count=Math.max(1,raw.replace(/\n$/,"").split("\n").length);
 const [status,setStatus]=useState<"idle"|"copied"|"error">("idle");
 const timer=useRef<ReturnType<typeof setTimeout>|null>(null);
 useEffect(()=>()=>{if(timer.current)clearTimeout(timer.current);},[]);
 const copy=async()=>{try{await navigator.clipboard.writeText(raw);setStatus("copied");}catch{setStatus("error");}if(timer.current)clearTimeout(timer.current);timer.current=setTimeout(()=>setStatus("idle"),1800);};
 return <div className="nexus-code"><div className="nexus-code-header"><span className="nexus-code-language"><Code2 size={15}/>{labels[language]||language}</span><span className="nexus-code-count">{count} {count===1?"line":"lines"}</span><button type="button" className="nexus-code-copy" onClick={()=>void copy()} aria-label="Copy code">{status==="copied"?<Check size={15}/>:<Copy size={15}/>}<span aria-live="polite">{status==="copied"?"Copied":status==="error"?"Copy failed":"Copy code"}</span></button></div><div className="nexus-code-scroll"><div aria-hidden="true" className="nexus-code-gutter">{Array.from({length:Math.min(count,10000)},(_,i)=><div key={i}>{i+1}</div>)}</div><pre {...props}>{children}</pre></div></div>;
};
