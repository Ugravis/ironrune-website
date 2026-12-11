import fp from "fastify-plugin";
import type { DatabaseConnection } from "../db/client.js";

declare module "fastify" {
  interface FastifyInstance {
    database: DatabaseConnection;
  }
}

export const databasePlugin = fp<{ connection: DatabaseConnection }>(
  async (app, { connection }) => {
    app.decorate("database", connection);
    app.addHook("onClose", async () => connection.close());
  },
  { name: "database" },
);
