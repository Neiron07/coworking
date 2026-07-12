import { Pool } from "pg";

declare global {
  // eslint-disable-next-line no-var
  var _cwPool: Pool | undefined;
}

export function getPool(): Pool {
  if (!global._cwPool) {
    global._cwPool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false },
      max: 3,
    });
  }
  return global._cwPool;
}
