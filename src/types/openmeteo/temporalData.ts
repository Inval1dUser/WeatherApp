import type { CurrentVariable, DailyVariable, HourlyVariable, Minutely15Variable } from "./paramTypes";

export interface TemporalValue<T> {
    time: Date[];
    values: T;
}

export type CurrentData = Record<CurrentVariable, TemporalValue<number>>;
export type HourlyData = Record<HourlyVariable, TemporalValue<Float32Array>>;
export type DailyData = Record<DailyVariable, TemporalValue<Float32Array>>;
export type Minutely15Data = Record<Minutely15Variable, TemporalValue<Float32Array>>;