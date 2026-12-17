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

    it("Test on leap year", ()=>{
        const leapYearDate: ISODateString = getLocalISODate(new Date(2024, 1, 29));
        expect(leapYearDate).toBe("2024-02-29");
    });

    it("test on month boundary", ()=>{
        expect(getDefaultRange(new Date(2026, 11, 31))).toEqual({
            startDate: getLocalISODate(new Date(2026, 11, 31)),
            endDate: getLocalISODate(new Date(2027, 0, 6))
        });
    });
});