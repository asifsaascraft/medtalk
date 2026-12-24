import express from "express";

import protect from "../middlewares/protect.js";
import authorize from "../middlewares/authorize.js";

import uploadCouponFile from "../middlewares/uploadCouponFile.js";

import {
  importCoupons,
  getCoupons,
  getCouponById,
  getCouponBySlug,
  updateCouponExpiryDate,
  deleteCoupon,
  deleteCouponBySlug,
  sendBulkCouponEmails,
  sendSingleCouponEmail,
} from "../controllers/couponController.js";

const router = express.Router({
  mergeParams: true,
});

// All Coupon APIs require Admin authentication.
router.use(
  protect,
  authorize("admin"),
);

//==================================================
// IMPORT COUPON FILE
// POST /api/conferences/:conferenceId/coupons/import
//==================================================

router.post(
  "/import",
  uploadCouponFile,
  importCoupons,
);

//==================================================
// GET ALL COUPONS
// GET /api/conferences/:conferenceId/coupons
//==================================================

router.get(
  "/",
  getCoupons,
);

//==================================================
// SEND BULK COUPON EMAILS
// POST /api/conferences/:conferenceId/coupons/send-emails
//==================================================

router.post(
  "/send-emails",
  sendBulkCouponEmails,
);

//==================================================
// SEND SINGLE COUPON EMAIL
// POST /api/conferences/:conferenceId/coupons/:couponId/send-email
//==================================================

router.post(
  "/:couponId/send-email",
  sendSingleCouponEmail,
);

//==================================================
// GET / DELETE COUPON BY SLUG
//==================================================

router
  .route("/slug/:slug")
  .get(getCouponBySlug)
  .delete(deleteCouponBySlug);

//==================================================
// UPDATE COUPON EXPIRY DATE
// PATCH /api/conferences/:conferenceId/coupons/:couponId/expiry-date
//==================================================

router.patch(
  "/:couponId/expiry-date",
  updateCouponExpiryDate,
);

//==================================================
// GET / DELETE COUPON BY ID
//==================================================

router
  .route("/:couponId")
  .get(getCouponById)
  .delete(deleteCoupon);

export default router;