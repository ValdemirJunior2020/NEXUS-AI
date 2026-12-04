import {isIP} from "node:net";
export function webTarget(text:string):string|null{
 const full=text.match(/https:\/\/[^\s<>"'`]+/i)?.[0];
 const bare=text.match(/(?:^|\s)((?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+(?:com|org|net|edu|gov|io|co|news|br|uk|info|dev|ai)(?:\/[^\s<>"']*)?)(?=$|\s|[?!,;.)])/i)?.[1];
 const candidate=full||bare;if(!candidate)return null;
 return (full?"":"https://")+candidate.replace(/[?!,;.)]+$/,"");
}
export function publicIPv4(ip:string){
 if(isIP(ip)!==4)return false;
 const [a,b,c]=ip.split(".").map(Number);
 return !(a===0||a===10||a===127||a>=224||(a===100&&b>=64&&b<=127)||(a===169&&b===254)||(a===172&&b>=16&&b<=31)||(a===192&&(b===168||b===0||(b===88&&c===99)))||(a===198&&(b===18||b===19||(b===51&&c===100)))||(a===203&&b===0&&c===113));
}
export function websiteURL(value:string){
 const u=new URL(value);
 if(u.protocol!=="https:"||u.username||u.password||u.port||isIP(u.hostname)||u.hostname.includes(":")||!u.hostname.includes(".")||/\.(local|internal|localhost|test|invalid|home|lan|onion|example)$/i.test(u.hostname.replace(/\.$/,""))||u.href.length>2048)throw Error("Only public HTTPS websites are supported.");
 u.hash="";return u;
}
