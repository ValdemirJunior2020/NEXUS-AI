import {describe,it,expect,vi,afterEach} from "vitest";
import {generationOptions,checkFinish,OutputLimitError,codeFiles} from "../src/lib/generation";
import {generate} from "../src/server/ollama";
afterEach(()=>vi.unstubAllGlobals());
describe("long output",()=>{
 it("defaults to 8192 output and 16384 context",()=>expect(generationOptions()).toEqual({numCtx:16384,numPredict:8192}));
 it("rejects impossible budgets",()=>expect(()=>generationOptions(8192,8192)).toThrow());
 it("detects model length stop",()=>{expect(()=>checkFinish("length")).toThrow(OutputLimitError);expect(()=>checkFinish("stop")).not.toThrow();});
 it("preserves tokens before truncation",async()=>{vi.stubGlobal("fetch",vi.fn(async()=>new Response('{"message":{"content":"partial"},"done":false}\n{"done":true,"done_reason":"length"}\n')));let result="";await expect((async()=>{for await(const t of generate("qwen3:8b",[],new AbortController().signal))result+=t;})()).rejects.toBeInstanceOf(OutputLimitError);expect(result).toBe("partial");});
 it("extracts only closed code blocks",()=>{expect(codeFiles("```html\n<h1>Hi</h1>\n```")[0]).toMatchObject({name:"index.html",code:"<h1>Hi</h1>\n"});expect(codeFiles("```html\n<h1>Hi")).toEqual([]);});
});
