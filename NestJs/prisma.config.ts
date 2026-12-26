import { existsSync } from 'node:fs';
import { defineConfig } from 'prisma/config';

// o Prisma 7 não carrega mais o .env sozinho
if (existsSync('.env')) process.loadEnvFile('.env');

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  // sem env(): ele falharia no "prisma generate", que roda sem DATABASE_URL
  datasource: { url: process.env.DATABASE_URL },
});
