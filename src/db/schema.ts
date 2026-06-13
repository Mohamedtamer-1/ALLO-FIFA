import {
  pgTable,
  uuid,
  text,
  timestamp,
  integer,
  boolean,
  smallint,
  pgEnum,
  jsonb,
  uniqueIndex,
  index,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// ─── Enums ───────────────────────────────────────────────────────────────────

export const matchStatusEnum = pgEnum("match_status", [
  "scheduled",
  "live",
  "halftime",
  "finished",
  "postponed",
  "cancelled",
]);

export const stageTypeEnum = pgEnum("stage_type", [
  "group",
  "round_of_32",
  "round_of_16",
  "quarter_final",
  "semi_final",
  "third_place",
  "final",
]);

export const eventTypeEnum = pgEnum("event_type", [
  "goal",
  "own_goal",
  "penalty_goal",
  "missed_penalty",
  "assist",
  "red_card",
  "yellow_card",
  "substitution",
]);

export const predictionTargetEnum = pgEnum("prediction_target", [
  "group_qualifier",
  "round_of_32",
  "round_of_16",
  "quarter_final",
  "semi_final",
  "finalist",
]);

export const scoreSourceEnum = pgEnum("score_source", [
  "match_winner",
  "exact_score",
  "goalscorer",
  "assist",
  "clean_sheet",
  "group_qualifier",
  "round_of_16_qualifier",
  "quarter_final_qualifier",
  "semi_final_qualifier",
  "finalist",
]);

export const scoringRunStatusEnum = pgEnum("scoring_run_status", [
  "pending",
  "running",
  "completed",
  "failed",
]);

export const syncLogStatusEnum = pgEnum("sync_log_status", [
  "running",
  "success",
  "failed",
  "partial",
]);

// ─── Auth.js tables ──────────────────────────────────────────────────────────

export const users = pgTable(
  "users",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    googleId: text("google_id").unique(),
    email: text("email").notNull().unique(),
    emailVerified: timestamp("email_verified", { mode: "date" }),
    username: text("username").unique(),
    name: text("name"),
    image: text("image"),
    usernameSetAt: timestamp("username_set_at", { mode: "date" }),
    totalPoints: integer("total_points").notNull().default(0),
    matchPoints: integer("match_points").notNull().default(0),
    tournamentPoints: integer("tournament_points").notNull().default(0),
    lastScoreAt: timestamp("last_score_at", { mode: "date" }),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("idx_users_username_lower").on(table.username)]
);

export const accounts = pgTable(
  "accounts",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    provider: text("provider").notNull(),
    providerAccountId: text("provider_account_id").notNull(),
    refresh_token: text("refresh_token"),
    access_token: text("access_token"),
    expires_at: integer("expires_at"),
    token_type: text("token_type"),
    scope: text("scope"),
    id_token: text("id_token"),
    session_state: text("session_state"),
  },
  (table) => [
    uniqueIndex("accounts_provider_unique").on(table.provider, table.providerAccountId),
  ]
);

export const sessions = pgTable("sessions", {
  id: uuid("id").primaryKey().defaultRandom(),
  sessionToken: text("session_token").notNull().unique(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  expires: timestamp("expires", { mode: "date" }).notNull(),
});

export const verificationTokens = pgTable("verification_tokens", {
  identifier: text("identifier").notNull(),
  token: text("token").notNull(),
  expires: timestamp("expires", { mode: "date" }).notNull(),
});

// ─── Tournament ──────────────────────────────────────────────────────────────

export const groups = pgTable("groups", {
  id: uuid("id").primaryKey().defaultRandom(),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
});

export const teams = pgTable("teams", {
  id: uuid("id").primaryKey().defaultRandom(),
  apiExternalId: integer("api_external_id").unique(),
  name: text("name").notNull(),
  code: text("code"),
  flagUrl: text("flag_url"),
  groupId: uuid("group_id").references(() => groups.id),
  isEliminated: boolean("is_eliminated").notNull().default(false),
  createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
});

export const tournamentStages = pgTable("tournament_stages", {
  id: uuid("id").primaryKey().defaultRandom(),
  stage: stageTypeEnum("stage").notNull().unique(),
  displayName: text("display_name").notNull(),
  sortOrder: smallint("sort_order").notNull(),
});

export const groupStandings = pgTable(
  "group_standings",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    groupId: uuid("group_id")
      .notNull()
      .references(() => groups.id),
    teamId: uuid("team_id")
      .notNull()
      .references(() => teams.id),
    position: smallint("position").notNull(),
    played: smallint("played").default(0),
    won: smallint("won").default(0),
    drawn: smallint("drawn").default(0),
    lost: smallint("lost").default(0),
    goalsFor: smallint("goals_for").default(0),
    goalsAgainst: smallint("goals_against").default(0),
    goalDifference: smallint("goal_difference").default(0),
    points: smallint("points").default(0),
    isQualified: boolean("is_qualified").default(false),
    syncedAt: timestamp("synced_at", { mode: "date" }),
  },
  (table) => [
    uniqueIndex("group_standings_group_team").on(table.groupId, table.teamId),
    uniqueIndex("group_standings_group_position").on(table.groupId, table.position),
  ]
);

export const players = pgTable("players", {
  id: uuid("id").primaryKey().defaultRandom(),
  apiExternalId: integer("api_external_id").unique(),
  teamId: uuid("team_id")
    .notNull()
    .references(() => teams.id),
  name: text("name").notNull(),
  position: text("position"),
  jerseyNumber: smallint("jersey_number"),
  photoUrl: text("photo_url"),
  isActive: boolean("is_active").default(true),
});

export const matches = pgTable(
  "matches",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    apiExternalId: integer("api_external_id").unique(),
    stageId: uuid("stage_id")
      .notNull()
      .references(() => tournamentStages.id),
    groupId: uuid("group_id").references(() => groups.id),
    homeTeamId: uuid("home_team_id")
      .notNull()
      .references(() => teams.id),
    awayTeamId: uuid("away_team_id")
      .notNull()
      .references(() => teams.id),
    kickoffAt: timestamp("kickoff_at", { mode: "date" }).notNull(),
    status: matchStatusEnum("status").notNull().default("scheduled"),
    homeScore: smallint("home_score"),
    awayScore: smallint("away_score"),
    winnerTeamId: uuid("winner_team_id").references(() => teams.id),
    isScored: boolean("is_scored").notNull().default(false),
    scoredAt: timestamp("scored_at", { mode: "date" }),
    lastSyncedAt: timestamp("last_synced_at", { mode: "date" }),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [
    index("idx_matches_kickoff").on(table.kickoffAt),
    index("idx_matches_status").on(table.status),
  ]
);

export const matchEvents = pgTable(
  "match_events",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    matchId: uuid("match_id")
      .notNull()
      .references(() => matches.id, { onDelete: "cascade" }),
    apiExternalId: integer("api_external_id"),
    eventType: eventTypeEnum("event_type").notNull(),
    minute: smallint("minute"),
    playerId: uuid("player_id").references(() => players.id),
    assistPlayerId: uuid("assist_player_id").references(() => players.id),
    teamId: uuid("team_id").references(() => teams.id),
    detail: jsonb("detail"),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("match_events_api").on(table.matchId, table.apiExternalId),
  ]
);

export const matchPlayerStats = pgTable(
  "match_player_stats",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    matchId: uuid("match_id")
      .notNull()
      .references(() => matches.id, { onDelete: "cascade" }),
    playerId: uuid("player_id")
      .notNull()
      .references(() => players.id, { onDelete: "cascade" }),
    teamId: uuid("team_id")
      .notNull()
      .references(() => teams.id),
    isStarting: boolean("is_starting").notNull().default(false),
    minutesPlayed: smallint("minutes_played").notNull().default(0),
    goals: smallint("goals").notNull().default(0),
    assists: smallint("assists").notNull().default(0),
    yellowCards: smallint("yellow_cards").notNull().default(0),
    redCards: smallint("red_cards").notNull().default(0),
    cleanSheet: boolean("clean_sheet").notNull().default(false),
    syncedAt: timestamp("synced_at", { mode: "date" }),
  },
  (table) => [
    uniqueIndex("match_player_stats_unique").on(table.matchId, table.playerId),
    index("idx_match_player_stats_match").on(table.matchId),
  ]
);

// ─── Predictions ─────────────────────────────────────────────────────────────

export const matchPredictions = pgTable(
  "match_predictions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    matchId: uuid("match_id")
      .notNull()
      .references(() => matches.id, { onDelete: "cascade" }),
    predictedHomeScore: smallint("predicted_home_score").notNull(),
    predictedAwayScore: smallint("predicted_away_score").notNull(),
    predictedWinnerId: uuid("predicted_winner_id").references(() => teams.id),
    cleanSheetGkId: uuid("clean_sheet_gk_id").references(() => players.id),
    isLocked: boolean("is_locked").notNull().default(false),
    lockedAt: timestamp("locked_at", { mode: "date" }),
    isScored: boolean("is_scored").notNull().default(false),
    pointsEarned: integer("points_earned").notNull().default(0),
    pointsBreakdown: jsonb("points_breakdown"),
    submittedAt: timestamp("submitted_at", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("match_predictions_user_match").on(table.userId, table.matchId)]
);

export const matchPredictionGoalscorers = pgTable(
  "match_prediction_goalscorers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    predictionId: uuid("prediction_id")
      .notNull()
      .references(() => matchPredictions.id, { onDelete: "cascade" }),
    playerId: uuid("player_id")
      .notNull()
      .references(() => players.id),
  },
  (table) => [
    uniqueIndex("prediction_goalscorer_unique").on(table.predictionId, table.playerId),
  ]
);

export const matchPredictionAssists = pgTable(
  "match_prediction_assists",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    predictionId: uuid("prediction_id")
      .notNull()
      .references(() => matchPredictions.id, { onDelete: "cascade" }),
    playerId: uuid("player_id")
      .notNull()
      .references(() => players.id),
  },
  (table) => [
    uniqueIndex("prediction_assist_unique").on(table.predictionId, table.playerId),
  ]
);

export const tournamentPredictions = pgTable(
  "tournament_predictions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    targetType: predictionTargetEnum("target_type").notNull(),
    teamId: uuid("team_id")
      .notNull()
      .references(() => teams.id),
    groupId: uuid("group_id").references(() => groups.id),
    predictedPosition: smallint("predicted_position"),
    isLocked: boolean("is_locked").notNull().default(false),
    pointsEarned: integer("points_earned").notNull().default(0),
    isCorrect: boolean("is_correct"),
    resolvedAt: timestamp("resolved_at", { mode: "date" }),
    submittedAt: timestamp("submitted_at", { mode: "date" }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { mode: "date" }).notNull().defaultNow(),
  }
);

export const stageQualifiers = pgTable(
  "stage_qualifiers",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    stageId: uuid("stage_id")
      .notNull()
      .references(() => tournamentStages.id),
    teamId: uuid("team_id")
      .notNull()
      .references(() => teams.id),
    groupId: uuid("group_id").references(() => groups.id),
    position: smallint("position"),
    resolvedAt: timestamp("resolved_at", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [uniqueIndex("stage_qualifiers_unique").on(table.stageId, table.teamId)]
);

// ─── Scoring ─────────────────────────────────────────────────────────────────

export const userScores = pgTable(
  "user_scores",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    matchId: uuid("match_id").references(() => matches.id),
    tournamentPredictionId: uuid("tournament_prediction_id").references(
      () => tournamentPredictions.id
    ),
    source: scoreSourceEnum("source").notNull(),
    points: integer("points").notNull(),
    metadata: jsonb("metadata"),
    createdAt: timestamp("created_at", { mode: "date" }).notNull().defaultNow(),
  },
  (table) => [index("idx_user_scores_user").on(table.userId, table.createdAt)]
);

export const scoringRuns = pgTable("scoring_runs", {
  id: uuid("id").primaryKey().defaultRandom(),
  matchId: uuid("match_id")
    .notNull()
    .references(() => matches.id)
    .unique(),
  status: scoringRunStatusEnum("status").notNull().default("pending"),
  startedAt: timestamp("started_at", { mode: "date" }),
  completedAt: timestamp("completed_at", { mode: "date" }),
  usersProcessed: integer("users_processed").default(0),
  totalPointsAwarded: integer("total_points_awarded").default(0),
  errorMessage: text("error_message"),
});

export const syncLogs = pgTable(
  "sync_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    jobType: text("job_type").notNull(),
    status: syncLogStatusEnum("status").notNull().default("running"),
    message: text("message"),
    metadata: jsonb("metadata"),
    startedAt: timestamp("started_at", { mode: "date" }).notNull().defaultNow(),
    completedAt: timestamp("completed_at", { mode: "date" }),
  },
  (table) => [index("idx_sync_logs_job_type").on(table.jobType, table.startedAt)]
);

// ─── Relations ─────────────────────────────────────────────────────────────────

export const usersRelations = relations(users, ({ many }) => ({
  matchPredictions: many(matchPredictions),
  tournamentPredictions: many(tournamentPredictions),
  userScores: many(userScores),
}));

export const teamsRelations = relations(teams, ({ one, many }) => ({
  group: one(groups, { fields: [teams.groupId], references: [groups.id] }),
  players: many(players),
}));

export const matchesRelations = relations(matches, ({ one, many }) => ({
  stage: one(tournamentStages, {
    fields: [matches.stageId],
    references: [tournamentStages.id],
  }),
  group: one(groups, { fields: [matches.groupId], references: [groups.id] }),
  homeTeam: one(teams, {
    fields: [matches.homeTeamId],
    references: [teams.id],
    relationName: "homeTeam",
  }),
  awayTeam: one(teams, {
    fields: [matches.awayTeamId],
    references: [teams.id],
    relationName: "awayTeam",
  }),
  events: many(matchEvents),
  predictions: many(matchPredictions),
}));

export const matchPredictionsRelations = relations(matchPredictions, ({ one, many }) => ({
  user: one(users, { fields: [matchPredictions.userId], references: [users.id] }),
  match: one(matches, { fields: [matchPredictions.matchId], references: [matches.id] }),
  goalscorers: many(matchPredictionGoalscorers),
  assists: many(matchPredictionAssists),
}));

export const matchPredictionGoalscorersRelations = relations(
  matchPredictionGoalscorers,
  ({ one }) => ({
    prediction: one(matchPredictions, {
      fields: [matchPredictionGoalscorers.predictionId],
      references: [matchPredictions.id],
    }),
    player: one(players, {
      fields: [matchPredictionGoalscorers.playerId],
      references: [players.id],
    }),
  })
);

export const matchPredictionAssistsRelations = relations(matchPredictionAssists, ({ one }) => ({
  prediction: one(matchPredictions, {
    fields: [matchPredictionAssists.predictionId],
    references: [matchPredictions.id],
  }),
  player: one(players, {
    fields: [matchPredictionAssists.playerId],
    references: [players.id],
  }),
}));

export const playersRelations = relations(players, ({ one }) => ({
  team: one(teams, { fields: [players.teamId], references: [teams.id] }),
}));

export const matchEventsRelations = relations(matchEvents, ({ one }) => ({
  match: one(matches, { fields: [matchEvents.matchId], references: [matches.id] }),
  player: one(players, { fields: [matchEvents.playerId], references: [players.id] }),
}));

export const matchPlayerStatsRelations = relations(matchPlayerStats, ({ one }) => ({
  match: one(matches, { fields: [matchPlayerStats.matchId], references: [matches.id] }),
  player: one(players, { fields: [matchPlayerStats.playerId], references: [players.id] }),
  team: one(teams, { fields: [matchPlayerStats.teamId], references: [teams.id] }),
}));

// ─── Types ───────────────────────────────────────────────────────────────────

export type User = typeof users.$inferSelect;
export type Match = typeof matches.$inferSelect;
export type Team = typeof teams.$inferSelect;
export type Player = typeof players.$inferSelect;
export type MatchPrediction = typeof matchPredictions.$inferSelect;
export type TournamentPrediction = typeof tournamentPredictions.$inferSelect;

export type PointsBreakdown = {
  matchWinner?: { earned: number; max: number; correct: boolean };
  exactScore?: { earned: number; max: number; correct: boolean };
  goalscorers?: { earned: number; max: number; correct: string[] };
  assists?: { earned: number; max: number; correct: string[] };
  cleanSheet?: { earned: number; max: number; correct: boolean };
};
