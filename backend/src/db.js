"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.prisma = void 0;
// Shared Prisma client instance — import this anywhere in the app instead of
// creating a new PrismaClient() each time. Reusing one client avoids opening
// a new database connection on every request.
//
// Prisma v7 requires a database adapter to be passed in. For PostgreSQL we use
// PrismaPg, which uses the `pg` driver under the hood and reads the connection
// string from the DATABASE_URL environment variable (loaded by dotenv).
require("dotenv/config");
var adapter_pg_1 = require("@prisma/adapter-pg");
var client_1 = require("./generated/prisma/client");
var adapter = new adapter_pg_1.PrismaPg({ connectionString: process.env.DATABASE_URL });
exports.prisma = new client_1.PrismaClient({ adapter: adapter });
