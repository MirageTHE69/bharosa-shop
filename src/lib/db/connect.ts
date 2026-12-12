import mongoose from 'mongoose';

// Standard Next.js + Mongoose pattern: cache the connection on the global
// object so hot-reload in dev doesn't open a new connection on every request.
interface MongooseCache {
  promise: Promise<typeof mongoose> | null;
}

declare global {
  var _mongooseCache: MongooseCache | undefined;
}

const cache: MongooseCache = global._mongooseCache ?? { promise: null };
global._mongooseCache = cache;

// Thrown when MONGODB_URI is set but the cluster can't be reached. Public data
// readers rethrow it so pages show the (shop) error screen with a retry button
// instead of silently rendering "no products".
export class DatabaseUnavailableError extends Error {
  constructor(cause: unknown) {
    super('Database is temporarily unavailable', { cause });
    this.name = 'DatabaseUnavailableError';
  }
}

export function rethrowIfDatabaseDown(err: unknown): void {
  if (err instanceof DatabaseUnavailableError) throw err;
}

// Serverless cold starts can take several seconds to reach Atlas, so allow a
// generous selection timeout and retry once before giving up.
const CONNECT_OPTIONS = {
  bufferCommands: false,
  serverSelectionTimeoutMS: 12000,
  connectTimeoutMS: 12000,
  maxPoolSize: 10,
};
const MAX_ATTEMPTS = 2;

export async function connectDB(): Promise<typeof mongoose | null> {
  if (mongoose.connection.readyState === 1) return mongoose;
  if (cache.promise) return cache.promise;

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.warn('MONGODB_URI is not set. Add it in Vercel / .env.local to enable database.');
    return null;
  }

  cache.promise = connectWithRetry(uri);
  try {
    return await cache.promise;
  } finally {
    cache.promise = null;
  }
}

async function connectWithRetry(uri: string): Promise<typeof mongoose> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      return await mongoose.connect(uri, CONNECT_OPTIONS);
    } catch (err) {
      lastError = err;
      console.error(`Failed to connect to MongoDB (attempt ${attempt}/${MAX_ATTEMPTS})`);
    }
  }

  throw new DatabaseUnavailableError(lastError);
}
