import { Inngest } from "inngest";

export const inngest = new Inngest({ id: "allo-fifa" });

export type Events = {
  "match/finished": { data: { matchId: string } };
  "stage/resolved": { data: { stageType: string; teamIds: string[] } };
};
