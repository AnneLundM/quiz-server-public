import express from "express";
import answerModel from "../models/answer.model.js";
import quizModel from "../models/quiz.model.js";
import mongoose from "mongoose";
import auth from "../middleware/auth.middleware.js";

const progressRoute = express.Router();

progressRoute.get("/quiz/progress/:userId", auth, async (req, res) => {
  try {
    const userId = req.user?._id || req.params.userId || req.query.userId;

    if (!userId) {
      return res.status(401).send({ message: "Login påkrævet" });
    }

    if (!mongoose.isValidObjectId(userId)) {
      return res.status(400).send({ message: "Ugyldigt userId" });
    }

    const total = await quizModel.countDocuments();

    const [answeredCount, correctCount] = await Promise.all([
      answerModel.countDocuments({ user: userId }),
      answerModel.countDocuments({ user: userId, isCorrect: true }),
    ]);

    const answeredQuizIds = await answerModel.distinct("quiz", {
      user: userId,
    });

    const nextQuiz = await quizModel
      .findOne({ _id: { $nin: answeredQuizIds } })
      .sort({ createdAt: 1 })
      .select({ _id: 1 })
      .lean();

    const progressPct = total ? Math.round((answeredCount / total) * 100) : 0;

    return res.status(200).send({
      status: "ok",
      data: {
        total,
        answeredCount,
        correctCount,
        progressPct,
        nextQuizId: nextQuiz?._id || null,
        done: answeredCount >= total,
      },
    });
  } catch (err) {
    console.error("progress error:", err);
    return res.status(500).send({ message: "Der skete en fejl" });
  }
});

progressRoute.get("/quiz/next", auth, async (req, res) => {
  try {
    const userId = req.user?._id || req.query.userId;
    if (!userId) return res.status(401).send({ message: "Login påkrævet" });

    const answeredQuizIds = await answerModel.distinct("quiz", {
      user: userId,
    });
    const nextQuiz = await quizModel
      .findOne({ _id: { $nin: answeredQuizIds } })
      .sort({ createdAt: 1 })
      .select({ _id: 1, question: 1, image: 1 })
      .lean();

    if (!nextQuiz) {
      return res.status(200).send({
        status: "ok",
        data: {
          nextQuizId: null,
          message: "Du er færdig med alle spørgsmål 🎉",
        },
      });
    }

    return res.status(200).send({
      status: "ok",
      data: { nextQuizId: nextQuiz._id, nextPreview: nextQuiz },
    });
  } catch (err) {
    console.error("next quiz error:", err);
    return res.status(500).send({ message: "Der skete en fejl" });
  }
});

export default progressRoute;
