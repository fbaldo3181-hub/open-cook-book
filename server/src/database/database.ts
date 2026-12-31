import type { NodeSQLiteDatabase } from 'drizzle-orm/node-sqlite';
import type { relations } from './relations.js';

export type Database = NodeSQLiteDatabase<typeof relations>;
