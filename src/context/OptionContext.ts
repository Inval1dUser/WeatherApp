import type {
  WindSpeedUnit,
  TemperatureUnit,
  ISODateString,
} from "../types/openmeteo/paramTypes.ts";

import type { Dispatch, ReactNode, SetStateAction } from "react";
import {
  createContext,
  createElement,
  useContext,
  useEffect,
  useState,
} from "react";
import { z } from "zod";

import { getDefaultRange } from "../logic/dateUtils.ts";

export const temperatureLabels: Record<TemperatureUnit, string> = {
  celsius: "°C",
  fahrenheit: "°F",
};

export const windSpeedLabels: Record<WindSpeedUnit, string> = {
  ms: "m/s",
  kmh: "km/h",
  mph: "mph",
  kn: "kn",
};

export interface Options {
  windSpeedUnit: WindSpeedUnit;
  temperatureUnit: TemperatureUnit;
  startDate: ISODateString;
  endDate: ISODateString;
  useDefaultRange: boolean;
}

interface OptionContextValue {
  options: Options;
  setOptions: Dispatch<SetStateAction<Options>>;
}

const optionStorageKey = "weatherapp.options";

const OptionContext = createContext<OptionContextValue | null>(null);

function getDefaultOptions(): Options {
  return {
    windSpeedUnit: "ms",
    temperatureUnit: "celsius",
    useDefaultRange: true,
    ...getDefaultRange(),
  };
}

const optionsSchema = z
  .object({
    windSpeedUnit: z.enum(["kmh", "ms", "mph", "kn"]),
    temperatureUnit: z.enum(["celsius", "fahrenheit"]),
    startDate: z.iso.date(),
    endDate: z.iso.date(),
    useDefaultRange: z.boolean(),
  })
  .refine((data) => data.endDate >= data.startDate, {
    message: "End date cannot be earlier than start date.",
    path: ["endDate"],
  });

export function isOptions(value: unknown): value is Options {
  return optionsSchema.safeParse(value).success;
}

function getInitialOptions(): Options {
  try {
    const savedOptions = window.localStorage.getItem(optionStorageKey);

    if (!savedOptions) return getDefaultOptions();

    // Preserve saved ranges from before the automatic range flag was added.
    const parsed: unknown = {
      useDefaultRange: false,
      ...JSON.parse(savedOptions),
    };
    if (isOptions(parsed)) {
      return parsed.useDefaultRange
        ? { ...parsed, ...getDefaultRange() }
        : parsed;
    }

    console.warn("Saved options are invalid.");
  } catch (error) {
    console.warn("Could not read saved options.", error);
  }

  return getDefaultOptions();
}

export function OptionProvider({ children }: { children: ReactNode }) {
  const [options, setOptions] = useState(getInitialOptions);

  // Keep an open dashboard on today's forecast across local midnight.
  useEffect(() => {
    if (!options.useDefaultRange) return;

    const midnight = new Date();
    midnight.setHours(24, 0, 0, 0);
    const timer = window.setTimeout(() => {
      setOptions((current) =>
        current.useDefaultRange
          ? { ...current, ...getDefaultRange() }
          : current,
      );
    }, midnight.getTime() - Date.now());

    return () => window.clearTimeout(timer);
  }, [options.useDefaultRange, options.startDate]);

  useEffect(() => {
    try {
      window.localStorage.setItem(optionStorageKey, JSON.stringify(options));
    } catch (error) {
      console.error("Could not save options.", error);
    }
  }, [options]);

  return createElement(
    OptionContext.Provider,
    { value: { options, setOptions } },
    children,
  );
}

export function useOptions() {
  const context = useContext(OptionContext);
  if (!context) {
    throw new Error("useOptions must be used within an OptionProvider");
  }
  return context;
}
