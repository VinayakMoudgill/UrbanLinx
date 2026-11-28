import dotenv from "dotenv";
dotenv.config();

import "express-async-errors";
import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { sequelize } from "./models";
import routes from "./routes";

const app = express();
const PORT = Number(process.env.PORT) || 5000;

const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:3000")
  .split(",")
  .map((s) => s.trim());

app.use(
  cors({
    origin: (origin, cb) => {
      if (!origin || allowedOrigins.includes(origin)) return cb(null, true);
      cb(new Error(`CORS blocked for origin ${origin}`));
    },
    credentials: true,
  })
);
app.use(express.json());
app.use(cookieParser());

app.get("/", (_req, res) => res.json({ name: "UrbanLinx API", status: "ok" }));
app.get("/health", (_req, res) => res.json({ status: "ok", time: new Date().toISOString() }));
app.use("/api", routes);

app.use((_req, res) => res.status(404).json({ message: "Route not found" }));

app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
  console.error(err);
  if (err.name === "SequelizeValidationError" || err.name === "SequelizeUniqueConstraintError") {
    return res.status(400).json({ message: err.errors?.map((e: any) => e.message).join(", ") || err.message });
  }
  res.status(err.status || 500).json({ message: err.message || "Internal server error" });
});

const start = async () => {
  try {
    await sequelize.authenticate();
    await sequelize.sync({ alter: process.env.DB_SYNC_ALTER === "true" });
    console.log("Database connected");
    app.listen(PORT, () => console.log(`UrbanLinx API listening on port ${PORT}`));
  } catch (err) {
    console.error("Failed to start server:", err);
    process.exit(1);
  }
};

start();
