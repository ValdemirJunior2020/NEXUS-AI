import {it,expect} from "vitest";import {passwordHash,verifyPassword,token,hashToken} from "../src/server/auth";
it("hashes and verifies a password",()=>{const hash=passwordHash("example-long-password");expect(verifyPassword("example-long-password",hash)).toBe(true);expect(verifyPassword("wrong-password",hash)).toBe(false);});
it("generates a 43-character session token",()=>{const t=token();expect(t).toMatch(/^[A-Za-z0-9_-]{43}$/);expect(hashToken(t)).toHaveLength(64);});
