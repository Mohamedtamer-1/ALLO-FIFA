import "dotenv/config";
import { seedFromCsvDir } from "@/lib/world-cup/seed-and-sync";

async function main() {
  const dir = process.argv[2] ?? process.env.WORLD_CUP_CSV_DIR;
  console.log(`📄 Importing World Cup data from CSV${dir ? `: ${dir}` : ""}\n`);
  const result = await seedFromCsvDir(dir);
  console.log("\nDone:", result);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
