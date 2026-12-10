import type OpenMeteoParams from "../../types/openmeteo/OpenMeteoParams";
import type { CurrentVariable, DailyVariable, HourlyVariable, Minutely15Variable } from "../../types/openmeteo/paramTypes";
import type { WeatherApiResponse } from "../../types/openmeteo/responseTypes";
import type { CurrentData, DailyData, HourlyData, Minutely15Data, TemporalValue } from "../../types/openmeteo/temporalData";

type TemporalParams = Pick<OpenMeteoParams, "current" | "hourly" | "daily" | "minutely_15">;
type TemporalGetters = Pick<WeatherApiResponse, "current" | "hourly" | "daily" | "minutely15">;

/**
 * Stores weather data given the parameters used to fetch it, and the response from the API.
 * 
 * Exposes getters for each data timeframe, allowed each to be undefined.
 * 
 * Automatically packs retrieved data into fields retrievable with the getters.
 * Each getter allows you to get collected data as though you were calling a getter on a map.
 * Keys are any of the defined Variable types (Current, Hourly, Daily, Minutely15)
 * and all values are Float32Arrays representing all the data entries for that key.
 */
export default class WeatherData {
    private currentData?: CurrentData;
    private hourlyData?: HourlyData;
    private dailyData?: DailyData;
    private minutely15Data?: Minutely15Data;

    constructor (params: OpenMeteoParams, response: WeatherApiResponse) {
        this.currentData = this.zipPR("current", params, response, true) as CurrentData;
        this.hourlyData = this.zipPR("hourly", params, response) as HourlyData;
        this.dailyData = this.zipPR("daily", params, response) as DailyData;
        this.minutely15Data = this.zipPR("minutely_15", params, response) as Minutely15Data;
    }

    /**
     * Packs params and response data into its corresponding data object.
     * 
     * Temporal param, `pkey`, is mapped to its getter method in the response.
     * That new key, `rkey`, is used to map the pkey to `TemporalValue` object.
     * 
     * The `TemporalValue` object simply stores an array of dates and values.
     */
    private zipPR<PK extends keyof TemporalParams>(
        pkey: PK,
        params: OpenMeteoParams,
        response: WeatherApiResponse,
        isScalar = false
    ) {
        const rkey: keyof TemporalGetters = pkey === "minutely_15"
            ? "minutely15"
            : pkey;
        
        const pVars = params[pkey];
        const rVars = response[rkey]();
        if (!pVars) return undefined;
        return Object.fromEntries(
            pVars.map((p, i) =>
                [
                    p,
                    {
                        time: Array.from(
                            { length: (Number(rVars!.timeEnd()) - Number(rVars!.time())) / rVars!.interval() },
                            (_, j) => new Date((Number(rVars!.time()) + j * rVars!.interval() + response.utcOffsetSeconds()) * 1000)
                        ),
                        value: isScalar
                            ? rVars!["variables"](i)!.value()
                            : rVars!["variables"](i)!.valuesArray()!
                    } as TemporalValue<number | Float32Array>
                ]
            )
        );
    }

    /** Returns the current temporal value for `key`, or `null` if unavailable. */
    current(key: CurrentVariable) {
        if (!this.currentData) return null;
        const value = this.currentData[key];
        return value ?? null;
    }

    /** Returns the hourly temporal value for `key`, or `null` if unavailable. */
    hourly(key: HourlyVariable) {
        if (!this.hourlyData) return null;
        const value = this.hourlyData[key];
        return value ?? null;
    }

    /** Returns the daily temporal value for `key`, or `null` if unavailable. */
    daily(key: DailyVariable) {
        if (!this.dailyData) return null;
        const value = this.dailyData[key];
        return value ?? null;
    }

    /** Returns the 15-minute temporal value for `key`, or `null` if unavailable. */
    minutely15(key: Minutely15Variable) {
        if (!this.minutely15Data) return null;
        const value = this.minutely15Data[key];
        return value ?? null;
    }
}