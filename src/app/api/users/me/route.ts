import { getSessionUser } from "@/lib/session";
import { getUserStats } from "@/lib/queries";
import { handleApiError } from "@/lib/errors";

export async function GET() {
  try {
    const user = await getSessionUser();
    const stats = await getUserStats(user.id);
    return Response.json(stats);
  } catch (error) {
    return handleApiError(error);
  }
}
