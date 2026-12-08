import type OpenMeteoParams from "../../types/openmeteo/OpenMeteoParams";
import type { CurrentVariable, DailyVariable, HourlyVariable, Minutely15Variable } from "../../types/openmeteo/paramTypes";
import type { WeatherApiResponse } from "../../types/openmeteo/responseTypes";

export default class WeatherData {
    private currentData?: Partial<Record<CurrentVariable, number>>;
    private hourlyData?: Record<HourlyVariable, Float32Array>;
    private dailyData?: Record<DailyVariable, Float32Array>;
    private minutely15Data?: Record<Minutely15Variable, Float32Array>;

    constructor (params: OpenMeteoParams, response: WeatherApiResponse) {
        if (params.current) {
            this.currentData = Object.fromEntries(
                params.current.map((p, i) => [p, response.current()?.variables(i)?.value()])
            ) as Partial<Record<CurrentVariable, number>>;
        }
        if (params.hourly) {
            this.hourlyData = Object.fromEntries(
                params.hourly.map((p, i) => [p, response.hourly()?.variables(i)?.valuesArray()])
            ) as Record<HourlyVariable, Float32Array>;
        }
        if (params.daily) {
            this.dailyData = Object.fromEntries(
                params.daily.map((p, i) => [p, response.daily()?.variables(i)?.valuesArray()])
            ) as Record<DailyVariable, Float32Array>;
        }
        if (params.minutely_15) {
            this.minutely15Data = Object.fromEntries(
                params.minutely_15.map((p, i) => [p, response.minutely15()?.variables(i)?.valuesArray()])
            ) as Record<Minutely15Variable, Float32Array>;
        }
    }

    current(key: CurrentVariable) {
        if (!this.currentData) return null;
        const value = this.currentData[key];
        return value ?? null;
    }

    hourly(key: HourlyVariable) {
        if (!this.hourlyData) return null;
        const value = this.hourlyData[key];
        return value ?? null;
    }

    daily(key: DailyVariable) {
        if (!this.dailyData) return null;
        const value = this.dailyData[key];
        return value ?? null;
    }

    minutely15(key: Minutely15Variable) {
        if (!this.minutely15Data) return null;
        const value = this.minutely15Data[key];
        return value ?? null;
    }
}