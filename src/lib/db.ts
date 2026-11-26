import mongoose from "mongoose";

type MongoCache = { conn: typeof mongoose | null; promise: Promise<typeof mongoose> | null };
const globalForMongo = globalThis as typeof globalThis & { inkwellMongo?: MongoCache };
const cache = globalForMongo.inkwellMongo ?? { conn: null, promise: null };
globalForMongo.inkwellMongo = cache;

export async function connectDB() {
  if (cache.conn) return cache.conn;
  const mongoUri = process.env.MONGODB_URI ?? process.env.MONGO_DB_URI;
  if (!mongoUri) throw new Error("MongoDB is not configured. Add the MONGODB_URI runtime secret.");
  if (!cache.promise) cache.promise = mongoose.connect(mongoUri, { autoIndex: true, serverSelectionTimeoutMS: 8000 });
  cache.conn = await cache.promise;
  return cache.conn;
}
