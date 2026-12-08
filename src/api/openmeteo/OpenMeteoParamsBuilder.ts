import type OpenMeteoParams from "../../types/openmeteo/OpenMeteoParams";
import type { ISODateString } from "../../types/openmeteo/paramTypes";

type OpenMeteoParam = keyof OpenMeteoParams;

export class OpenMeteoParamsBuilder {
	private params: OpenMeteoParams = {
        latitude: -90,
        longitude: -180,
        timezone: "auto"
    };

    set<K extends OpenMeteoParam>(key: K, value: OpenMeteoParams[K]): this {
		this.params[key] = value;
		return this;
	}

    setLat(value: OpenMeteoParams["latitude"]): this {
        this.params["latitude"] = value;
        return this;
    }

    setLong(value: OpenMeteoParams["longitude"]): this {
        this.params["longitude"] = value;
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
        this.params = {
            latitude: -90,
            longitude: -180,
            timezone: "auto"
        };

        return this;
    }

	build(): OpenMeteoParams {
        const today = new Date();

        if (this.params.latitude < -90 || this.params.latitude > 90) {
            throw new Error("Latitude must be between -90 and 90 degrees.");
        }
        if (this.params.longitude < -180 || this.params.longitude > 180) {
            throw new Error("Longitude must be between -180 and 180 degrees.");
        }

        if (
            this.params.current === undefined &&
            this.params.hourly === undefined &&
            this.params.daily === undefined &&
            this.params.minutely_15 === undefined
        ) {
            throw new Error("At least one of current, hourly, daily, and minutely_15 must be defined.");
        }

        if (
            (this.params.current !== undefined && this.params.current.length < 1) ||
            (this.params.hourly !== undefined && this.params.hourly.length < 1) ||
            (this.params.daily !== undefined && this.params.daily.length < 1) ||
            (this.params.minutely_15 !== undefined && this.params.minutely_15.length < 1)
        ) {
            throw new Error("current, hourly, daily, and minutely_15 must contain at least one value when defined.");
        }

        if (this.params.start_date === undefined) {
            this.set("start_date", today.toISOString().split("T")[0] as ISODateString);
        }
        if (this.params.end_date === undefined) {
            today.setDate(today.getDate() + 8);
            this.set("end_date", today.toISOString().split("T")[0] as ISODateString);
        }

		return this.params;
	}
}

export const createOpenMeteoParamsBuilder = () => new OpenMeteoParamsBuilder();