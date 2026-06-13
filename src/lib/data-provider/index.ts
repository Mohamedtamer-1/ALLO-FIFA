import type { DataProvider } from "./types";
import { ApiFootballProvider } from "./api-football-provider";
import { JsonDataProvider } from "./json-provider";
import { CsvDataProvider } from "./csv-provider";
import { FotMobProvider } from "./fotmob-provider";

export type DataProviderType = "api-football" | "json" | "csv" | "fotmob";

export function getDataProvider(type?: string): DataProvider {
  const provider = (type ?? process.env.DATA_PROVIDER ?? "fotmob").toLowerCase();

  switch (provider) {
    case "json":
      return new JsonDataProvider(process.env.WORLD_CUP_JSON_PATH);
    case "csv":
      return new CsvDataProvider(process.env.WORLD_CUP_CSV_DIR);
    case "api-football":
      return new ApiFootballProvider();
    case "fotmob":
      return new FotMobProvider();
    default:
      return new FotMobProvider();
  }
}

export function getWorldCupSeason(): number {
  return parseInt(process.env.WORLD_CUP_SEASON ?? "2026", 10);
}

export * from "./types";
