import express from "express";

import protect from "../middlewares/protect.js";
import authorize from "../middlewares/authorize.js";

import {
  validateConferenceCoupon,
  registerForConference,
  getMyRegistrations,
  getMyRegistrationById,
  getRegistrations,
  getAllRegistrations,
  getConferenceRegisteredUsers,
  getAllConferenceRegisteredUsers,
  getRegistrationById,
  updateRegistrationStatus,
} from "../controllers/conferenceRegistrationController.js";

const router = express.Router();

// All registration APIs require authentication.
router.use(protect);

//==================================================
// USER APIs
//==================================================

// Validate coupon for Paid or Restricted conferences.
router.post(
  "/:conferenceId/validate-coupon",
  authorize("user"),
  validateConferenceCoupon,
);

// Register for Free, Restricted, or Paid conferences using a coupon.
router.post(
  "/:conferenceId/register",
  authorize("user"),
  registerForConference,
);

// Get current user's registrations.
router.get("/my", authorize("user"), getMyRegistrations);

// Get current user's registration by slug.
router.get("/my/slug/:slug", authorize("user"), getMyRegistrationById);

// Get current user's registration by ID.
router.get("/my/:registrationId", authorize("user"), getMyRegistrationById);

//==================================================
// ADMIN APIs
//==================================================

// Get registrations with pagination and filters.
router.get("/", authorize("admin"), getRegistrations);

// Get registrations without pagination.
router.get("/all", authorize("admin"), getAllRegistrations);

// Get registered users by conference slug with pagination.
router.get(
  "/conference/slug/:conferenceSlug/users",
  authorize("admin"),
  getConferenceRegisteredUsers,
);

// Get all registered users by conference slug without pagination.
router.get(
  "/conference/slug/:conferenceSlug/users/all",
  authorize("admin"),
  getAllConferenceRegisteredUsers,
);

// Get registration details by slug.
router.get("/slug/:slug", authorize("admin"), getRegistrationById);

// Update registration status by slug.
router.patch(
  "/slug/:slug/status",
  authorize("admin"),
  updateRegistrationStatus,
);

// Get registration details.
router.get("/:registrationId", authorize("admin"), getRegistrationById);

// Update registration status.
router.patch(
  "/:registrationId/status",
  authorize("admin"),
  updateRegistrationStatus,
);

export default router;
