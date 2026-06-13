import "dotenv/config";
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "../db/schema";

const client = postgres(process.env.DATABASE_URL!, { prepare: false });
const db = drizzle(client, { schema });

const GROUP_CODES = ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L"];

const TEAM_DATA: Record<string, Array<{ name: string; code: string; flag: string }>> = {
  A: [
    { name: "United States", code: "USA", flag: "https://flagcdn.com/w80/us.png" },
    { name: "Mexico", code: "MEX", flag: "https://flagcdn.com/w80/mx.png" },
    { name: "Canada", code: "CAN", flag: "https://flagcdn.com/w80/ca.png" },
    { name: "Uruguay", code: "URU", flag: "https://flagcdn.com/w80/uy.png" },
  ],
  B: [
    { name: "Brazil", code: "BRA", flag: "https://flagcdn.com/w80/br.png" },
    { name: "Argentina", code: "ARG", flag: "https://flagcdn.com/w80/ar.png" },
    { name: "Colombia", code: "COL", flag: "https://flagcdn.com/w80/co.png" },
    { name: "Chile", code: "CHI", flag: "https://flagcdn.com/w80/cl.png" },
  ],
  C: [
    { name: "France", code: "FRA", flag: "https://flagcdn.com/w80/fr.png" },
    { name: "England", code: "ENG", flag: "https://flagcdn.com/w80/gb-eng.png" },
    { name: "Germany", code: "GER", flag: "https://flagcdn.com/w80/de.png" },
    { name: "Spain", code: "ESP", flag: "https://flagcdn.com/w80/es.png" },
  ],
  D: [
    { name: "Portugal", code: "POR", flag: "https://flagcdn.com/w80/pt.png" },
    { name: "Netherlands", code: "NED", flag: "https://flagcdn.com/w80/nl.png" },
    { name: "Belgium", code: "BEL", flag: "https://flagcdn.com/w80/be.png" },
    { name: "Italy", code: "ITA", flag: "https://flagcdn.com/w80/it.png" },
  ],
  E: [
    { name: "Japan", code: "JPN", flag: "https://flagcdn.com/w80/jp.png" },
    { name: "South Korea", code: "KOR", flag: "https://flagcdn.com/w80/kr.png" },
    { name: "Australia", code: "AUS", flag: "https://flagcdn.com/w80/au.png" },
    { name: "Saudi Arabia", code: "KSA", flag: "https://flagcdn.com/w80/sa.png" },
  ],
  F: [
    { name: "Morocco", code: "MAR", flag: "https://flagcdn.com/w80/ma.png" },
    { name: "Senegal", code: "SEN", flag: "https://flagcdn.com/w80/sn.png" },
    { name: "Nigeria", code: "NGA", flag: "https://flagcdn.com/w80/ng.png" },
    { name: "Egypt", code: "EGY", flag: "https://flagcdn.com/w80/eg.png" },
  ],
  G: [
    { name: "Croatia", code: "CRO", flag: "https://flagcdn.com/w80/hr.png" },
    { name: "Denmark", code: "DEN", flag: "https://flagcdn.com/w80/dk.png" },
    { name: "Switzerland", code: "SUI", flag: "https://flagcdn.com/w80/ch.png" },
    { name: "Serbia", code: "SRB", flag: "https://flagcdn.com/w80/rs.png" },
  ],
  H: [
    { name: "Poland", code: "POL", flag: "https://flagcdn.com/w80/pl.png" },
    { name: "Ukraine", code: "UKR", flag: "https://flagcdn.com/w80/ua.png" },
    { name: "Sweden", code: "SWE", flag: "https://flagcdn.com/w80/se.png" },
    { name: "Wales", code: "WAL", flag: "https://flagcdn.com/w80/gb-wls.png" },
  ],
  I: [
    { name: "Ecuador", code: "ECU", flag: "https://flagcdn.com/w80/ec.png" },
    { name: "Peru", code: "PER", flag: "https://flagcdn.com/w80/pe.png" },
    { name: "Paraguay", code: "PAR", flag: "https://flagcdn.com/w80/py.png" },
    { name: "Venezuela", code: "VEN", flag: "https://flagcdn.com/w80/ve.png" },
  ],
  J: [
    { name: "Iran", code: "IRN", flag: "https://flagcdn.com/w80/ir.png" },
    { name: "Qatar", code: "QAT", flag: "https://flagcdn.com/w80/qa.png" },
    { name: "Iraq", code: "IRQ", flag: "https://flagcdn.com/w80/iq.png" },
    { name: "UAE", code: "UAE", flag: "https://flagcdn.com/w80/ae.png" },
  ],
  K: [
    { name: "Ghana", code: "GHA", flag: "https://flagcdn.com/w80/gh.png" },
    { name: "Cameroon", code: "CMR", flag: "https://flagcdn.com/w80/cm.png" },
    { name: "Tunisia", code: "TUN", flag: "https://flagcdn.com/w80/tn.png" },
    { name: "Algeria", code: "ALG", flag: "https://flagcdn.com/w80/dz.png" },
  ],
  L: [
    { name: "Costa Rica", code: "CRC", flag: "https://flagcdn.com/w80/cr.png" },
    { name: "Panama", code: "PAN", flag: "https://flagcdn.com/w80/pa.png" },
    { name: "Jamaica", code: "JAM", flag: "https://flagcdn.com/w80/jm.png" },
    { name: "Honduras", code: "HON", flag: "https://flagcdn.com/w80/hn.png" },
  ],
};

const SAMPLE_PLAYERS: Record<string, Array<{ name: string; position: string }>> = {
  BRA: [
    { name: "Vinicius Jr", position: "Forward" },
    { name: "Rodrygo", position: "Forward" },
    { name: "Neymar", position: "Forward" },
    { name: "Alisson", position: "Goalkeeper" },
    { name: "Casemiro", position: "Midfielder" },
  ],
  ARG: [
    { name: "Lionel Messi", position: "Forward" },
    { name: "Lautaro Martinez", position: "Forward" },
    { name: "Julian Alvarez", position: "Forward" },
    { name: "Emiliano Martinez", position: "Goalkeeper" },
    { name: "Angel Di Maria", position: "Midfielder" },
  ],
  FRA: [
    { name: "Kylian Mbappe", position: "Forward" },
    { name: "Ousmane Dembele", position: "Forward" },
    { name: "Antoine Griezmann", position: "Midfielder" },
    { name: "Hugo Lloris", position: "Goalkeeper" },
  ],
  ENG: [
    { name: "Harry Kane", position: "Forward" },
    { name: "Bukayo Saka", position: "Forward" },
    { name: "Phil Foden", position: "Midfielder" },
    { name: "Jordan Pickford", position: "Goalkeeper" },
  ],
};

async function seed() {
  console.log("🌱 Seeding Allo FIFA database...\n");

  const stages = [
    { stage: "group" as const, displayName: "Group Stage", sortOrder: 1 },
    { stage: "round_of_32" as const, displayName: "Round of 32", sortOrder: 2 },
    { stage: "round_of_16" as const, displayName: "Round of 16", sortOrder: 3 },
    { stage: "quarter_final" as const, displayName: "Quarter-Finals", sortOrder: 4 },
    { stage: "semi_final" as const, displayName: "Semi-Finals", sortOrder: 5 },
    { stage: "third_place" as const, displayName: "Third Place", sortOrder: 6 },
    { stage: "final" as const, displayName: "Final", sortOrder: 7 },
  ];

  for (const stage of stages) {
    await db.insert(schema.tournamentStages).values(stage).onConflictDoNothing();
  }
  console.log("✓ Tournament stages");

  const groupStage = await db.query.tournamentStages.findFirst({
    where: (s, { eq }) => eq(s.stage, "group"),
  });

  if (!groupStage) throw new Error("Group stage not found");

  const groupMap: Record<string, string> = {};

  for (const code of GROUP_CODES) {
    const [group] = await db
      .insert(schema.groups)
      .values({ code, name: `Group ${code}` })
      .onConflictDoNothing()
      .returning();

    const existingGroup =
      group ??
      (await db.query.groups.findFirst({ where: (g, { eq }) => eq(g.code, code) }));
    if (!existingGroup) continue;
    groupMap[code] = existingGroup.id;

    const teams = TEAM_DATA[code];
    for (let i = 0; i < teams.length; i++) {
      const t = teams[i];
      const [team] = await db
        .insert(schema.teams)
        .values({
          apiExternalId: GROUP_CODES.indexOf(code) * 10 + i + 1,
          name: t.name,
          code: t.code,
          flagUrl: t.flag,
          groupId: existingGroup.id,
        })
        .onConflictDoNothing()
        .returning();

      const teamRecord =
        team ??
        (await db.query.teams.findFirst({ where: (tm, { eq }) => eq(tm.code, t.code) }));
      if (!teamRecord) continue;

      await db
        .insert(schema.groupStandings)
        .values({
          groupId: existingGroup.id,
          teamId: teamRecord.id,
          position: i + 1,
        })
        .onConflictDoNothing();

      const playerList = SAMPLE_PLAYERS[t.code];
      if (playerList) {
        for (let p = 0; p < playerList.length; p++) {
          await db
            .insert(schema.players)
            .values({
              apiExternalId: teamRecord.apiExternalId! * 100 + p,
              teamId: teamRecord.id,
              name: playerList[p].name,
              position: playerList[p].position,
            })
            .onConflictDoNothing();
        }
      }
    }
  }
  console.log("✓ 48 teams across 12 groups");

  const allTeams = await db.query.teams.findMany();
  const bra = allTeams.find((t) => t.code === "BRA")!;
  const arg = allTeams.find((t) => t.code === "ARG")!;
  const fra = allTeams.find((t) => t.code === "FRA")!;
  const eng = allTeams.find((t) => t.code === "ENG")!;

  const now = new Date();
  const matchFixtures = [
    {
      apiExternalId: 1001,
      homeTeamId: bra.id,
      awayTeamId: arg.id,
      groupId: groupMap["B"],
      kickoffAt: new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000),
      status: "scheduled" as const,
    },
    {
      apiExternalId: 1002,
      homeTeamId: fra.id,
      awayTeamId: eng.id,
      groupId: groupMap["C"],
      kickoffAt: new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000),
      status: "scheduled" as const,
    },
    {
      apiExternalId: 1003,
      homeTeamId: allTeams.find((t) => t.code === "USA")!.id,
      awayTeamId: allTeams.find((t) => t.code === "MEX")!.id,
      groupId: groupMap["A"],
      kickoffAt: new Date(now.getTime() + 45 * 60 * 1000),
      status: "scheduled" as const,
    },
    {
      apiExternalId: 1004,
      homeTeamId: allTeams.find((t) => t.code === "GER")!.id,
      awayTeamId: allTeams.find((t) => t.code === "ESP")!.id,
      groupId: groupMap["C"],
      kickoffAt: new Date(now.getTime() - 3 * 60 * 60 * 1000),
      status: "finished" as const,
      homeScore: 2,
      awayScore: 1,
      winnerTeamId: allTeams.find((t) => t.code === "GER")!.id,
    },
  ];

  for (const fixture of matchFixtures) {
    await db
      .insert(schema.matches)
      .values({ ...fixture, stageId: groupStage.id })
      .onConflictDoNothing();
  }
  console.log("✓ Sample matches (including 1 finished)");

  const finishedMatch = await db.query.matches.findFirst({
    where: (m, { eq }) => eq(m.apiExternalId, 1004),
  });

  if (finishedMatch) {
    const gerPlayers = await db.query.players.findMany({
      where: (p, { eq }) => eq(p.teamId, allTeams.find((t) => t.code === "GER")!.id),
    });
    const espPlayers = await db.query.players.findMany({
      where: (p, { eq }) => eq(p.teamId, allTeams.find((t) => t.code === "ESP")!.id),
    });

    if (gerPlayers[0]) {
      await db.insert(schema.matchEvents).values({
        matchId: finishedMatch.id,
        apiExternalId: 1,
        eventType: "goal",
        minute: 23,
        playerId: gerPlayers[0].id,
        teamId: allTeams.find((t) => t.code === "GER")!.id,
      }).onConflictDoNothing();
    }
    if (gerPlayers[1]) {
      await db.insert(schema.matchEvents).values({
        matchId: finishedMatch.id,
        apiExternalId: 2,
        eventType: "goal",
        minute: 67,
        playerId: gerPlayers[1].id,
        assistPlayerId: gerPlayers[2]?.id,
        teamId: allTeams.find((t) => t.code === "GER")!.id,
      }).onConflictDoNothing();
    }
    if (espPlayers[0]) {
      await db.insert(schema.matchEvents).values({
        matchId: finishedMatch.id,
        apiExternalId: 3,
        eventType: "goal",
        minute: 45,
        playerId: espPlayers[0].id,
        teamId: allTeams.find((t) => t.code === "ESP")!.id,
      }).onConflictDoNothing();
    }
  }
  console.log("✓ Match events for finished game");

  console.log("\n✅ Seed complete! Run `npm run dev` to start the app.");
  await client.end();
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
