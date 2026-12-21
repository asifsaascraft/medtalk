
import express from "express";

import {
  createConference,
  getConferences,
  getAllConferences,
  getConferenceById,
  getPublicConferenceById,
  getRegisteredConferenceDetails,
  updateConference,
  deleteConference,
  getPublicConferences,
  getAllPublicConferences,
  getPublicConferencesByType,
  getAllPublicConferencesByType,
} from "../controllers/conferenceController.js";

import protect from "../middlewares/protect.js";
import authorize from "../middlewares/authorize.js";
import uploadConferenceFiles from "../middlewares/uploadConference.js";

const router = express.Router();

//==================================================
// PUBLIC ROUTES
//==================================================

// Active conferences with pagination.
router.get("/public", getPublicConferences);

// Active conferences without pagination.
router.get("/public/all", getAllPublicConferences);

// Active conferences by type with pagination.
router.get(
  "/public/type/:conferenceType",
  getPublicConferencesByType,
);

// Active conferences by type without pagination.
router.get(
  "/public/type/:conferenceType/all",
  getAllPublicConferencesByType,
);

// New: Public conference details using slug.
router.get(
  "/public/slug/:slug",
  getPublicConferenceById,
);

// Existing: Public conference details using ObjectId.
router.get(
  "/public/:id",
  getPublicConferenceById,
);

//==================================================
// USER: REGISTERED CONFERENCE DETAILS
//==================================================

// New: Registered conference details using slug.
router.get(
  "/slug/:slug/registered-details",
  protect,
  authorize("user"),
  getRegisteredConferenceDetails,
);

// Existing: Registered conference details using ObjectId.
router.get(
  "/:id/registered-details",
  protect,
  authorize("user"),
  getRegisteredConferenceDetails,
);

//==================================================
// ADMIN ROUTES
//==================================================

// Get all conferences with pagination.
router.get(
  "/",
  protect,
  authorize("admin"),
  getConferences,
);

// Get all conferences without pagination.
router.get(
  "/all",
  protect,
  authorize("admin"),
  getAllConferences,
);

// Create conference.
router.post(
  "/",
  protect,
  authorize("admin"),
  uploadConferenceFiles,
  createConference,
);

//==================================================
// ADMIN: SLUG-BASED ROUTES
//==================================================

// Get conference by slug.
router.get(
  "/slug/:slug",
  protect,
  authorize("admin"),
  getConferenceById,
);

// Update conference by slug.
router.put(
  "/slug/:slug",
  protect,
  authorize("admin"),
  uploadConferenceFiles,
  updateConference,
);

// Delete conference by slug.
router.delete(
  "/slug/:slug",
  protect,
  authorize("admin"),
  deleteConference,
);

//==================================================
// ADMIN: EXISTING OBJECTID ROUTES
//==================================================

// Get conference by ID.
router.get(
  "/:id",
  protect,
  authorize("admin"),
  getConferenceById,
);

// Update conference by ID.
router.put(
  "/:id",
  protect,
  authorize("admin"),
  uploadConferenceFiles,
  updateConference,
);

// Delete conference by ID.
router.delete(
  "/:id",
  protect,
  authorize("admin"),
  deleteConference,
);

export default router;
