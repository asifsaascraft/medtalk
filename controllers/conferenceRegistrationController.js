import mongoose from "mongoose";
import crypto from "crypto";
import User from "../models/User.js";
import Conference from "../models/Conference.js";
import ConferenceRegistration from "../models/ConferenceRegistration.js";
import Coupon from "../models/Coupon.js";

import asyncHandler from "../utils/asyncHandler.js";

import { successResponse, errorResponse } from "../utils/response.js";

import { getPagination, buildPaginationMeta } from "../utils/pagination.js";

import { deleteCacheByPattern } from "../utils/redisCache.js";

//==================================================
// Helpers
//==================================================

const clearRegistrationCache = async () => {
  await deleteCacheByPattern("registrations:*");
  await deleteCacheByPattern("registration:*");
};

const generateRegistrationNumber = () => {
  return `MT-${Date.now()}-${crypto
    .randomBytes(3)
    .toString("hex")
    .toUpperCase()}`;
};

const populateRegistration = (query) => {
  return query
    .populate(
      "conferenceId",
      "conferenceName startDateTime endDateTime venue conferenceType amount image banner",
    )
    .populate(
      "userId",
      "fullName email mobile affiliation specialityId profileImage",
    )
    .populate("couponId", "couponCode status couponExpiryDate");
};

const validateObjectId = (id) => {
  return mongoose.Types.ObjectId.isValid(id);
};

//==================================================
// Check Coupon Expiry
//==================================================

const isCouponExpired = (couponExpiryDate) => {
  if (!couponExpiryDate) {
    return false;
  }

  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  const expiryDate = new Date(couponExpiryDate);
  expiryDate.setUTCHours(0, 0, 0, 0);

  return expiryDate < today;
};

const isValidSlug = (slug) => {
  return (
    typeof slug === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(slug.trim())
  );
};

const getRegistrationLookup = ({ registrationId, slug }) => {
  if (slug !== undefined) {
    const normalizedSlug = slug.trim().toLowerCase();

    if (!isValidSlug(normalizedSlug)) {
      return {
        error: "Invalid registration slug.",
      };
    }

    return {
      query: { slug: normalizedSlug },
    };
  }

  if (!registrationId || !validateObjectId(registrationId)) {
    return {
      error: "Invalid registration ID.",
    };
  }

  return {
    query: { _id: registrationId },
  };
};

const findActiveConference = async (conferenceId) => {
  return Conference.findOne({
    _id: conferenceId,
    status: "Active",
  });
};

const findUserRegistration = async (conferenceId, userId) => {
  return ConferenceRegistration.findOne({
    conferenceId,
    userId,
  });
};

//==================================================
// Validate Restricted Conference Coupon
// POST /api/conference-registrations/:conferenceId/validate-coupon
//==================================================

export const validateConferenceCoupon = asyncHandler(async (req, res) => {
  const { conferenceId } = req.params;
  const { couponCode } = req.body || {};

  if (!validateObjectId(conferenceId)) {
    return errorResponse(res, {
      statusCode: 400,
      message: "Invalid conference ID.",
    });
  }

  if (!couponCode?.trim()) {
    return errorResponse(res, {
      statusCode: 400,
      message: "Coupon code is required.",
    });
  }

  const conference = await findActiveConference(conferenceId);

  if (!conference) {
    return errorResponse(res, {
      statusCode: 404,
      message: "Active conference not found.",
    });
  }

  if (!["Restricted", "Paid"].includes(conference.conferenceType)) {
    return errorResponse(res, {
      statusCode: 400,
      message:
        "Coupon registration is only available for Paid or Restricted conferences.",
    });
  }

  const existingRegistration = await findUserRegistration(
    conferenceId,
    req.user._id,
  );

  if (existingRegistration) {
    return errorResponse(res, {
      statusCode: 409,
      message: "You have already registered for this conference.",
    });
  }

  const coupon = await Coupon.findOne({
    conferenceId,
    userId: req.user._id,
    couponCode: couponCode.trim().toUpperCase(),
    status: "Unused",
  });

  if (!coupon) {
    return errorResponse(res, {
      statusCode: 400,
      message: "Invalid, expired, already used, or unassigned coupon.",
    });
  }

  if (coupon && isCouponExpired(coupon.couponExpiryDate)) {
    return errorResponse(res, {
      statusCode: 400,
      message: "This coupon has expired.",
    });
  }

  return successResponse(res, {
    message: "Coupon is valid.",
    data: {
      valid: true,
      couponCode: coupon.couponCode,
      couponExpiryDate: coupon.couponExpiryDate,
      conferenceId,
      conferenceName: conference.conferenceName,
      userId: req.user._id,
    },
  });
});

//==================================================
// Register For Conference
// POST /api/conference-registrations/:conferenceId/register
//==================================================

export const registerForConference = asyncHandler(async (req, res) => {
  const { conferenceId } = req.params;
  const { couponCode } = req.body || {};

  if (!validateObjectId(conferenceId)) {
    return errorResponse(res, {
      statusCode: 400,
      message: "Invalid conference ID.",
    });
  }

  const conference = await findActiveConference(conferenceId);

  if (!conference) {
    return errorResponse(res, {
      statusCode: 404,
      message: "Active conference not found.",
    });
  }

  const existingRegistration = await findUserRegistration(
    conferenceId,
    req.user._id,
  );

  if (existingRegistration) {
    return errorResponse(res, {
      statusCode: 409,
      message: "You have already registered for this conference.",
      data: existingRegistration,
    });
  }

  //==================================================
  // Paid Conference
  //==================================================

  if (conference.conferenceType === "Paid") {
    // If coupon code is not provided, continue with Cashfree payment.
    if (!couponCode?.trim()) {
      return errorResponse(res, {
        statusCode: 400,
        message:
          "This is a Paid conference. Please provide a coupon code or create a Cashfree payment order.",
        data: {
          paymentRequired: true,
          conferenceId,
          amount: conference.amount,
          currency: "INR",
          paymentEndpoint: "/api/payments/cashfree/create-order",
        },
      });
    }

    // Find valid assigned coupon.
    const coupon = await Coupon.findOne({
      conferenceId,
      userId: req.user._id,
      couponCode: couponCode.trim().toUpperCase(),
      status: "Unused",
    });

    if (coupon && isCouponExpired(coupon.couponExpiryDate)) {
      return errorResponse(res, {
        statusCode: 400,
        message: "This coupon has expired.",
      });
    }

    if (!coupon) {
      return errorResponse(res, {
        statusCode: 400,
        message: "Invalid, expired, already used, or unassigned coupon.",
      });
    }

    let registration;

    try {
      registration = await ConferenceRegistration.create({
        conferenceId,
        userId: req.user._id,
        registrationNumber: generateRegistrationNumber(),

        conferenceType: "Paid",

        registrationStatus: "Confirmed",
        paymentStatus: "NotRequired",

        couponId: coupon._id,
        couponCode: coupon.couponCode,

        amount: 0,
        currency: "INR",

        confirmedAt: new Date(),
      });
    } catch (error) {
      if (error.code === 11000) {
        return errorResponse(res, {
          statusCode: 409,
          message: "You have already registered for this conference.",
        });
      }

      throw error;
    }

    // Atomically mark the coupon as used.
    const claimedCoupon = await Coupon.findOneAndUpdate(
      {
        _id: coupon._id,
        conferenceId,
        userId: req.user._id,
        status: "Unused",
      },
      {
        $set: {
          status: "Used",
        },
      },
      {
        new: true,
        runValidators: true,
      },
    );

    // If coupon was already claimed, remove the registration.
    if (!claimedCoupon) {
      await ConferenceRegistration.deleteOne({
        _id: registration._id,
      });

      return errorResponse(res, {
        statusCode: 409,
        message:
          "This coupon has already been used. Please use another coupon.",
      });
    }

    const populatedRegistration = await populateRegistration(
      ConferenceRegistration.findById(registration._id),
    );

    await clearRegistrationCache();

    return successResponse(res, {
      statusCode: 201,
      message:
        "Paid conference registration completed successfully using coupon.",
      data: populatedRegistration,
    });
  }

  //==================================================
  // Free Conference
  //==================================================

  if (conference.conferenceType === "Free") {
    try {
      const registration = await ConferenceRegistration.create({
        conferenceId,
        userId: req.user._id,
        registrationNumber: generateRegistrationNumber(),
        conferenceType: "Free",
        registrationStatus: "Confirmed",
        paymentStatus: "NotRequired",
        amount: 0,
        currency: "INR",
        confirmedAt: new Date(),
      });

      const populatedRegistration = await populateRegistration(
        ConferenceRegistration.findById(registration._id),
      );

      await clearRegistrationCache();

      return successResponse(res, {
        statusCode: 201,
        message: "Free conference registration completed successfully.",
        data: populatedRegistration,
      });
    } catch (error) {
      if (error.code === 11000) {
        return errorResponse(res, {
          statusCode: 409,
          message: "You have already registered for this conference.",
        });
      }

      throw error;
    }
  }

  //==================================================
  // Restricted Conference
  //==================================================

  if (conference.conferenceType === "Restricted") {
    if (!couponCode?.trim()) {
      return errorResponse(res, {
        statusCode: 400,
        message:
          "Coupon code is required for Restricted conference registration.",
      });
    }

    const coupon = await Coupon.findOne({
      conferenceId,
      userId: req.user._id,
      couponCode: couponCode.trim().toUpperCase(),
      status: "Unused",
    });

    if (coupon && isCouponExpired(coupon.couponExpiryDate)) {
      return errorResponse(res, {
        statusCode: 400,
        message: "This coupon has expired.",
      });
    }

    if (!coupon) {
      return errorResponse(res, {
        statusCode: 400,
        message: "Invalid, expired, already used, or unassigned coupon.",
      });
    }

    let registration;

    try {
      registration = await ConferenceRegistration.create({
        conferenceId,
        userId: req.user._id,
        registrationNumber: generateRegistrationNumber(),
        conferenceType: "Restricted",
        registrationStatus: "Confirmed",
        paymentStatus: "NotRequired",
        couponId: coupon._id,
        couponCode: coupon.couponCode,
        amount: 0,
        currency: "INR",
        confirmedAt: new Date(),
      });
    } catch (error) {
      if (error.code === 11000) {
        return errorResponse(res, {
          statusCode: 409,
          message: "You have already registered for this conference.",
        });
      }

      throw error;
    }

    // Atomically mark the coupon as used.
    const claimedCoupon = await Coupon.findOneAndUpdate(
      {
        _id: coupon._id,
        conferenceId,
        userId: req.user._id,
        status: "Unused",
      },
      {
        $set: {
          status: "Used",
        },
      },
      {
        new: true,
        runValidators: true,
      },
    );

    if (!claimedCoupon) {
      await ConferenceRegistration.deleteOne({
        _id: registration._id,
      });

      return errorResponse(res, {
        statusCode: 409,
        message: "This coupon has already been used.",
      });
    }

    const populatedRegistration = await populateRegistration(
      ConferenceRegistration.findById(registration._id),
    );

    await clearRegistrationCache();

    return successResponse(res, {
      statusCode: 201,
      message: "Restricted conference registration completed successfully.",
      data: populatedRegistration,
    });
  }

  return errorResponse(res, {
    statusCode: 400,
    message: "Unsupported conference type.",
  });
});

//==================================================
// Get My Registrations
// GET /api/conference-registrations/my
//==================================================

export const getMyRegistrations = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req);

  const query = {
    userId: req.user._id,
  };

  const [registrations, total] = await Promise.all([
    populateRegistration(
      ConferenceRegistration.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
    ),

    ConferenceRegistration.countDocuments(query),
  ]);

  return successResponse(res, {
    message: "Your conference registrations fetched successfully.",
    data: registrations,
    pagination: buildPaginationMeta(total, page, limit),
  });
});

//==================================================
// Get My Registration By ID
// GET /api/conference-registrations/my/:registrationId
//==================================================

export const getMyRegistrationById = asyncHandler(async (req, res) => {
  const lookup = getRegistrationLookup(req.params);

  if (lookup.error) {
    return errorResponse(res, {
      statusCode: 400,
      message: lookup.error,
    });
  }

  const registration = await populateRegistration(
    ConferenceRegistration.findOne({
      ...lookup.query,
      userId: req.user._id,
    }),
  );

  if (!registration) {
    return errorResponse(res, {
      statusCode: 404,
      message: "Registration not found.",
    });
  }

  return successResponse(res, {
    message: "Registration fetched successfully.",
    data: registration,
  });
});

//==================================================
// Admin: Get Registrations
// GET /api/conference-registrations
//==================================================

export const getRegistrations = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req);

  const query = {};

  const {
    conferenceId,
    userId,
    conferenceType,
    registrationStatus,
    paymentStatus,
    search,
  } = req.query;

  if (conferenceId) {
    if (!validateObjectId(conferenceId)) {
      return errorResponse(res, {
        statusCode: 400,
        message: "Invalid conference ID.",
      });
    }

    query.conferenceId = conferenceId;
  }

  if (userId) {
    if (!validateObjectId(userId)) {
      return errorResponse(res, {
        statusCode: 400,
        message: "Invalid user ID.",
      });
    }

    query.userId = userId;
  }

  if (
    conferenceType &&
    ["Paid", "Free", "Restricted"].includes(conferenceType)
  ) {
    query.conferenceType = conferenceType;
  }

  if (
    registrationStatus &&
    ["PendingPayment", "Confirmed", "PaymentFailed", "Cancelled"].includes(
      registrationStatus,
    )
  ) {
    query.registrationStatus = registrationStatus;
  }

  if (
    paymentStatus &&
    ["NotRequired", "Pending", "Success", "Failed"].includes(paymentStatus)
  ) {
    query.paymentStatus = paymentStatus;
  }

  if (search?.trim()) {
    const regex = new RegExp(
      search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      "i",
    );

    const users = await User.find({
      $or: [{ fullName: regex }, { email: regex }, { mobile: regex }],
    }).select("_id");

    const userIds = users.map((user) => user._id);

    query.$or = [
      { registrationNumber: regex },
      { couponCode: regex },
      { cashfreeOrderId: regex },
      { userId: { $in: userIds } },
    ];
  }

  const [registrations, total] = await Promise.all([
    populateRegistration(
      ConferenceRegistration.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
    ),

    ConferenceRegistration.countDocuments(query),
  ]);

  return successResponse(res, {
    message: "Conference registrations fetched successfully.",
    data: registrations,
    pagination: buildPaginationMeta(total, page, limit),
  });
});

//==================================================
// Admin: Get All Registrations Without Pagination
// GET /api/conference-registrations/all
//==================================================

export const getAllRegistrations = asyncHandler(async (req, res) => {
  const registrations = await populateRegistration(
    ConferenceRegistration.find({}).sort({ createdAt: -1 }).limit(5000),
  );

  return successResponse(res, {
    message: "Conference registrations fetched successfully.",
    data: registrations,
  });
});

//==================================================
// Admin: Get All Users Registered For Conference
// GET /api/conference-registrations/conference/:conferenceId/users
//==================================================

export const getConferenceRegisteredUsers = asyncHandler(async (req, res) => {
  const { conferenceSlug } = req.params;

  const { registrationStatus, search } = req.query;

  // Validate Conference Slug
  const normalizedSlug =
    typeof conferenceSlug === "string"
      ? conferenceSlug.trim().toLowerCase()
      : "";

  if (!isValidSlug(normalizedSlug)) {
    return errorResponse(res, {
      statusCode: 400,
      message: "Invalid conference slug.",
    });
  }

  // Check Conference Exists
  const conference = await Conference.findOne({
    slug: normalizedSlug,
  }).select("_id conferenceName slug");

  if (!conference) {
    return errorResponse(res, {
      statusCode: 404,
      message: "Conference not found.",
    });
  }

  // Validate Registration Status
  const validStatuses = [
    "PendingPayment",
    "Confirmed",
    "PaymentFailed",
    "Cancelled",
  ];

  if (registrationStatus && !validStatuses.includes(registrationStatus)) {
    return errorResponse(res, {
      statusCode: 400,
      message: "Invalid registration status.",
    });
  }

  // Build Registration Query
  const query = {
    conferenceId: conference._id,
  };

  if (registrationStatus) {
    query.registrationStatus = registrationStatus;
  }

  // Search User By Name, Email or Mobile
  if (search?.trim()) {
    const regex = new RegExp(
      search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      "i",
    );

    const users = await User.find({
      $or: [{ fullName: regex }, { email: regex }, { mobile: regex }],
    }).select("_id");

    query.userId = {
      $in: users.map((user) => user._id),
    };
  }

  // Pagination
  const { page, limit, skip } = getPagination(req);

  // Fetch Registrations
  const [registrations, total] = await Promise.all([
    ConferenceRegistration.find(query)
      .select(
        "userId registrationNumber conferenceType registrationStatus paymentStatus paymentGateway paymentMethod cashfreeOrderId cashfreePaymentId amount currency paidAt createdAt",
      )
      .populate("userId", "fullName email mobile")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),

    ConferenceRegistration.countDocuments(query),
  ]);

  // Format Response
  const registeredUsers = registrations
    .filter((registration) => registration.userId)
    .map((registration) => ({
      userId: registration.userId._id,
      fullName: registration.userId.fullName,
      email: registration.userId.email,
      mobile: registration.userId.mobile,

      registrationNumber: registration.registrationNumber,
      conferenceType: registration.conferenceType,

      registrationStatus: registration.registrationStatus,
      paymentStatus: registration.paymentStatus,

      paymentGateway: registration.paymentGateway,
      paymentMethod: registration.paymentMethod,

      cashfreeOrderId: registration.cashfreeOrderId ?? null,
      cashfreePaymentId: registration.cashfreePaymentId ?? null,

      amount: registration.amount,
      currency: registration.currency,
      paidAt: registration.paidAt,

      registeredAt: registration.createdAt,
    }));

  return successResponse(res, {
    message: "Conference registered users fetched successfully.",
    data: registeredUsers,
    pagination: buildPaginationMeta(total, page, limit),
  });
});

//==================================================
// Admin: Get All Users Registered For Conference
// Without Pagination
// GET /api/conference-registrations/conference/:conferenceId/users/all
//==================================================

export const getAllConferenceRegisteredUsers = asyncHandler(
  async (req, res) => {
    const { conferenceSlug } = req.params;
    const { registrationStatus, search } = req.query;

    // Validate Conference Slug
    const normalizedSlug =
      typeof conferenceSlug === "string"
        ? conferenceSlug.trim().toLowerCase()
        : "";

    if (!isValidSlug(normalizedSlug)) {
      return errorResponse(res, {
        statusCode: 400,
        message: "Invalid conference slug.",
      });
    }

    // Check Conference Exists
    const conference = await Conference.findOne({
      slug: normalizedSlug,
    }).select("_id conferenceName slug");

    if (!conference) {
      return errorResponse(res, {
        statusCode: 404,
        message: "Conference not found.",
      });
    }

    // Validate Registration Status
    const validStatuses = [
      "PendingPayment",
      "Confirmed",
      "PaymentFailed",
      "Cancelled",
    ];

    if (registrationStatus && !validStatuses.includes(registrationStatus)) {
      return errorResponse(res, {
        statusCode: 400,
        message: "Invalid registration status.",
      });
    }

    // Build Registration Query
    const query = {
      conferenceId: conference._id,
    };

    if (registrationStatus) {
      query.registrationStatus = registrationStatus;
    }

    // Search User By Name, Email or Mobile
    const searchText = typeof search === "string" ? search.trim() : "";

    if (searchText) {
      const regex = new RegExp(
        searchText.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        "i",
      );

      const users = await User.find({
        $or: [{ fullName: regex }, { email: regex }, { mobile: regex }],
      }).select("_id");

      query.userId = {
        $in: users.map((user) => user._id),
      };
    }

    // Fetch All Registered Users Without Pagination
    const registrations = await ConferenceRegistration.find(query)
      .select(
        "userId registrationNumber conferenceType registrationStatus paymentStatus paymentGateway paymentMethod cashfreeOrderId cashfreePaymentId amount currency paidAt createdAt",
      )
      .populate("userId", "fullName email mobile")
      .sort({ createdAt: -1 });

    // Format Response
    const registeredUsers = registrations
      .filter((registration) => registration.userId)
      .map((registration) => ({
        userId: registration.userId._id,
        fullName: registration.userId.fullName,
        email: registration.userId.email,
        mobile: registration.userId.mobile,

        registrationNumber: registration.registrationNumber,
        conferenceType: registration.conferenceType,

        registrationStatus: registration.registrationStatus,
        paymentStatus: registration.paymentStatus,

        paymentGateway: registration.paymentGateway,
        paymentMethod: registration.paymentMethod,

        cashfreeOrderId: registration.cashfreeOrderId ?? null,
        cashfreePaymentId: registration.cashfreePaymentId ?? null,

        amount: registration.amount,
        currency: registration.currency,
        paidAt: registration.paidAt,

        registeredAt: registration.createdAt,
      }));

    return successResponse(res, {
      message: "Conference registered users fetched successfully.",
      data: registeredUsers,
    });
  },
);

//==================================================
// Admin: Get Registration By ID
// GET /api/conference-registrations/:registrationId
//==================================================

export const getRegistrationById = asyncHandler(async (req, res) => {
  const lookup = getRegistrationLookup(req.params);

  if (lookup.error) {
    return errorResponse(res, {
      statusCode: 400,
      message: lookup.error,
    });
  }

  const registration = await populateRegistration(
    ConferenceRegistration.findOne(lookup.query),
  );

  if (!registration) {
    return errorResponse(res, {
      statusCode: 404,
      message: "Registration not found.",
    });
  }

  return successResponse(res, {
    message: "Registration fetched successfully.",
    data: registration,
  });
});

//==================================================
// Admin: Update Registration Status
// PATCH /api/conference-registrations/:registrationId/status
//==================================================

export const updateRegistrationStatus = asyncHandler(async (req, res) => {
  const { registrationStatus, adminRemarks } = req.body || {};

  const lookup = getRegistrationLookup(req.params);

  if (lookup.error) {
    return errorResponse(res, {
      statusCode: 400,
      message: lookup.error,
    });
  }

  if (!["Confirmed", "Cancelled"].includes(registrationStatus)) {
    return errorResponse(res, {
      statusCode: 400,
      message: "Registration status must be Confirmed or Cancelled.",
    });
  }

  const registration = await ConferenceRegistration.findOne(lookup.query);

  if (!registration) {
    return errorResponse(res, {
      statusCode: 404,
      message: "Registration not found.",
    });
  }

  if (registration.registrationStatus === "Cancelled") {
    return errorResponse(res, {
      statusCode: 400,
      message: "Cancelled registration cannot be modified.",
    });
  }

  // A paid registration cannot be cancelled until a refund
  // has been processed. Refund functionality is not implemented yet.
  if (
    registrationStatus === "Cancelled" &&
    registration.conferenceType === "Paid" &&
    registration.paymentStatus === "Success"
  ) {
    return errorResponse(res, {
      statusCode: 400,
      message:
        "This paid registration cannot be cancelled until its refund has been processed.",
    });
  }

  // Paid registrations can only be confirmed after payment verification.
  if (
    registrationStatus === "Confirmed" &&
    registration.conferenceType === "Paid" &&
    registration.paymentStatus !== "Success"
  ) {
    return errorResponse(res, {
      statusCode: 400,
      message:
        "Paid registration cannot be confirmed before successful payment verification.",
    });
  }

  registration.registrationStatus = registrationStatus;

  if (registrationStatus === "Confirmed") {
    registration.confirmedAt = registration.confirmedAt || new Date();
  }

  if (registrationStatus === "Cancelled") {
    registration.cancelledAt = new Date();
  }

  if (adminRemarks !== undefined) {
    registration.adminRemarks = adminRemarks;
  }

  await registration.save();

  const populatedRegistration = await populateRegistration(
    ConferenceRegistration.findById(registration._id),
  );

  await clearRegistrationCache();

  return successResponse(res, {
    message: "Registration status updated successfully.",
    data: populatedRegistration,
  });
});
