import userModel from "../models/user.model.js";
import dbConnect from "../util/dbconnect.js";

// Get users
export const getUsers = async () => {
  try {
    const users = await userModel.find({}).select("-password -__v");

    return {
      status: "ok",
      message: "Users fetched successfully",
      data: users,
    };
  } catch (error) {
    console.error("Error fetching users:", error);
    return {
      status: "error",
      message: "An error occurred while fetching users",
      data: [],
      error: error.message,
    };
  }
};

// Get User by id
export const getUserById = async (id) => {
  try {
    const user = userModel.findById(id);
    return user;
  } catch (error) {
    console.error("Der skete en fejl", error);
    throw new Error("Der skete en fejl:", error);
  }
};

// Create User
export const createUser = async ({ name }) => {
  await dbConnect();

  if (!name) {
    const e = new Error("Name is required");
    e.statusCode = 400;
    throw e;
  }

  try {
    const user = await userModel.create({ name: name });
    return user;
  } catch (err) {
    if (err?.code === 11000) {
      const e = new Error("User with this name already exists");
      e.statusCode = 409;
      throw e;
    }

    if (err?.name === "ValidationError") {
      const e = new Error("Invalid user data");
      e.statusCode = 400;
      throw e;
    }
    throw err;
  }
};
