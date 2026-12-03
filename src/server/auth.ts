import {randomBytes,createHash,scryptSync,timingSafeEqual,randomUUID} from "node:crypto";
import {eq,and,gt} from "drizzle-orm";
import {db} from "./db";import {users,sessions,invites,chats,memories} from "./schema";
import {requestOriginAllowed,validEmail} from "../lib/accounts";
export class SetupError extends Error{constructor(message:string){super(message);this.name="SetupError";}}
export type Actor={id:string;email:string;role:"admin"|"member"};
export const hashToken=(s:string)=>createHash("sha256").update(s).digest("hex");
export const token=()=>randomBytes(32).toString("base64url");
export function passwordHash(password:string){const salt=randomBytes(16).toString("hex");return salt+":"+scryptSync(password,salt,64,{N:32768,r:8,p:1,maxmem:64*1024*1024}).toString("hex");}
export function verifyPassword(password:string,stored:string){try{const [salt,key]=stored.split(":");const a=Buffer.from(key,"hex"),b=scryptSync(password,salt,64,{N:32768,r:8,p:1,maxmem:64*1024*1024});return a.length===b.length&&timingSafeEqual(a,b);}catch{return false;}}
export function allowed(req:Request){return requestOriginAllowed(req.headers.get("host"),req.headers.get("origin"),req.method,process.env.NEXUS_PUBLIC_ORIGIN,req.headers.get("sec-fetch-site"));}
export function remote(req:Request){return !["localhost:8795","127.0.0.1:8795"].includes(req.headers.get("host")||"");}
export function sessionToken(req:Request){return req.headers.get("cookie")?.split(";").map(x=>x.trim()).find(x=>x.startsWith("nexus_session="))?.slice(14)||"";}
export function actor(req:Request):Actor|null{if(!allowed(req))return null;const raw=sessionToken(req);if(!/^[A-Za-z0-9_-]{43}$/.test(raw))return null;const result=db().select({id:users.id,email:users.email,role:users.role}).from(sessions).innerJoin(users,eq(users.id,sessions.userId)).where(and(eq(sessions.id,hashToken(raw)),gt(sessions.expiresAt,Date.now()),eq(users.active,1))).get();return result||null;}
export function cookie(req:Request,value:string,maxAge:number){return "nexus_session="+value+"; Path=/; HttpOnly; SameSite=Strict; Max-Age="+maxAge+(remote(req)?"; Secure":"");}
export function createSession(req:Request,userId:string){const raw=token();db().insert(sessions).values({id:hashToken(raw),userId,expiresAt:Date.now()+7*86400000}).run();return cookie(req,raw,7*86400);}
const rate=globalThis as typeof globalThis & {nexusAuthAttempts?:{start:number;count:number}};
export function authBudget(){const now=Date.now();let state=rate.nexusAuthAttempts;if(!state||now-state.start>60000)state=rate.nexusAuthAttempts={start:now,count:0};return ++state.count<=12;}
export function register(email:string,password:string,code:string,req:Request):Actor{
 email=validEmail(email);const store=db();const first=!store.select({id:users.id}).from(users).limit(1).get();
 if(first){const secret=(process.env.NEXUS_BOOTSTRAP_CODE||"").trim();if(remote(req))throw new SetupError("First administrator must register on the local computer.");if(secret.length<24)throw new SetupError("NEXUS_BOOTSTRAP_CODE is missing or too short. Set it in .env.local and restart the server.");if(!timingSafeEqual(Buffer.from(hashToken(code.trim()),"hex"),Buffer.from(hashToken(secret),"hex")))throw new SetupError("Administrator setup code does not match .env.local. Copy the entire code again.");}
 const digest=passwordHash(password);const id=randomUUID();
 return store.transaction(tx=>{const empty=!tx.select({id:users.id}).from(users).limit(1).get();if(empty!==first)throw Error("Setup state changed; retry.");
 if(!first){const inv=tx.select().from(invites).where(and(eq(invites.id,hashToken(code.trim())),eq(invites.email,email),gt(invites.expiresAt,Date.now()))).get();if(!inv)throw Error("Invalid or expired invitation.");tx.delete(invites).where(eq(invites.id,inv.id)).run();}
 const role=first?"admin":"member";tx.insert(users).values({id,email,passwordHash:digest,role,active:1,createdAt:Date.now()}).run();
 if(first){tx.update(chats).set({ownerId:id}).where(eq(chats.ownerId,"legacy")).run();tx.update(memories).set({ownerId:id}).where(eq(memories.ownerId,"legacy")).run();}
 return {id,email,role};});
}
