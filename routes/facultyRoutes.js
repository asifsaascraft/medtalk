import express from "express";

import {
  createFaculty,
  getFaculties,
  getFacultyById,
  getFacultyBySlug,
  updateFaculty,
  deleteFaculty,
} from "../controllers/facultyController.js";

import protect from "../middlewares/protect.js";
import authorize from "../middlewares/authorize.js";

const router = express.Router();

//==================================================
// Admin Only Routes
//==================================================

// Create Faculty
router.post(
  "/",
  protect,
  authorize("admin"),
  createFaculty,
);

// Get All Faculties
// Pagination, Search, Filters, Sorting and Redis
router.get(
  "/",
  protect,
  authorize("admin"),
  getFaculties,
);

//==================================================
// Faculty By Slug
//==================================================

// Get Faculty By Slug
router.get(
  "/slug/:slug",
  protect,
  authorize("admin"),
  getFacultyBySlug,
);

// Update Faculty By Slug
router.put(
  "/slug/:slug",
  protect,
  authorize("admin"),
  updateFaculty,
);

// Delete Faculty By Slug
router.delete(
  "/slug/:slug",
  protect,
  authorize("admin"),
  deleteFaculty,
);

//==================================================
// Faculty By ID
//==================================================

// Get Faculty By ID
router.get(
  "/:id",
  protect,
  authorize("admin"),
  getFacultyById,
);

// Update Faculty By ID
router.put(
  "/:id",
  protect,
  authorize("admin"),
  updateFaculty,
);

// Delete Faculty By ID
router.delete(
  "/:id",
  protect,
  authorize("admin"),
  deleteFaculty,
);

export default router;