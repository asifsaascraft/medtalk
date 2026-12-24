import mongoose from "mongoose";
import XLSX from "xlsx";

import Coupon from "../models/Coupon.js";
import User from "../models/User.js";
import Conference from "../models/Conference.js";
import sendEmail from "../utils/sendEmail.js";
import asyncHandler from "../utils/asyncHandler.js";

import { successResponse, errorResponse } from "../utils/response.js";

import generateCouponCode from "../utils/generateCouponCode.js";

//==================================================
// SLUG HELPERS
//==================================================

const slugify = (value) => {
  return value
    .toString()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
};

const generateUniqueCouponSlug = async (couponCode) => {
  const baseSlug = slugify(couponCode) || "coupon";

  let slug = baseSlug;
  let counter = 2;

  while (await Coupon.exists({ slug })) {
    slug = `${baseSlug}-${counter}`;
    counter++;
  }

  return slug;
};

//==================================================
// USER SLUG HELPERS
//==================================================

const generateUniqueUserSlug = async (fullName) => {
  const baseSlug = slugify(fullName);

  if (!baseSlug) {
    throw new Error("Unable to generate user slug.");
  }

  let slug = baseSlug;
  let counter = 2;

  while (await User.exists({ slug })) {
    slug = `${baseSlug}-${counter}`;
    counter++;
  }

  return slug;
};

const isValidSlug = (slug) => {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);
};

//==================================================
// COUPON EXPIRY DATE HELPER
//==================================================

const parseCouponExpiryDate = (value) => {
  if (typeof value !== "string") {
    return null;
  }

  const dateString = value.trim();

  // Accept only YYYY-MM-DD format.
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateString)) {
    return null;
  }

  const date = new Date(`${dateString}T00:00:00.000Z`);

  // Validate the actual calendar date.
  if (
    Number.isNaN(date.getTime()) ||
    date.toISOString().slice(0, 10) !== dateString
  ) {
    return null;
  }

  return date;
};

//==================================================
// CHECK COUPON EXPIRY
//==================================================

const isCouponExpired = (expiryDate) => {
  // No expiry date means the coupon does not expire.
  if (!expiryDate) {
    return false;
  }

  const expiry = new Date(expiryDate);

  if (Number.isNaN(expiry.getTime())) {
    return true;
  }

  // Treat the expiry date as valid through the entire date.
  expiry.setUTCHours(23, 59, 59, 999);

  return Date.now() > expiry.getTime();
};

//==================================================
// AUTOMATICALLY UPDATE EXPIRED COUPONS
//==================================================

const expireUnusedCoupons = async (conferenceId) => {
  const today = new Date();

  // Expire coupons only after their expiry date has fully passed.
  today.setUTCHours(0, 0, 0, 0);

  return Coupon.updateMany(
    {
      conferenceId,
      status: "Unused",
      couponExpiryDate: {
        $lt: today,
      },
    },
    {
      $set: {
        status: "Expired",
      },
    },
  );
};


//==================================================
// SEND COUPON EMAIL HELPER
//==================================================

const sendCouponEmail = async (coupon, conference) => {
  const frontendUrl = process.env.USER_FRONTEND_URL?.replace(/\/+$/, "");

  if (!frontendUrl) {
    throw new Error("USER_FRONTEND_URL is not configured.");
  }

  if (!process.env.ZEPTO_COUPON_TEMPLATE_KEY) {
    throw new Error("ZEPTO_COUPON_TEMPLATE_KEY is not configured.");
  }

  const couponExpiryDate = coupon.couponExpiryDate
    ? new Date(coupon.couponExpiryDate).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "long",
        year: "numeric",
        timeZone: "Asia/Kolkata",
      })
    : "No expiry date";

  return sendEmail({
    to: coupon.email,
    name: coupon.fullName,

    subject: `Your Registration Coupon for ${conference.conferenceName}`,

    templateKey: process.env.ZEPTO_COUPON_TEMPLATE_KEY,

    mergeInfo: {
      fullName: coupon.fullName,
      email: coupon.email,
      conferenceName: conference.conferenceName,
      couponCode: coupon.couponCode,
      couponExpiryDate,
      loginUrl: `${frontendUrl}/login`,
    },
  });
};


//==================================================
// IMPORT COUPONS
// POST /api/conferences/:conferenceId/coupons/import
//==================================================

export const importCoupons = asyncHandler(async (req, res) => {
  const { conferenceId } = req.params;

  const couponExpiryDateValue = req.body?.couponExpiryDate;

  const couponExpiryDate = parseCouponExpiryDate(couponExpiryDateValue);

  if (!couponExpiryDate) {
    return errorResponse(res, {
      statusCode: 400,
      message: "Valid coupon expiry date is required. Use YYYY-MM-DD format.",
    });
  }

  if (!mongoose.Types.ObjectId.isValid(conferenceId)) {
    return errorResponse(res, {
      statusCode: 400,
      message: "Invalid conference ID.",
    });
  }

  const conference = await Conference.findById(conferenceId).select(
    "_id specialityId conferenceName",
  );

  if (!conference) {
    return errorResponse(res, {
      statusCode: 404,
      message: "Conference not found.",
    });
  }

  if (!req.file) {
    return errorResponse(res, {
      statusCode: 400,
      message: "CSV or Excel file is required.",
    });
  }

  const workbook = XLSX.read(req.file.buffer, {
    type: "buffer",
  });

  const sheet = workbook.Sheets[workbook.SheetNames[0]];

  const rows = XLSX.utils.sheet_to_json(sheet);

  //==================================================
  // Counters
  //==================================================

  const totalRows = rows.length;

  let importedCount = 0;
  let skippedCount = 0;
  let createdUserCount = 0;
  let existingUserCount = 0;

  const errors = [];

  //==================================================
  // Validators
  //==================================================

  const isValidEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  const isValidMobile = (mobile) => /^[6-9]\d{9}$/.test(mobile);

  //==================================================
  // Normalize And Validate Rows
  //==================================================

  const validRows = [];

  const uploadedEmails = new Set();

  for (let index = 0; index < rows.length; index++) {
    const row = rows[index];

    const fullName = (row.name || row.Name || row.NAME)?.toString()?.trim();

    const email = (row.email || row.Email || row.EMAIL)
      ?.toString()
      ?.trim()
      ?.toLowerCase();

    const mobileRaw = (row.mobile || row.Mobile || row.MOBILE)
      ?.toString()
      ?.trim();

    const mobile = mobileRaw && isValidMobile(mobileRaw) ? mobileRaw : null;

    if (!fullName) {
      skippedCount++;

      errors.push({
        row: index + 2,
        reason: "Name is required.",
      });

      continue;
    }

    if (!email) {
      skippedCount++;

      errors.push({
        row: index + 2,
        reason: "Email is required.",
      });

      continue;
    }

    if (!isValidEmail(email)) {
      skippedCount++;

      errors.push({
        row: index + 2,
        email,
        reason: "Invalid email format.",
      });

      continue;
    }

    if (uploadedEmails.has(email)) {
      skippedCount++;

      errors.push({
        row: index + 2,
        email,
        reason: "Duplicate email in uploaded file.",
      });

      continue;
    }

    uploadedEmails.add(email);

    validRows.push({
      rowNumber: index + 2,
      fullName,
      email,
      mobile,
    });
  }

  //==================================================
  // Existing Users
  //==================================================

  const emails = validRows.map((row) => row.email);

  const existingUsers = await User.find({
    email: {
      $in: emails,
    },
  }).select("_id email");

  const userMap = new Map();

  existingUsers.forEach((user) => {
    userMap.set(user.email, user);
  });

  existingUserCount = existingUsers.length;

  //==================================================
  // Create Missing Users
  //==================================================

  const userBulkOperations = [];

  for (const row of validRows) {
    if (!userMap.has(row.email)) {
      const slug = await generateUniqueUserSlug(row.fullName);

      userBulkOperations.push({
        insertOne: {
          document: {
            fullName: row.fullName,
            slug,
            email: row.email,
            mobile: row.mobile,
            affiliation: "Coupon Import",
            specialityId: conference.specialityId,
            role: "user",
            status: "active",
          },
        },
      });
    }
  }

  if (userBulkOperations.length) {
    createdUserCount = userBulkOperations.length;

    await User.bulkWrite(userBulkOperations, {
      ordered: false,
    });
  }

  //==================================================
  // Reload Users
  //==================================================

  const allUsers = await User.find({
    email: {
      $in: emails,
    },
  }).select("_id email");

  const finalUserMap = new Map();

  allUsers.forEach((user) => {
    finalUserMap.set(user.email, user);
  });

  //==================================================
  // Existing Coupons
  //==================================================

  const existingCoupons = await Coupon.find({
    conferenceId,
    email: {
      $in: emails,
    },
  }).select("email");

  const couponEmailSet = new Set(existingCoupons.map((coupon) => coupon.email));

  //==================================================
  // Prepare Coupon Insert Operations
  //==================================================

  const couponBulkOperations = [];

  for (const row of validRows) {
    if (couponEmailSet.has(row.email)) {
      skippedCount++;

      errors.push({
        row: row.rowNumber,
        email: row.email,
        reason: "Coupon already exists for this conference.",
      });

      continue;
    }

    const user = finalUserMap.get(row.email);

    if (!user) {
      skippedCount++;

      errors.push({
        row: row.rowNumber,
        email: row.email,
        reason: "User could not be found or created.",
      });

      continue;
    }

    const couponCode = generateCouponCode();

    const slug = await generateUniqueCouponSlug(couponCode);

    couponBulkOperations.push({
      insertOne: {
        document: {
          conferenceId,

          userId: user._id,

          fullName: row.fullName,

          email: row.email,

          mobile: row.mobile,

          couponCode,

          slug,

          couponExpiryDate,

          status: "Unused",
        },
      },
    });

    importedCount++;
  }

  //==================================================
  // Bulk Create Coupons
  //==================================================

  if (couponBulkOperations.length) {
    await Coupon.bulkWrite(couponBulkOperations, {
      ordered: false,
    });
  }

  //==================================================
  // Response
  //==================================================

  return successResponse(res, {
    message: "Coupon import completed successfully.",

    data: {
      conferenceId,

      conferenceName: conference.conferenceName,

      totalRows,

      importedCount,

      skippedCount,

      createdUserCount,

      existingUserCount,

      errorCount: errors.length,

      errors: errors.slice(0, 100),
    },
  });
});

//==================================================
// GET ALL COUPONS
// GET /api/conferences/:conferenceId/coupons
//==================================================

export const getCoupons = asyncHandler(async (req, res) => {
  const { conferenceId } = req.params;

  // Automatically update expired unused coupons.
  await expireUnusedCoupons(conferenceId);

  // Fetch all coupons after updating their statuses.
  const coupons = await Coupon.find({
    conferenceId,
  })
    .populate("userId", "fullName email mobile")
    .sort({
      createdAt: -1,
    });

  return successResponse(res, {
    message: "Coupons fetched successfully.",
    data: coupons,
  });
});

//==================================================
// INTERNAL COUPON LOOKUP
//==================================================

const getCouponByIdentifier = async (req, res, identifierType) => {
  const { conferenceId } = req.params;

  let query = {
    conferenceId,
  };

  if (identifierType === "id") {
    const { couponId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(couponId)) {
      return errorResponse(res, {
        statusCode: 400,
        message: "Invalid coupon ID.",
      });
    }

    query._id = couponId;
  }

  if (identifierType === "slug") {
    const slug = req.params.slug?.trim().toLowerCase();

    if (!slug || !isValidSlug(slug)) {
      return errorResponse(res, {
        statusCode: 400,
        message: "Invalid coupon slug.",
      });
    }

    query.slug = slug;
  }

  const coupon = await Coupon.findOne(query).populate(
    "userId",
    "fullName email mobile",
  );

  if (!coupon) {
    return errorResponse(res, {
      statusCode: 404,
      message: "Coupon not found.",
    });
  }

  return successResponse(res, {
    message: "Coupon fetched successfully.",

    data: coupon,
  });
};

//==================================================
// GET COUPON BY ID
// GET /api/conferences/:conferenceId/coupons/:couponId
//==================================================

export const getCouponById = asyncHandler(async (req, res) => {
  return getCouponByIdentifier(req, res, "id");
});

//==================================================
// GET COUPON BY SLUG
// GET /api/conferences/:conferenceId/coupons/slug/:slug
//==================================================

export const getCouponBySlug = asyncHandler(async (req, res) => {
  return getCouponByIdentifier(req, res, "slug");
});

//==================================================
// DELETE COUPON BY ID
// DELETE /api/conferences/:conferenceId/coupons/:couponId
//==================================================

export const deleteCoupon = asyncHandler(async (req, res) => {
  const { conferenceId, couponId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(couponId)) {
    return errorResponse(res, {
      statusCode: 400,
      message: "Invalid coupon ID.",
    });
  }

  const coupon = await Coupon.findOne({
    _id: couponId,
    conferenceId,
  });

  if (!coupon) {
    return errorResponse(res, {
      statusCode: 404,
      message: "Coupon not found.",
    });
  }

  await coupon.deleteOne();

  return successResponse(res, {
    message: "Coupon deleted successfully.",
  });
});

//==================================================
// UPDATE COUPON EXPIRY DATE
// PATCH /api/conferences/:conferenceId/coupons/:couponId/expiry-date
//==================================================

export const updateCouponExpiryDate = asyncHandler(async (req, res) => {
  const { conferenceId, couponId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(conferenceId)) {
    return errorResponse(res, {
      statusCode: 400,
      message: "Invalid conference ID.",
    });
  }

  // Validate Coupon ID.
  if (!mongoose.Types.ObjectId.isValid(couponId)) {
    return errorResponse(res, {
      statusCode: 400,
      message: "Invalid coupon ID.",
    });
  }

  // Ensure couponExpiryDate is provided.
  if (
    !Object.prototype.hasOwnProperty.call(req.body ?? {}, "couponExpiryDate")
  ) {
    return errorResponse(res, {
      statusCode: 400,
      message: "Coupon expiry date is required.",
    });
  }

  const expiryDateValue = req.body.couponExpiryDate;

  let couponExpiryDate = null;

  // Allow null to clear the existing expiry date.
  if (expiryDateValue !== null) {
    couponExpiryDate = parseCouponExpiryDate(expiryDateValue);

    if (!couponExpiryDate) {
      return errorResponse(res, {
        statusCode: 400,
        message: "Invalid coupon expiry date. Use YYYY-MM-DD format.",
      });
    }
  }

  // Find and update only the specified coupon
  // belonging to the specified conference.
  const coupon = await Coupon.findOneAndUpdate(
    {
      _id: couponId,
      conferenceId,
    },
    {
      $set: {
        couponExpiryDate,
      },
    },
    {
      new: true,
      runValidators: true,
    },
  ).populate("userId", "fullName email mobile");

  if (!coupon) {
    return errorResponse(res, {
      statusCode: 404,
      message: "Coupon not found.",
    });
  }

  return successResponse(res, {
    message: "Coupon expiry date updated successfully.",
    data: coupon,
  });
});

//==================================================
// DELETE COUPON BY SLUG
// DELETE /api/conferences/:conferenceId/coupons/slug/:slug
//==================================================

export const deleteCouponBySlug = asyncHandler(async (req, res) => {
  const { conferenceId } = req.params;

  const slug = req.params.slug?.trim().toLowerCase();

  if (!slug || !isValidSlug(slug)) {
    return errorResponse(res, {
      statusCode: 400,
      message: "Invalid coupon slug.",
    });
  }

  const coupon = await Coupon.findOne({
    conferenceId,
    slug,
  });

  if (!coupon) {
    return errorResponse(res, {
      statusCode: 404,
      message: "Coupon not found.",
    });
  }

  await coupon.deleteOne();

  return successResponse(res, {
    message: "Coupon deleted successfully.",
  });
});


//==================================================
// SEND BULK COUPON EMAILS
// POST /api/conferences/:conferenceId/coupons/send-emails
//==================================================

export const sendBulkCouponEmails = asyncHandler(async (req, res) => {
  const { conferenceId } = req.params;

  // Validate Conference ID.
  if (!mongoose.Types.ObjectId.isValid(conferenceId)) {
    return errorResponse(res, {
      statusCode: 400,
      message: "Invalid conference ID.",
    });
  }

  // Check Conference Exists.
  const conference = await Conference.findById(conferenceId).select(
    "_id conferenceName",
  );

  if (!conference) {
    return errorResponse(res, {
      statusCode: 404,
      message: "Conference not found.",
    });
  }

  // Validate Email Configuration.
  if (
    !process.env.ZEPTO_COUPON_TEMPLATE_KEY ||
    !process.env.USER_FRONTEND_URL
  ) {
    return errorResponse(res, {
      statusCode: 500,
      message: "Coupon email configuration is incomplete.",
    });
  }

  // Fetch Unused Coupons.
  const coupons = await Coupon.find({
    conferenceId,
    status: "Unused",
  }).sort({ createdAt: 1 });

  // Separate expired coupons.
  const eligibleCoupons = coupons.filter(
    (coupon) => !isCouponExpired(coupon.couponExpiryDate),
  );

  const skippedExpiredCount = coupons.length - eligibleCoupons.length;

  let sentCount = 0;

  const failedEmails = [];

  // Send emails in batches of 10.
  const BATCH_SIZE = 10;

  for (
    let index = 0;
    index < eligibleCoupons.length;
    index += BATCH_SIZE
  ) {
    const batch = eligibleCoupons.slice(index, index + BATCH_SIZE);

    const results = await Promise.allSettled(
      batch.map((coupon) => sendCouponEmail(coupon, conference)),
    );

    results.forEach((result, batchIndex) => {
      const coupon = batch[batchIndex];

      if (result.status === "fulfilled") {
        sentCount++;
      } else {
        console.error("Coupon email failed:", {
          couponId: coupon._id,
          message: result.reason?.message,
        });

        failedEmails.push({
          couponId: coupon._id,
          fullName: coupon.fullName,
          email: coupon.email,
          couponCode: coupon.couponCode,
          message: "Failed to send coupon email.",
        });
      }
    });
  }

  return successResponse(res, {
    message: "Bulk coupon email process completed successfully.",

    data: {
      conferenceId: conference._id,
      conferenceName: conference.conferenceName,

      totalCoupons: coupons.length,
      eligibleCoupons: eligibleCoupons.length,

      sentCount,
      failedCount: failedEmails.length,
      skippedExpiredCount,

      failedEmails,
    },
  });
});

//==================================================
// SEND SINGLE COUPON EMAIL
// POST /api/conferences/:conferenceId/coupons/:couponId/send-email
//==================================================

export const sendSingleCouponEmail = asyncHandler(async (req, res) => {
  const { conferenceId, couponId } = req.params;

  // Validate Conference ID.
  if (!mongoose.Types.ObjectId.isValid(conferenceId)) {
    return errorResponse(res, {
      statusCode: 400,
      message: "Invalid conference ID.",
    });
  }

  // Validate Coupon ID.
  if (!mongoose.Types.ObjectId.isValid(couponId)) {
    return errorResponse(res, {
      statusCode: 400,
      message: "Invalid coupon ID.",
    });
  }

  // Validate Email Configuration.
  if (
    !process.env.ZEPTO_COUPON_TEMPLATE_KEY ||
    !process.env.USER_FRONTEND_URL
  ) {
    return errorResponse(res, {
      statusCode: 500,
      message: "Coupon email configuration is incomplete.",
    });
  }

  // Check Conference Exists.
  const conference = await Conference.findById(conferenceId).select(
    "_id conferenceName",
  );

  if (!conference) {
    return errorResponse(res, {
      statusCode: 404,
      message: "Conference not found.",
    });
  }

  // Find Coupon Belonging To Conference.
  const coupon = await Coupon.findOne({
    _id: couponId,
    conferenceId,
  });

  if (!coupon) {
    return errorResponse(res, {
      statusCode: 404,
      message: "Coupon not found.",
    });
  }

  // Check Coupon Status.
  if (coupon.status !== "Unused") {
    return errorResponse(res, {
      statusCode: 409,
      message: "Only unused coupons can be emailed.",
    });
  }

  // Check Coupon Expiry.
  if (isCouponExpired(coupon.couponExpiryDate)) {
    return errorResponse(res, {
      statusCode: 400,
      message: "This coupon has expired.",
    });
  }

  // Send Email.
  await sendCouponEmail(coupon, conference);

  return successResponse(res, {
    message: "Coupon email sent successfully.",

    data: {
      conferenceName: conference.conferenceName,

      couponId: coupon._id,
      couponCode: coupon.couponCode,

      fullName: coupon.fullName,
      email: coupon.email,
    },
  });
});