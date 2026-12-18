import dotenv from "dotenv";

dotenv.config();

const isProd = process.env.NODE_ENV === "production";

export const config = {
  port: Number(process.env.PORT) || 5000,
  host: process.env.HOST || (isProd ? "0.0.0.0" : "127.0.0.1"),
  mongoUri: process.env.MONGO_URI || "mongodb://127.0.0.1:27017/lost_and_found",
  jwtSecret: process.env.JWT_SECRET || "dev-secret",
  campusDomain: (process.env.CAMPUS_DOMAIN || "campus.edu").replace(/^@/, "").toLowerCase(),
  adminEmail: (process.env.ADMIN_EMAIL || "admin@campus.edu").toLowerCase(),
};
