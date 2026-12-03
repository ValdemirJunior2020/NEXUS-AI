import {it,expect} from "vitest";import {routeModel,searchLibrary} from "../src/lib/studio";
it("routes easy requests to installed small model",()=>expect(routeModel(["qwen3:4b","qwen3:8b"],"qwen3:8b","Hello",false,false)).toBe("qwen3:4b"));
it("routes complex work without automatically loading 14b",()=>expect(routeModel(["qwen3:4b","qwen3:8b","qwen3:14b"],"qwen3:8b","Build a website",true,false)).toBe("qwen3:8b"));
it("preserves vision model selection",()=>expect(routeModel(["qwen3:4b"],"vision","Describe",false,true)).toBe("vision"));
it("searches local library text",()=>expect(searchLibrary([{id:"1",kind:"knowledge",name:"React",body:"Testing components"}],"react testing")).toHaveLength(1));
