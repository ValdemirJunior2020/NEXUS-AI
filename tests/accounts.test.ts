import {it,expect} from "vitest";import {requestOriginAllowed,validEmail} from "../src/lib/accounts";
const publicOrigin="https://nexus.hotelplannerqa.com";
it("allows same-origin local signup",()=>expect(requestOriginAllowed("127.0.0.1:41873","http://127.0.0.1:41873","POST")).toBe(true));
it("denies public host by default",()=>expect(requestOriginAllowed("nexus.hotelplannerqa.com",publicOrigin,"POST")).toBe(false));
it("allows configured exact public HTTPS origin",()=>expect(requestOriginAllowed("nexus.hotelplannerqa.com",publicOrigin,"POST",publicOrigin)).toBe(true));
it("rejects cross-origin and missing-origin mutations",()=>{for(const origin of ["https://evil.example",null,"http://nexus.hotelplannerqa.com"])expect(requestOriginAllowed("nexus.hotelplannerqa.com",origin,"POST",publicOrigin)).toBe(false);});
it("normalizes email",()=>expect(validEmail(" Test@Example.com ")).toBe("test@example.com"));
