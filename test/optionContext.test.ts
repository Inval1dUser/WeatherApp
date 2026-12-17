import { describe, it, expect } from "vitest";
import { isOptions } from "../src/providers/OptionContext";

describe("isOptions", () => {

    it("Check valid options", () => {
        const options = {
            temperatureUnit: "celsius",
            windSpeedUnit: "mph",
            startDate: "2026-12-01",
            endDate: "2026-12-07",
            useDefaultRange: false
        };

        expect(isOptions(options)).toBe(true);
    });

    it("should reject invalid temperature units", () => {
        const options = {
            temperatureUnit: "kelvin",
            windSpeedUnit: "mph",
            startDate: "2026-12-01",
            endDate: "2026-12-07",
            useDefaultRange: false
        };

        expect(isOptions(options)).toBe(false);
    });

    it("Reject invalid wind speed units", () => {
        const options = {
            temperatureUnit: "celsius",
            windSpeedUnit: "km/h",
            startDate: "2026-12-01",
            endDate: "2026-12-07",
            useDefaultRange: false
        };

        expect(isOptions(options)).toBe(false);
    });

    it("Reject invalid time", ()=>{
        const options ={
            temperatureUnit: "celsius",
            windSpeedUnit: "km/h",
            startDate: "2026-12-07",
            endDate: "2026-12-01",
            useDefaultRange: false
        }
        expect(isOptions(options)).toBe(false);
    }); 

    it("Reject missing required fields", () => {
        const options = {
            temperatureUnit: "celsius",
            windSpeedUnit: "mph"
        };

        expect(isOptions(options)).toBe(false);
    });

    it("Reject null", () => {
        const options = null;

        expect(isOptions(options)).toBe(false);
    });
});