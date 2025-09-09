/* læser miljøvariabler ind fra .env.local så process.env.CLIENT_URL og andre variabler ikke bliver undefined */
import dotenv from "dotenv";
import * as path from "path";
import { fileURLToPath } from "url";
dotenv.config();

import express from "express";
import cors from "cors";
import dbConnect from "./util/dbconnect.js";
import quizRoute from "./routes/quiz.routes.js";
import userRoute from "./routes/user.routes.js";
import answerRoute from "./routes/answer.routes.js";
import cookieParser from "cookie-parser";
import statsRoute from "./routes/quizstats.routes.js";
import progressRoute from "./routes/progress.route.js";
import authRouter from "./routes/auth/auth.js";

// MongoDB
dbConnect();

// Server
const expressServer = express();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = process.env.PORT || 3000;

// Tillader requests fra forskellige porte
expressServer.use(cors());

// CORS
const allowed = process.env.CORS_ORIGIN?.split(",").map((s) => s.trim());
expressServer.use(cors({ origin: allowed || true, credentials: true }));

// Body parsing
expressServer.use(express.json());
expressServer.use(express.urlencoded({ extended: true }));

// Cookies
expressServer.use(cookieParser());

// Routes
expressServer.use(quizRoute);
expressServer.use(userRoute);
expressServer.use(answerRoute);
expressServer.use(statsRoute);
expressServer.use(progressRoute);
expressServer.use(authRouter);

expressServer.use((req, res, next) => {
  // kun håndtér hvis der faktisk findes en index.html for sitet
  res.sendFile(path.join(__dirname, "index.html"), (err) => {
    if (err) next(); // gå videre hvis ikke fundet
  });
});

//Starter serveren
expressServer.listen(PORT, "0.0.0.0", () => {
  console.log(`API listening on ${PORT}`);
});
