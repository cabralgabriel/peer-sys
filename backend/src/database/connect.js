import mongoose from "mongoose";

export async function connectDB(mongoUri = process.env.MONGO_URI) {
  if (!mongoUri) {
    throw new Error("MONGO_URI não está configurada.");
  }
  await mongoose.connect(mongoUri);
  return mongoose.connection;
}
