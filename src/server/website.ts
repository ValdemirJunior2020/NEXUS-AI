import {execFile} from "node:child_process";
import {promisify} from "node:util";
import {lookup} from "node:dns/promises";
import {isIP} from "node:net";
const execute=promisify(execFile);
export async function readWebsite(value:string){
 const url=new URL(value);if(url.protocol!=="https:"||url.username||url.password||url.port||isIP(url.hostname)||!url.hostname.includes(".")||/\.(local|internal|localhost|test|invalid|home|lan)$/i.test(url.hostname))throw Error("Enter a public HTTPS website.");
 // Deliberately fail closed until a network-isolated browser runner is installed.
 // DNS preflight by itself cannot prevent redirects, rebinding or private subresource requests.
 const addresses=await lookup(url.hostname,{all:true});if(!addresses.length||addresses.some(a=>a.family!==4||/^(?:0\.|10\.|127\.|169\.254\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.|100\.(?:6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.|(?:22[4-9]|23\d|24\d|25\d)\.)/.test(a.address)))throw Error("Website address is not allowed.");
 if(process.env.NEXUS_OBSCURA_ISOLATED!=="1"||!process.env.NEXUS_OBSCURA_EXE)throw Error("Obscura requires a network-isolated local runner before website reading is enabled.");
 const {stdout}=await execute(process.env.NEXUS_OBSCURA_EXE,["fetch",url.href,"--eval","document.body.innerText"],{timeout:20000,maxBuffer:512000,windowsHide:true,shell:false});
 return {source:url.href,text:stdout.trim().slice(0,10000)||"No readable text returned."};
}
