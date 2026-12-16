import type { ISODateString } from "../src/types/openmeteo/paramTypes";
import {getLocalISODate, getDefaultRange } from "../src/providers/dateUtils";
import { describe, it, expect } from "vitest";

describe("dateUtils", ()=>{
    
    it("should return the local ISO date", ()=>{
        const localISODate: ISODateString = getLocalISODate(new Date(2026, 11, 1));
        expect(localISODate).toBe("2026-12-01");
    });

    it("should return the default date range", ()=>{
        const defaultStart: ISODateString = getLocalISODate(new Date(2026, 11, 1));
        const defaultEnd: ISODateString = getLocalISODate(new Date(2026, 11, 7));

        expect(getDefaultRange(new Date(2026, 11, 1))).toEqual({
            startDate: defaultStart,
            endDate: defaultEnd
        });
    });
});