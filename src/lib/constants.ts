export const POINTS = {
  match_winner: 1,
  goalscorer: 2,
  assist: 2,
  clean_sheet: 2,
  exact_score: 3,
  group_qualifier: 1,
  round_of_32: 1,
  round_of_16_qualifier: 2,
  quarter_final_qualifier: 2,
  semi_final_qualifier: 3,
  finalist: 5,
} as const;

export const PREDICTION_LOCK_MINUTES = 15;

export const STAGE_LABELS: Record<string, string> = {
  group: "Group Stage",
  round_of_32: "Round of 32",
  round_of_16: "Round of 16",
  quarter_final: "Quarter-Finals",
  semi_final: "Semi-Finals",
  third_place: "Third Place",
  final: "Final",
};

export const USERNAME_REGEX = /^[a-zA-Z0-9_]{3,20}$/;

export const RESERVED_USERNAMES = [
  "admin",
  "allo",
  "allo-fifa",
  "allofifa",
  "fifa",
  "moderator",
  "support",
  "system",
];
