import {describe,it,expect} from "vitest";
import {publicIPv4,websiteURL,webTarget} from "../src/lib/web-target";
describe("public website targets",()=>{
 it("detects a domain in a chat question",()=>expect(webTarget("what globo.com is talking about today?")).toBe("https://globo.com"));
 it("detects explicit HTTPS URLs",()=>expect(webTarget("Read https://example.com/news")).toBe("https://example.com/news"));
 it("does not browse greetings",()=>expect(webTarget("hello")).toBeNull());
 it("blocks private and reserved network ranges",()=>{for(const ip of ["127.0.0.1","10.0.0.1","172.16.0.1","192.168.1.1","169.254.169.254","100.64.0.1","::1","198.18.0.1","192.0.2.1"])expect(publicIPv4(ip)).toBe(false);expect(publicIPv4("8.8.8.8")).toBe(true);});
 it("blocks IP literals and non-HTTPS URLs",()=>{for(const url of ["https://127.0.0.1","https://[::1]","http://example.com","https://user:pass@example.com","https://foo.local","https://example.com:123"])expect(()=>websiteURL(url)).toThrow();});
});
