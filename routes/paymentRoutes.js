import express from "express";

import protect from "../middlewares/protect.js";

import {
  createPaymentOrder,
  verifyPayment,
  getPaymentDetails,
} from "../controllers/cashfreePaymentController.js";

const router = express.Router();

// All payment APIs require authentication.
router.use(protect);

// Create Cashfree payment order.
router.post(
  "/cashfree/create-order",
  createPaymentOrder,
);

// Verify Cashfree payment after checkout.
router.post(
  "/cashfree/verify",
  verifyPayment,
);

// Get payment details using registration slug.
router.get(
  "/slug/:slug",
  getPaymentDetails,
);

// Get payment details.
// Admin can access all registrations.
// Users can access only their own registration.
router.get(
  "/:registrationId",
  getPaymentDetails,
);

export default router;