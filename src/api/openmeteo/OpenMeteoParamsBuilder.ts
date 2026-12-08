import type OpenMeteoParams from "../../types/openmeteo/OpenMeteoParams";
import type { ISODateString } from "../../types/openmeteo/paramTypes";

type OmittedOpenMeteoParams = Omit<OpenMeteoParams, "latitude" | "longitude" | "timezone">;
type OmittedOpenMeteoParam = keyof OmittedOpenMeteoParams;

export class OpenMeteoParamsBuilder {
	private params: OmittedOpenMeteoParams = {};

    set<K extends OmittedOpenMeteoParam>(key: K, value: OpenMeteoParams[K]): this {
		this.params[key] = value;
		return this;
	}

    setUnit(value: OpenMeteoParams["temperature_unit"]): this {
        this.params["temperature_unit"] = value;
        return this;
    }

    setCurrent(value: OpenMeteoParams["current"]): this {
        this.params["current"] = value;
        return this;
    }

    setHourly(value: OpenMeteoParams["hourly"]): this {
        this.params["hourly"] = value;
        return this;
    }

    setDaily(value: OpenMeteoParams["daily"]): this {
        this.params["daily"] = value;
        return this;
    }

    reset(): this {
        this.params = {};

        return this;
    }

	build(latitude: number, longitude: number): OpenMeteoParams {
        const formatDate = (date: Date) => date.toISOString().split("T")[0] as ISODateString;

        if (latitude < -90 || latitude > 90) {
            throw new Error("Latitude must be between -90 and 90 degrees.");
        }
        if (longitude < -180 ||longitude > 180) {
            throw new Error("Longitude must be between -180 and 180 degrees.");
        }

        if (
            !this.params.current &&
            !this.params.hourly &&
            !this.params.daily &&
            !this.params.minutely_15
        ) {
            throw new Error("At least one of current, hourly, daily, and minutely_15 must be defined.");
        }

        if (
            (this.params.current && this.params.current.length < 1) ||
            (this.params.hourly && this.params.hourly.length < 1) ||
            (this.params.daily && this.params.daily.length < 1) ||
            (this.params.minutely_15 && this.params.minutely_15.length < 1)
        ) {
            throw new Error("current, hourly, daily, and minutely_15 must contain at least one value when defined.");
        }
        
        if (
            this.params["start_date"] && !this.params["end_date"] ||
            !this.params["start_date"] && this.params["end_date"]
        ) {
            throw new Error("start_date and end_date must be set/unset together.");
        }

		return {
            ...this.params,
            latitude,
            longitude,
            timezone: "auto"
        };
	}
}

export const createOpenMeteoParamsBuilder = () => new OpenMeteoParamsBuilder();