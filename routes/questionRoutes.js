
import express from "express";

import protect from "../middlewares/protect.js";
import authorize from "../middlewares/authorize.js";

import {
  createQuestion,
  getMyQuestions,
  getPublicConferenceQuestions,
  getPublicConferenceHallQuestions,
  getAdminConferenceQuestions,
  getAdminConferenceHallQuestions,
} from "../controllers/questionController.js";

const router = express.Router();

//==================================================
// USER APIs
//==================================================

// Submit question using conference and hall IDs.
router.post(
  "/conferences/:conferenceId/halls/:hallId",
  protect,
  authorize("user"),
  createQuestion,
);

// Submit question using conference and hall slugs.
router.post(
  "/conferences/slug/:conferenceSlug/halls/slug/:hallSlug",
  protect,
  authorize("user"),
  createQuestion,
);

// Get my questions using IDs.
router.get(
  "/my/conferences/:conferenceId/halls/:hallId",
  protect,
  authorize("user"),
  getMyQuestions,
);

// Get my questions using slugs.
router.get(
  "/my/conferences/slug/:conferenceSlug/halls/slug/:hallSlug",
  protect,
  authorize("user"),
  getMyQuestions,
);

//==================================================
// PUBLIC APIs
//==================================================

// Conference-wise questions using ID.
router.get(
  "/public/conferences/:conferenceId",
  getPublicConferenceQuestions,
);

// Conference-wise questions using slug.
router.get(
  "/public/conferences/slug/:conferenceSlug",
  getPublicConferenceQuestions,
);

// Conference + hall-wise questions using IDs.
router.get(
  "/public/conferences/:conferenceId/halls/:hallId",
  getPublicConferenceHallQuestions,
);

// Conference + hall-wise questions using slugs.
router.get(
  "/public/conferences/slug/:conferenceSlug/halls/slug/:hallSlug",
  getPublicConferenceHallQuestions,
);

//==================================================
// ADMIN APIs
//==================================================

// Conference-wise questions using ID.
router.get(
  "/admin/conferences/:conferenceId",
  protect,
  authorize("admin"),
  getAdminConferenceQuestions,
);

// Conference-wise questions using slug.
router.get(
  "/admin/conferences/slug/:conferenceSlug",
  protect,
  authorize("admin"),
  getAdminConferenceQuestions,
);

// Conference + hall-wise questions using IDs.
router.get(
  "/admin/conferences/:conferenceId/halls/:hallId",
  protect,
  authorize("admin"),
  getAdminConferenceHallQuestions,
);

// Conference + hall-wise questions using slugs.
router.get(
  "/admin/conferences/slug/:conferenceSlug/halls/slug/:hallSlug",
  protect,
  authorize("admin"),
  getAdminConferenceHallQuestions,
);

export default router;
