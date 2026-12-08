import "dotenv/config";
import { Pool } from "pg";

const connectionString = process.env.DATABASE_URL?.trim();

if (!connectionString) {
  throw new Error(
    "DATABASE_URL não foi definida. Configure a connection string do Neon no arquivo backend/.env.",
  );
}

let parsedConnectionString: URL;

try {
  parsedConnectionString = new URL(connectionString);
} catch {
  throw new Error(
    "DATABASE_URL inválida. Use a connection string PostgreSQL completa do Neon (postgresql://...).",
  );
}

if (
  !["postgres:", "postgresql:"].includes(parsedConnectionString.protocol) ||
  !parsedConnectionString.hostname
) {
  throw new Error(
    "DATABASE_URL inválida. Use a connection string PostgreSQL completa do Neon (postgresql://...).",
  );
}

const pool = new Pool({
  connectionString,
});

export default pool;
