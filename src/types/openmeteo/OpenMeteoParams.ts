import type {
    CellSelection,
    CurrentVariable,
    DailyVariable,
    HourlyVariable,
    ISODateString,
    Minutely15Variable,
    PrecipitationUnit,
    TemperatureUnit,
    WeatherModel,
    WindSpeedUnit
} from "./paramTypes";

export default interface OpenMeteoParams {
    latitude: number;
    longitude: number;
    elevation?: number;
    cell_selection?: CellSelection;

    timezone: "auto";
    start_date?: ISODateString;
    end_date?: ISODateString;

    current?: CurrentVariable[];
    hourly?: HourlyVariable[];
    daily?: DailyVariable[];
    minutely_15?: Minutely15Variable[];

    temperature_unit?: TemperatureUnit;
    wind_speed_unit?: WindSpeedUnit;
    precipitation_unit?: PrecipitationUnit;

    models?: WeatherModel[];
}