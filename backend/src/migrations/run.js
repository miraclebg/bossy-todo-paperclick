import db from '../db.js';
import { up } from './001_initial.js';

// Create migrations tracking table
db.exec(`
  CREATE TABLE IF NOT EXISTS _migrations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    applied_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

const applied = db.prepare('SELECT name FROM _migrations').all().map(r => r.name);

const migrations = [
  { name: '001_initial', fn: up },
];

for (const migration of migrations) {
  if (!applied.includes(migration.name)) {
    migration.fn(db);
    db.prepare('INSERT INTO _migrations (name) VALUES (?)').run(migration.name);
    console.log(`Applied migration: ${migration.name}`);
  }
}

console.log('All migrations applied.');
