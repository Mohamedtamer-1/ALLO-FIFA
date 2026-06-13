import { getAllTeams, getPlayersByTeam } from "@/lib/queries";
import { handleApiError } from "@/lib/errors";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const teamId = searchParams.get("teamId");

    if (teamId) {
      const players = await getPlayersByTeam(teamId);
      return Response.json(players);
    }

    const teams = await getAllTeams();
    return Response.json(teams);
  } catch (error) {
    return handleApiError(error);
  }
}
