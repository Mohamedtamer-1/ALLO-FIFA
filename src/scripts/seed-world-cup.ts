import "dotenv/config";
import { seedWorldCupFromProvider } from "@/lib/world-cup/seed-and-sync";

async function main() {
  console.log("🌍 World Cup full seed\n");
  const result = await seedWorldCupFromProvider();
  console.log("\nDone:", result);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
