import type { ISODateString } from "../types/openmeteo/paramTypes";

export function getLocalISODate(date = new Date()): ISODateString {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}` as ISODateString;
}

export function getDefaultRange(today = new Date()) {
  const endDate = new Date(today);
  endDate.setDate(endDate.getDate() + 6);
  return {
    startDate: getLocalISODate(today),
    endDate: getLocalISODate(endDate),
  };
}
