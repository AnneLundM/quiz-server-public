import express from "express";
import mongoose from "mongoose";
import quizModel from "../models/quiz.model.js";
import userModel from "../models/user.model.js";
import answerModel from "../models/answer.model.js";

const statsRoute = express.Router();

statsRoute.get("/quiz/:id/stats", async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res
        .status(400)
        .json({ status: "error", message: "Ugyldigt quiz-id" });
    }

    const quiz = await quizModel.findById(id).lean();
    if (!quiz) {
      return res
        .status(404)
        .json({ status: "not_found", message: "Quiz ikke fundet" });
    }

    const agg = await answerModel.aggregate([
      { $match: { quiz: new mongoose.Types.ObjectId(id) } },
      {
        $group: {
          _id: "$optionId",
          votes: { $sum: 1 },
          correctVotes: {
            $sum: { $cond: [{ $eq: ["$isCorrect", true] }, 1, 0] },
          },
        },
      },
    ]);

    const countsByOption = new Map(agg.map((a) => [String(a._id), a.votes]));
    const totalVotes = agg.reduce((sum, a) => sum + a.votes, 0);

    const options = (quiz.options || []).map((opt) => {
      const votes = countsByOption.get(String(opt._id)) || 0;
      const isCorrect = String(opt._id) === String(quiz.correctOptionId);
      const percent = totalVotes ? Math.round((votes / totalVotes) * 100) : 0;
      return {
        _id: opt._id,
        text: opt.text,
        votes,
        percent,
        isCorrect,
      };
    });

    const correctCount = options.find((o) => o.isCorrect)?.votes || 0;

    return res.json({
      status: "ok",
      data: {
        quizId: quiz._id,
        question: quiz.question,
        totalVotes,
        correctCount,
        options,
        image: quiz.image ?? null,
        createdAt: quiz.createdAt ?? null,
        updatedAt: quiz.updatedAt ?? null,
      },
    });
  } catch (err) {
    console.error("Fejl ved /quiz/:id/stats:", err);
    return res
      .status(500)
      .json({ status: "error", message: "Intern serverfejl" });
  }
});

statsRoute.get("/stats/overview", async (_req, res) => {
  try {
    const [totalUsers, totalQuizzes, totalAnswers, totalCorrectAnswers] =
      await Promise.all([
        userModel.countDocuments({}),
        quizModel.countDocuments({}),
        answerModel.countDocuments({}),
        answerModel.countDocuments({ isCorrect: true }),
      ]);

    const topUsers = await userModel
      .find({ correctAnswersCount: { $gt: 0 } })
      .select({ name: 1, email: 1, correctAnswersCount: 1 })
      .sort({ correctAnswersCount: -1, _id: 1 })
      .limit(10)
      .lean();

    const perQuiz = await answerModel.aggregate([
      {
        $group: {
          _id: "$quiz",
          totalVotes: { $sum: 1 },
          correctCount: {
            $sum: { $cond: [{ $eq: ["$isCorrect", true] }, 1, 0] },
          },
        },
      },
      {
        $lookup: {
          from: "quizzes",
          localField: "_id",
          foreignField: "_id",
          as: "quiz",
        },
      },
      { $unwind: "$quiz" },
      {
        $project: {
          _id: 0,
          quizId: "$quiz._id",
          question: "$quiz.question",
          totalVotes: 1,
          correctCount: 1,
        },
      },
      { $sort: { totalVotes: -1, quizId: 1 } },
    ]);

    return res.json({
      status: "ok",
      data: {
        totals: {
          users: totalUsers,
          quizzes: totalQuizzes,
          answers: totalAnswers,
          correctAnswers: totalCorrectAnswers,
        },
        topUsers,
        perQuiz,
      },
    });
  } catch (err) {
    console.error("Fejl ved /stats/overview:", err);
    return res
      .status(500)
      .json({ status: "error", message: "Intern serverfejl" });
  }
});

export default statsRoute;
