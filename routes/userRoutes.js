import express from "express";

import {
  getAllUsers,
  getUsersAdmin,
  getUserBySlug,
  updateUserProfile,
} from "../controllers/userController.js";

import protect from "../middlewares/protect.js";
import authorize from "../middlewares/authorize.js";

const router = express.Router();

// All User Management APIs are admin-only.

//==================================================
// GET ALL USERS
//==================================================

router.get("/", protect, authorize("admin"), getAllUsers);

//==================================================
// GET USERS WITH PAGINATION
//==================================================

router.get("/admin", protect, authorize("admin"), getUsersAdmin);

//==================================================
// GET USER BY SLUG
//==================================================

router.get("/slug/:slug", protect, authorize("admin"), getUserBySlug);

//==================================================
// UPDATE USER BY SLUG
//==================================================

router.patch("/slug/:slug", protect, authorize("admin"), updateUserProfile);

//==================================================
// UPDATE USER BY OBJECT ID
// Backward Compatibility
//==================================================

router.patch("/:id", protect, authorize("admin"), updateUserProfile);

export default router;
