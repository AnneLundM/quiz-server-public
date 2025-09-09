import bcryptjs from "bcryptjs";
import jwt from "jsonwebtoken";
import dbConnect from "../util/dbconnect.js";
import userModel from "../models/user.model.js";

export const signInUser = async (credentials) => {
  let result = { status: "error", message: "An Error Occurred", data: [] };

  try {
    await dbConnect();
    let user = await userModel.findOne({ name: credentials.name });

    if (!user) {
      result = { status: "error", message: "Brugeren findes ikke", data: [] };
    } else {
      const token = jwt.sign(
        {
          _id: user._id,
          name: user.name,
        },
        process.env.JWT_SECRET,
        {
          expiresIn: process.env.JWT_EXPIRES_IN,
        }
      );

      result = {
        status: "ok",
        message: `${user.name} user signed in successfully`,
        data: { token: token },
      };
    }
  } catch (error) {
    result = { status: "error", message: "Token Expired", data: {} };
  }
  return result;
};

export const signInWithToken = async (token) => {
  await dbConnect();

  let result = {
    status: "error",
    message: "Something happend, maybe the token expired",
    data: {},
  };

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    if (decoded) {
      let user = await userModel.findOne({ name: decoded.name });

      result = { status: "ok", message: "Token Auth Success", data: user };
    }
  } catch (error) {
    console.log(error);
  }

  return result;
};
