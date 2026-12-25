import { validateEnvironment } from "@foodistador/config";
import { createApp } from "./app.js";
import { InMemoryRepository, PostgresRepository, type Repository } from "./repository.js";

async function main() {
  const env = validateEnvironment();
  let repository: Repository;
  if (env.DATABASE_URL) {
    repository = new PostgresRepository(env.DATABASE_URL);
  } else {
    repository = new InMemoryRepository();
  }
  const app = await createApp({ repository, logLevel: env.LOG_LEVEL });
  await app.listen({ host: env.API_HOST, port: env.PORT });

  const shutdown = async (signal: string) => {
    app.log.info({ signal }, "Graceful shutdown started");
    await app.close();
    process.exit(0);
  };
  process.once("SIGTERM", () => void shutdown("SIGTERM"));
  process.once("SIGINT", () => void shutdown("SIGINT"));
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
