// Fooocus emits progress HTML as a Gradio update. Parse numeric progress only; never render upstream HTML.
export function readProgress(update:unknown):number|null{
 const html=typeof update==="string"?update:update&&typeof update==="object"&&"value" in update?update.value:null;
 if(typeof html!=="string")return null;
 const match=html.match(/<progress\b[^>]*\bvalue=["']?(\d+(?:\.\d+)?)/i);
 if(!match)return null;const n=Number(match[1]);return Number.isFinite(n)?Math.max(0,Math.min(99,Math.floor(n))):null;
}
export function remainingSeconds(elapsed:number,percent:number|null):number|null{
 if(percent===null||percent<10||percent>=100||elapsed<15)return null;
 return Math.max(1,Math.ceil(elapsed*(100-percent)/percent));
}
export function duration(seconds:number){const n=Math.max(0,Math.floor(seconds));return Math.floor(n/60)+":"+String(n%60).padStart(2,"0");}
