import "dotenv/config";
import fs from "fs";
import path from "path";
import postgres from "postgres";

async function main() {
  const migrationsDir = path.join(process.cwd(), "drizzle", "migrations");
  const files = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith(".sql"))
    .sort();
  const client = postgres(process.env.DATABASE_URL!, { prepare: false });

  for (const file of files) {
    const migration = fs.readFileSync(path.join(migrationsDir, file), "utf-8");
    console.log(`Applying ${file}...`);
    await client.unsafe(migration);
  }

  await client.end();
  console.log("✅ Migrations applied.");
}

main().catch((err) => {
  console.error("Migration failed:", err);
  process.exit(1);
});
