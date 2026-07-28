import { MongoClient } from 'mongodb';

const uri = process.env.MONGO_URL;
const dbName = process.env.DB_NAME || 'nirbaan_scoreboard';

let cached = global._mongo;
if (!cached) cached = global._mongo = { client: null, db: null };

export async function getDb() {
  if (cached.db) return cached.db;
  const client = new MongoClient(uri, { maxPoolSize: 10 });
  await client.connect();
  cached.client = client;
  cached.db = client.db(dbName);
  return cached.db;
}
