import "dotenv/config";
import { seedFromJsonFile } from "@/lib/world-cup/seed-and-sync";

async function main() {
  const filePath = process.argv[2] ?? process.env.WORLD_CUP_JSON_PATH;
  console.log(`📄 Importing World Cup data from JSON${filePath ? `: ${filePath}` : ""}\n`);
  const result = await seedFromJsonFile(filePath);
  console.log("\nDone:", result);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
