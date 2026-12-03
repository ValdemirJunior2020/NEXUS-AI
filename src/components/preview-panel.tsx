"use client";
import {useMemo,useState} from "react";import {X,Monitor} from "lucide-react";
const tags=new Set("html head body title main section article header footer nav aside div span p h1 h2 h3 h4 h5 h6 ul ol li dl dt dd table thead tbody tr td th caption colgroup col form label input button select option textarea fieldset legend details summary figure figcaption img hr br strong em b i small code pre blockquote a style".split(" "));
const attrs=new Set("class id style title alt width height type value placeholder name checked selected disabled role aria-label colspan rowspan".split(" "));
export function sanitizeStaticHtml(html:string){
 const doc=new DOMParser().parseFromString(html,"text/html");
 for(const el of Array.from(doc.querySelectorAll("*"))){if(!tags.has(el.tagName.toLowerCase())){el.remove();continue;}for(const a of Array.from(el.attributes)){if(!attrs.has(a.name.toLowerCase()))el.removeAttribute(a.name);}}
 // Styles are preserved, but all resource loads are blocked by the first CSP meta.
 const policy="<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'\">";
 return "<!doctype html><html><head>"+policy+"<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">"+doc.head.innerHTML+"</head><body>"+doc.body.innerHTML+"</body></html>";
}
export function PreviewPanel({html,onClose}:{html:string;onClose:()=>void}){
 const src=useMemo(()=>sanitizeStaticHtml(html),[html]);const [mobile,setMobile]=useState(false);
 return <aside className="preview-panel"><header><strong><Monitor size={18}/> HTML preview</strong><button className="artifact-action" onClick={()=>setMobile(!mobile)}>{mobile?"Desktop":"Mobile"}</button><button className="icon-button" aria-label="Close preview" onClick={onClose}><X/></button></header><p>Safe static preview. Scripts and network resources are disabled. Download the HTML file to test JavaScript.</p><iframe title="Static HTML preview" sandbox="" referrerPolicy="no-referrer" srcDoc={src} style={{width:mobile?"min(390px,100%)":"100%"}}/></aside>;
}
