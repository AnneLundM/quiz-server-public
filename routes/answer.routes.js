import express from "express";
import mongoose from "mongoose";
import quizModel from "../models/quiz.model.js";
import userModel from "../models/user.model.js";
import answerModel from "../models/answer.model.js";
import auth from "../middleware/auth.middleware.js";

const answerRoute = express.Router();

answerRoute.post("/quiz/:id/answer", auth, async (req, res) => {
  try {
    const { id } = req.params;
    const { optionId } = req.body || {};
    const userId = req.user?._id || req.body.userId;

    if (!optionId)
      return res.status(400).send({ message: "optionId er påkrævet" });
    if (!userId)
      return res
        .status(400)
        .send({ message: "userId mangler (eller login kræves)" });
    if (!mongoose.isValidObjectId(id) || !mongoose.isValidObjectId(optionId)) {
      return res.status(400).send({ message: "Ugyldigt id" });
    }

    const quiz = await quizModel.findById(id).lean();
    if (!quiz) return res.status(404).send({ message: "Quiz ikke fundet" });

    const optionExists = quiz.options?.some(
      (o) => String(o._id) === String(optionId)
    );
    if (!optionExists)
      return res
        .status(400)
        .send({ message: "optionId findes ikke på denne quiz" });

    const isCorrect = String(optionId) === String(quiz.correctOptionId);

    // 1) Opret brugerens svar (unik index {quiz, user} forhindrer dobbelt)
    const created = await answerModel.create({
      quiz: id,
      user: userId,
      optionId,
      isCorrect,
    });

    // 2) Opdater tællere på quiz (votes per option + global correctCount) og evt. brugerens correctAnswersCount
    const updates = [
      quizModel.updateOne(
        { _id: id, "options._id": optionId },
        {
          $inc: {
            "options.$.votes": 1,
            ...(isCorrect ? { correctCount: 1 } : {}),
          },
        }
      ),
    ];

    if (isCorrect) {
      updates.push(
        userModel.updateOne(
          { _id: userId },
          { $inc: { correctAnswersCount: 1 } }
        )
      );
    }

    await Promise.all(updates);

    // 3) Beregn progression til klienten (til progress bar + næste spørgsmål)
    const [total, answeredCount, correctCount, answeredQuizIds] =
      await Promise.all([
        quizModel.countDocuments(),
        answerModel.countDocuments({ user: userId }),
        answerModel.countDocuments({ user: userId, isCorrect: true }),
        answerModel.distinct("quiz", { user: userId }),
      ]);

    const nextQuiz = await quizModel
      .findOne({ _id: { $nin: answeredQuizIds } })
      .sort({ createdAt: 1 })
      .select({ _id: 1 })
      .lean();

    const progressPct = total ? Math.round((answeredCount / total) * 100) : 0;

    return res.status(201).send({
      status: "ok",
      message: "Svar gemt",
      data: {
        answerId: created._id,
        isCorrect,
        progress: {
          total,
          answeredCount,
          correctCount,
          progressPct,
          nextQuizId: nextQuiz?._id || null,
          done: answeredCount >= total,
        },
      },
    });
  } catch (e) {
    if (e?.code === 11000) {
      // Unikt index ramte -> brugeren har allerede svaret denne quiz
      return res
        .status(409)
        .send({ message: "Du har allerede besvaret denne quiz" });
    }
    console.error(e);
    return res.status(500).send({ message: "Internal server error" });
  }
});

export default answerRoute;
