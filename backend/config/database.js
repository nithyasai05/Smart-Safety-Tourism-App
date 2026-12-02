import { Sequelize } from "sequelize";
import dotenv from "dotenv";

// Load environment variables when this module is imported directly
dotenv.config();

const {
  DB_NAME,
  DB_USER,
  MYSQL_PASSWORD,
  DB_HOST,
  DB_PORT,
  DB_SSL_REQUIRED = "true",
  NODE_ENV,
  ALLOW_DB_SYNC = "false",
  FORCE_LOCAL_DB,
} = process.env;

const sequelize = new Sequelize(
  DB_NAME || "defaultdb",
  DB_USER || "root",
  MYSQL_PASSWORD || "",
  {
    // Default to localhost for demo/safe server runs.
    // Example (commented production URL): // DB_HOST="prod.db.example.com"
    host:
      FORCE_LOCAL_DB === "true" || NODE_ENV === "production"
        ? "localhost"
        : DB_HOST || "localhost",
    port: DB_PORT ? Number(DB_PORT) : 3306,
    dialect: "mysql",
    logging: false,
    dialectOptions:
      DB_SSL_REQUIRED === "true"
        ? {
            ssl: {
              require: true,
              rejectUnauthorized: false,
            },
          }
        : {},
  },
);

const connectDB = async () => {
  await sequelize.authenticate();
  console.log("📊 MySQL Connected");

  // Create missing tables by default without altering existing schemas.
  await sequelize.sync(
    ALLOW_DB_SYNC === "true" ? { alter: true } : {},
  );
  console.log(
    ALLOW_DB_SYNC === "true"
      ? "📊 Database synchronized with schema alterations"
      : "📊 Missing database tables created",
  );
};

export default connectDB;
export { sequelize };
