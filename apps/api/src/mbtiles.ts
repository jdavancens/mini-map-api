import Database from 'better-sqlite3';

const dbByPath = new Map<string, Database.Database>();

function getDatabase(dbPath: string): Database.Database {
  let db = dbByPath.get(dbPath);
  if (!db) {
    db = new Database(dbPath, { readonly: true, fileMustExist: true });
    dbByPath.set(dbPath, db);
  }
  return db;
}

export function readMvtTile(dbPath: string, z: number, x: number, y: number): Buffer | null {
  const db = getDatabase(dbPath);
  const tmsY = (1 << z) - 1 - y;
  const row = db
    .prepare(
      `SELECT tile_data FROM tiles
       WHERE zoom_level = ? AND tile_column = ? AND tile_row = ?`,
    )
    .get(z, x, tmsY) as { tile_data: Buffer } | undefined;

  return row?.tile_data ?? null;
}
