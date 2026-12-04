import { Router } from "express";
import {
  registerUser,
  loginUser,
  getUserById,
  createGuestUser,
  updateUsername,
} from "../services/auth.service.js";
import { authMiddleware } from "../middleware/auth.middleware.js";

const router = Router();

router.post("/guest", async (req, res) => {
  try {
    const { token, user } = await createGuestUser();
    res.status(201).json({ token, user });
  } catch (error) {
    res.status(error.status || 500).json({ message: error.message });
  }
});

router.post("/register", async (req, res) => {
  try {
    const { token, user } = await registerUser(req.body);
    res.status(201).json({ token, user });
  } catch (error) {
    res.status(error.status || 500).json({ message: error.message });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { token, user } = await loginUser(req.body);
    res.status(200).json({ token, user });
  } catch (error) {
    res.status(error.status || 500).json({ message: error.message });
  }
});

router.get("/me", authMiddleware, async (req, res) => {
  try {
    const user = await getUserById(req.user.id);
    res.status(200).json({ user });
  } catch (error) {
    res.status(error.status || 500).json({ message: error.message });
  }
});

router.patch("/username", authMiddleware, async (req, res) => {
  try {
    const user = await updateUsername(req.user.id, req.body?.username);
    res.status(200).json({ user });
  } catch (error) {
    res.status(error.status || 500).json({ message: error.message });
  }
});

export default router;
