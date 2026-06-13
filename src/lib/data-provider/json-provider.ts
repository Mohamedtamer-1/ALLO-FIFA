import fs from "fs";
import path from "path";
import type {
  DataProvider,
  ProviderMatch,
  ProviderMatchDetails,
  ProviderPlayer,
  ProviderStandings,
  ProviderTeam,
  ProviderWorldCupBundle,
  ExternalId,
} from "./types";
import { externalIdKey } from "./types";

const DEFAULT_PATH = path.join(process.cwd(), "data", "world-cup", "world-cup.json");

export class JsonDataProvider implements DataProvider {
  readonly name = "json";
  private bundle: ProviderWorldCupBundle | null = null;
  private filePath: string;

  constructor(filePath?: string) {
    this.filePath = filePath ?? DEFAULT_PATH;
  }

  private load(): ProviderWorldCupBundle {
    if (this.bundle) return this.bundle;

    if (!fs.existsSync(this.filePath)) {
      throw new Error(`JSON data file not found: ${this.filePath}`);
    }

    const raw = fs.readFileSync(this.filePath, "utf-8");
    this.bundle = JSON.parse(raw) as ProviderWorldCupBundle;
    return this.bundle;
  }

  async getTeams(): Promise<ProviderTeam[]> {
    return this.load().teams;
  }

  async getPlayers(): Promise<ProviderPlayer[]> {
    return this.load().players;
  }

  async getGroups() {
    return this.load().groups;
  }

  async getMatches(): Promise<ProviderMatch[]> {
    return this.load().matches;
  }

  async getMatchDetails(matchExternalId: ExternalId): Promise<ProviderMatchDetails | null> {
    const bundle = this.load();
    const key = externalIdKey(matchExternalId);
    const details = bundle.matchDetails?.[key];
    if (details) return details;

    const match = bundle.matches.find((m) => externalIdKey(m.externalId) === key);
    if (!match) return null;

    return { match, events: [], playerStats: [] };
  }

  async getStandings(): Promise<ProviderStandings> {
    const bundle = this.load();
    return bundle.standings ?? { groups: [], knockoutQualifiers: [] };
  }

  getBundle(): ProviderWorldCupBundle {
    return this.load();
  }
}
