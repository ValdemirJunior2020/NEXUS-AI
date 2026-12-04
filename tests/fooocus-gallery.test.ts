import {describe,it,expect} from "vitest";
import {galleryName} from "../src/server/fooocus";
const hash="a".repeat(40);
describe("Fooocus gallery",()=>{
 it("accepts the actual Fooocus Windows cache directory",()=>{const name="C:\\Users\\nobody\\AppData\\Local\\Temp\\fooocus\\"+hash+"\\image.png";expect(galleryName({value:[{name,data:null,is_file:true}]})).toBe(name);});
 it("accepts Gradio cache and caption pairs",()=>{const name="/tmp/gradio/"+hash+"/image.png";expect(galleryName([[{name},"caption"]])).toBe(name);});
 it("rejects arbitrary local paths and traversal",()=>{expect(galleryName([{name:"C:\\Users\\nobody\\private.png"}])).toBeNull();expect(galleryName([{name:"/tmp/fooocus/"+hash+"/../image.png"}])).toBeNull();expect(galleryName([{name:"https://example.com/image.png"}])).toBeNull();});
});
