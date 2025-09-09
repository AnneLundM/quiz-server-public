import express from "express";
import { createUser, getUserById, getUsers } from "../handlers/user.handler.js";
import userModel from "../models/user.model.js";

const userRoute = express.Router();

// Get all users
userRoute.get("/users", async (req, res) => {
  try {
    const result = await getUsers();

    if (result.status === "ok") {
      return res.status(200).send(result);
    }

    return res.status(500).send(result);
  } catch (error) {
    console.error("Error fetching users:", error);
    return res.status(500).send({
      status: "error",
      message: "Internal server error",
      error: error.message,
    });
  }
});

// Get User by id
userRoute.get("/user/:id", async (req, res) => {
  try {
    const user = await getUserById(req.params.id);

    return res.status(200).send({
      status: "ok",
      data: user,
    });
  } catch (error) {
    return res.status(500).send({
      status: "error",
      message: error.message,
    });
  }
});

// Create User
userRoute.post("/user", async (req, res) => {
  try {
    const user = await createUser(req.body);
    return res.status(201).json({
      status: "ok",
      message: "User created successfully",
      data: user,
    });
  } catch (err) {
    console.error("Error creating user:", err);
    const status = err.statusCode || 500;
    const message = err.message || "An error occurred while creating the user";
    return res.status(status).json({ status: "error", message, data: [] });
  }
});

export default userRoute;
