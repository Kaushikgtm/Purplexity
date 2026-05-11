// Shared Prisma client instance — import this anywhere in the app instead of
// creating a new PrismaClient() each time. Reusing one client avoids opening
// a new database connection on every request.
//
// Prisma v7 requires a database adapter to be passed in. For PostgreSQL we use
// PrismaPg, which uses the `pg` driver under the hood and reads the connection
// string from the DATABASE_URL environment variable (loaded by dotenv).
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "./generated/prisma/client";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });

export const prisma = new PrismaClient({ adapter });
