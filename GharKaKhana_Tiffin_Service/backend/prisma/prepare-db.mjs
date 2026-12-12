import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendDir = path.resolve(__dirname, '..');

dotenv.config({ path: path.join(backendDir, '.env') });

const dbUrl = process.env.DATABASE_URL || '';
const targetProvider =
  dbUrl.startsWith('postgres://') || dbUrl.startsWith('postgresql://')
    ? 'postgresql'
    : 'sqlite';

const schemaPath = path.join(__dirname, 'schema.prisma');
const current = fs.readFileSync(schemaPath, 'utf8');
const updated = current.replace(
  /(datasource\s+db\s*\{\s*provider\s*=\s*")[^"]+(")/,
  `$1${targetProvider}$2`
);

if (updated !== current) {
  fs.writeFileSync(schemaPath, updated, 'utf8');
  console.log(`[prepare-db] Switched Prisma datasource provider to "${targetProvider}".`);
} else {
  console.log(`[prepare-db] Prisma datasource provider is "${targetProvider}".`);
}
