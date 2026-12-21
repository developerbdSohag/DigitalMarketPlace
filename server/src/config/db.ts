import { MongoClient, Db, Collection } from "mongodb";
import { env } from "./env.js";
import { AppError } from "../utils/errors.js";
import type {
  UserDoc,
  CategoryDoc,
  ProductDoc,
  OrderDoc,
  PaymentDoc,
  ReviewDoc,
} from "../types/index.js";

let client: MongoClient | null = null;
let dbInstance: Db | null = null;
let connectPromise: Promise<Db> | null = null;

export async function connectDB(): Promise<Db> {
  if (dbInstance) return dbInstance;
  if (connectPromise) return connectPromise;

  if (!env.mongodbUri) {
    throw new AppError(
      "Database is not connected yet. Please add MONGODB_URI to the server environment variables in Vercel and redeploy.",
      503,
      "DB_NOT_CONFIGURED"
    );
  }

  connectPromise = (async () => {
    try {
      const mongoClient = new MongoClient(env.mongodbUri, {
        maxPoolSize: 10,
        minPoolSize: 1,
        serverSelectionTimeoutMS: 10000,
      });
      await mongoClient.connect();
      client = mongoClient;
      dbInstance = mongoClient.db(env.mongodbDbName);
      return dbInstance;
    } catch (connErr: any) {
      throw new AppError(
        "Unable to connect to MongoDB. Please verify MONGODB_URI and allow 0.0.0.0/0 in MongoDB Atlas Network Access.",
        503,
        "DB_CONNECTION_FAILED"
      );
    }
  })();

  try {
    return await connectPromise;
  } catch (err) {
    connectPromise = null;
    throw err;
  }
}

export function getDb(): Db {
  if (!dbInstance) {
    throw new Error("Database not initialized. Call connectDB() first.");
  }
  return dbInstance;
}

export function getClient(): MongoClient {
  if (!client) {
    throw new Error("MongoClient not initialized. Call connectDB() first.");
  }
  return client;
}

export const collections = {
  users: (): Collection<UserDoc> => getDb().collection<UserDoc>("user"),
  categories: (): Collection<CategoryDoc> => getDb().collection<CategoryDoc>("categories"),
  products: (): Collection<ProductDoc> => getDb().collection<ProductDoc>("products"),
  orders: (): Collection<OrderDoc> => getDb().collection<OrderDoc>("orders"),
  payments: (): Collection<PaymentDoc> => getDb().collection<PaymentDoc>("payments"),
  reviews: (): Collection<ReviewDoc> => getDb().collection<ReviewDoc>("reviews"),
};

export async function closeDB(): Promise<void> {
  if (client) {
    await client.close();
    client = null;
    dbInstance = null;
    connectPromise = null;
  }
}
