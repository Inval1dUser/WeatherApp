import { describe, it, expect } from "vitest";
import { getPasswordError } from "../src/providers/passwordValidation";

describe("getPasswordError", ()=>{
    it("Normal password should return empty string", () => {
        expect(getPasswordError("NormalPassword123!")).toBe("");
    });

    it("Reject password less than 8 characters", ()=>{
        expect(getPasswordError("123@asd")).toBe("Password must be at least 8 characters.");
    })

    it("Reject password without special character", ()=>{
        expect(getPasswordError("NormalPassword123")).toBe("Password must contain at least one special character (!@#$%^&*).");
    });

    it("Reject unmatched passwords", ()=>{
        expect(getPasswordError("NormalPassword123!", "DifferentPassword123!")).toBe("Passwords do not match.");
    });

    it("Reject password with spaces", ()=>{
        expect(getPasswordError("Normal Password123!")).toBe("Password must not contain spaces.");
    });
});