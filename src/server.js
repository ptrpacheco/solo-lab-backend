import express from "express";
import "dotenv/config";
import job from "./lib/cron.js";

import authRoutes from "./routes/authRoutes.js";
import readingRoutes from "./routes/readingRoutes.js";
import reportRoutes from "./routes/reportRoutes.js";
import sensorRoutes from "./routes/sensorRoutes.js";
import { connectDB } from "./lib/db.js";

const app = express();
const PORT = process.env.PORT || 3000;

job.start()
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/reading", readingRoutes);
app.use("/api/report", reportRoutes);
app.use("/api/sensor", sensorRoutes);

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  connectDB();
});
