import fs from "fs";
import { PDFParse } from "pdf-parse";

export interface ParsedSquadPlayer {
  jerseyNumber: number;
  name: string;
  position: "GK" | "DF" | "MF" | "FW";
  firstName: string;
  lastName: string;
}

export interface ParsedSquad {
  teamName: string;
  fifaCode: string;
  players: ParsedSquadPlayer[];
}

const TEAM_HEADER = /^(.+?)\s+\(([A-Z]{3})\)\s*$/;
const PLAYER_LINE = /^(GK|DF|MF|FW)\s+/;
const PAGE_FOOTER = /Page\s+\d+\s*\/\s*\d+/i;

function sanitizeText(text: string): string {
  return text.replace(/\u0000/g, "").replace(/\r/g, "");
}

function formatNamePart(part: string): string {
  return part
    .split(/(\s|-)/)
    .map((token) => {
      if (!token || token === " " || token === "-") return token;
      if (token.length <= 3 && token === token.toUpperCase()) return token;
      return token.charAt(0).toUpperCase() + token.slice(1).toLowerCase();
    })
    .join("");
}

function buildPlayerName(firstName: string, lastName: string, fallback: string): string {
  const first = firstName.trim();
  const last = lastName.trim();
  if (first && last) return `${formatNamePart(first)} ${formatNamePart(last)}`.trim();
  if (fallback.trim()) return formatNamePart(fallback.trim());
  return "Unknown";
}

function parsePlayerLine(line: string): Omit<ParsedSquadPlayer, "jerseyNumber"> | null {
  const cols = line.split("\t").map((c) => c.trim());
  const posMatch = cols[0]?.match(/^(GK|DF|MF|FW)\s+(.+)$/);
  if (!posMatch) return null;

  const position = posMatch[1] as ParsedSquadPlayer["position"];
  const playerNameCol = posMatch[2].trim();
  const firstName = cols[1] ?? "";
  const lastName = cols[2] ?? "";

  return {
    position,
    name: buildPlayerName(firstName, lastName, playerNameCol),
    firstName,
    lastName,
  };
}

function isJerseyNumberLine(line: string): boolean {
  return /^\d{1,2}$/.test(line.trim());
}

export function parseSquadsFromText(rawText: string): ParsedSquad[] {
  const lines = sanitizeText(rawText).split("\n");
  const squads: ParsedSquad[] = [];
  let i = 0;

  while (i < lines.length) {
    const trimmed = lines[i].trim();
    const headerMatch = trimmed.match(TEAM_HEADER);
    if (!headerMatch) {
      i++;
      continue;
    }

    const teamName = headerMatch[1].trim();
    const fifaCode = headerMatch[2];
    i++;

    if (i < lines.length && lines[i].includes("POS") && lines[i].includes("PLAYER")) {
      i++;
    }

    const playerRows: Omit<ParsedSquadPlayer, "jerseyNumber">[] = [];
    while (i < lines.length) {
      const line = lines[i].trim();
      if (!line) {
        i++;
        continue;
      }
      if (line.startsWith("ROLE") || TEAM_HEADER.test(line)) break;
      if (PLAYER_LINE.test(line)) {
        const player = parsePlayerLine(line);
        if (player) playerRows.push(player);
      }
      i++;
    }

    while (i < lines.length) {
      const line = lines[i].trim();
      if (TEAM_HEADER.test(line)) break;
      if (PAGE_FOOTER.test(line)) {
        i++;
        break;
      }
      i++;
    }

    const jerseyNumbers: number[] = [];
    while (i < lines.length && jerseyNumbers.length < playerRows.length) {
      const line = lines[i].trim();
      if (TEAM_HEADER.test(line)) break;
      if (isJerseyNumberLine(line)) {
        jerseyNumbers.push(parseInt(line, 10));
        i++;
        continue;
      }
      if (!line) {
        i++;
        continue;
      }
      if (jerseyNumbers.length > 0) break;
      i++;
    }

    if (playerRows.length === 0) continue;

    const players: ParsedSquadPlayer[] = playerRows.map((row, idx) => ({
      ...row,
      jerseyNumber: jerseyNumbers[idx] ?? idx + 1,
    }));

    squads.push({ teamName, fifaCode, players });
  }

  return squads;
}

export async function extractPdfText(pdfPath: string): Promise<string> {
  const buf = fs.readFileSync(pdfPath);
  const parser = new PDFParse({ data: buf });
  try {
    const result = await parser.getText();
    return result.text;
  } finally {
    await parser.destroy();
  }
}

export async function parseSquadsFromPdf(pdfPath: string): Promise<ParsedSquad[]> {
  const text = await extractPdfText(pdfPath);
  return parseSquadsFromText(text);
}
