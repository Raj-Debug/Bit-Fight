import bcrypt from "bcrypt";
import crypto from "crypto";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import User from "../models/User.js";

function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

function createToken(userId) {
  return jwt.sign({ userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN,
  });
}

function toPublicUser(user) {
  return {
    _id: user._id,
    username: user.username,
    email: user.email,
    stats: user.stats,
    isGuest: Boolean(user.isGuest),
    createdAt: user.createdAt,
  };
}

export async function createGuestUser() {
  const suffix = crypto.randomBytes(3).toString("hex");
  const username = `guest_${suffix}`;
  const email = `${username}@bitfight.local`;
  const hashedPassword = await bcrypt.hash(crypto.randomBytes(16).toString("hex"), 10);

  const user = await User.create({
    username,
    email,
    password: hashedPassword,
    isGuest: true,
  });

  return { token: createToken(user._id), user: toPublicUser(user) };
}

export async function registerUser({ username, email, password }) {
  if (!username || !email || !password) {
    throw httpError(400, "Username, email and password are required");
  }

  if (password.length < 6) {
    throw httpError(400, "Password must be at least 6 characters");
  }

  const existing = await User.findOne({ $or: [{ email }, { username }] });
  if (existing) {
    throw httpError(409, "Email or username already taken");
  }

  const hashedPassword = await bcrypt.hash(password, 12);
  const user = await User.create({ username, email, password: hashedPassword });

  return { token: createToken(user._id), user: toPublicUser(user) };
}

export async function loginUser({ email, password }) {
  const user = await User.findOne({ email }).select("+password");

  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw httpError(401, "Invalid credentials");
  }

  return { token: createToken(user._id), user: toPublicUser(user) };
}

export async function getUserById(userId) {
  const user = mongoose.Types.ObjectId.isValid(userId)
    ? await User.findById(userId)
    : null;

  if (!user) {
    throw httpError(404, "User not found");
  }

  return user;
}

export async function updateUsername(userId, rawUsername) {
  const username = String(rawUsername ?? "").trim();
  if (!/^[a-zA-Z0-9_-]{2,20}$/.test(username)) {
    throw httpError(
      400,
      "Username must be 2–20 characters (letters, numbers, _ or -)"
    );
  }

  const taken = await User.findOne({ username, _id: { $ne: userId } });
  if (taken) {
    throw httpError(409, "Username already taken");
  }

  const updated = await User.findByIdAndUpdate(
    userId,
    { username },
    { new: true }
  );
  if (!updated) {
    throw httpError(404, "User not found");
  }

  return toPublicUser(updated);
}
