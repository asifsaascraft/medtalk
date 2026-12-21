import crypto from "crypto";

import Conference from "../models/Conference.js";
import ConferenceRegistration from "../models/ConferenceRegistration.js";

import asyncHandler from "../utils/asyncHandler.js";

import { successResponse, errorResponse } from "../utils/response.js";

import {
  createCashfreeOrder,
  getCashfreeOrder,
  getCashfreePayments,
  verifyCashfreeWebhookSignature,
} from "../utils/cashfreePayment.js";

//==================================================
// Helpers
//==================================================

const populateRegistration = (query) => {
  return query
    .populate(
      "conferenceId",
      "conferenceName startDateTime endDateTime venue conferenceType amount",
    )
    .populate("userId", "fullName email mobile")
    .populate("couponId", "couponCode status");
};

const clearRegistrationCache = async () => {
  // No registration cache is currently used.
  // Keep this helper for future cache invalidation.
};

const createOrderId = () => {
  return `MT_${Date.now()}_${crypto.randomBytes(4).toString("hex")}`;
};

const isSuccessfulPayment = (payments) => {
  if (!Array.isArray(payments)) {
    return null;
  }

  return (
    payments.find((payment) => payment.payment_status === "SUCCESS") || null
  );
};

//==================================================
// Confirm Registration After Verified Payment
//==================================================

export const confirmPaidRegistration = async ({
  orderId,
  paymentId = null,
  paymentResponse = null,
}) => {
  const registration = await ConferenceRegistration.findOne({
    cashfreeOrderId: orderId,
  });

  if (!registration) {
    throw new Error(`Registration not found for Cashfree order ${orderId}.`);
  }

  if (
    registration.registrationStatus === "Confirmed" &&
    registration.paymentStatus === "Success"
  ) {
    return registration;
  }

  const order = await getCashfreeOrder(orderId);

  if (order.order_id !== registration.cashfreeOrderId) {
    throw new Error("Cashfree order ID mismatch.");
  }

  if (order.order_status !== "PAID") {
    return registration;
  }

  const expectedAmount = Number(registration.amount);
  const actualAmount = Number(order.order_amount);

  if (
    !Number.isFinite(actualAmount) ||
    Math.abs(actualAmount - expectedAmount) > 0.001
  ) {
    throw new Error("Cashfree order amount mismatch.");
  }

  if (String(order.order_currency).toUpperCase() !== registration.currency) {
    throw new Error("Cashfree order currency mismatch.");
  }

  const payments = await getCashfreePayments(orderId);

  const successfulPayment = isSuccessfulPayment(payments);

  if (!successfulPayment) {
    throw new Error(
      "Cashfree order is paid but no successful payment transaction was found.",
    );
  }

  if (
    Math.abs(Number(successfulPayment.payment_amount) - expectedAmount) > 0.001
  ) {
    throw new Error("Cashfree payment amount mismatch.");
  }

  if (
    String(successfulPayment.payment_currency || "INR").toUpperCase() !==
    registration.currency
  ) {
    throw new Error("Cashfree payment currency mismatch.");
  }

  const finalPaymentId = paymentId || successfulPayment.cf_payment_id;

  // Atomic update makes repeated webhook/verify calls safe.
  const updatedRegistration = await ConferenceRegistration.findOneAndUpdate(
    {
      _id: registration._id,
      cashfreeOrderId: orderId,
      registrationStatus: {
        $ne: "Cancelled",
      },
      paymentStatus: {
        $ne: "Success",
      },
    },
    {
      $set: {
        registrationStatus: "Confirmed",
        paymentStatus: "Success",
        cashfreePaymentId: String(finalPaymentId),
        paymentMethod: successfulPayment.payment_group || null,
        paymentResponse: paymentResponse || {
          order,
          payment: successfulPayment,
        },
        paidAt: new Date(),
        confirmedAt: new Date(),
      },
    },
    {
      new: true,
      runValidators: true,
    },
  );

  return updatedRegistration || registration;
};

//==================================================
// Create Cashfree Order
// POST /api/payments/cashfree/create-order
//==================================================

export const createPaymentOrder = asyncHandler(async (req, res) => {
  const { conferenceId } = req.body || {};

  if (!conferenceId) {
    return errorResponse(res, {
      statusCode: 400,
      message: "Conference ID is required.",
    });
  }

  if (!/^[a-f\d]{24}$/i.test(String(conferenceId))) {
    return errorResponse(res, {
      statusCode: 400,
      message: "Invalid conference ID.",
    });
  }

  const conference = await Conference.findOne({
    _id: conferenceId,
    status: "Active",
  });

  if (!conference) {
    return errorResponse(res, {
      statusCode: 404,
      message: "Active conference not found.",
    });
  }

  if (conference.conferenceType !== "Paid") {
    return errorResponse(res, {
      statusCode: 400,
      message: "Cashfree payment is only available for Paid conferences.",
    });
  }

  const amount = Number(conference.amount);

  if (!Number.isFinite(amount) || amount < 1) {
    return errorResponse(res, {
      statusCode: 400,
      message: "Conference amount must be at least INR 1.",
    });
  }

  if (!req.user.mobile) {
    return errorResponse(res, {
      statusCode: 400,
      message: "Please update your mobile number before making a payment.",
    });
  }

  let registration = await ConferenceRegistration.findOne({
    conferenceId,
    userId: req.user._id,
  }).select("+paymentSessionId");

  if (registration && registration.registrationStatus === "Confirmed") {
    return errorResponse(res, {
      statusCode: 409,
      message: "You are already registered for this conference.",
      data: registration,
    });
  }

  if (registration && registration.registrationStatus === "Cancelled") {
    return errorResponse(res, {
      statusCode: 400,
      message:
        "This registration has been cancelled. Please contact the administrator.",
    });
  }

  // Reuse an existing active checkout session.
  // If the old order has expired or is no longer active,
  // a new Cashfree order will be created below.
  if (
    registration &&
    registration.paymentStatus === "Pending" &&
    registration.cashfreeOrderId &&
    registration.paymentSessionId
  ) {
    const existingOrder = await getCashfreeOrder(registration.cashfreeOrderId);

    if (existingOrder.order_status === "PAID") {
      await confirmPaidRegistration({
        orderId: registration.cashfreeOrderId,
      });

      return errorResponse(res, {
        statusCode: 409,
        message:
          "Payment is already completed. Your registration is being confirmed.",
      });
    }

    if (existingOrder.order_status === "ACTIVE") {
      return successResponse(res, {
        message: "Payment order already exists.",
        data: {
          registrationId: registration._id,
          registrationNumber: registration.registrationNumber,
          orderId: registration.cashfreeOrderId,
          paymentSessionId: registration.paymentSessionId,
          amount: registration.amount,
          currency: registration.currency,
          paymentGateway: "Cashfree",
        },
      });
    }
  }

  // Create the registration record if this is the first attempt.
  if (!registration) {
    try {
      registration = await ConferenceRegistration.create({
        conferenceId,
        userId: req.user._id,
        registrationNumber: `MT-${Date.now()}-${crypto
          .randomBytes(3)
          .toString("hex")
          .toUpperCase()}`,
        conferenceType: "Paid",
        registrationStatus: "PendingPayment",
        paymentStatus: "Pending",
        amount,
        currency: "INR",
        paymentGateway: "Cashfree",
      });
    } catch (error) {
      if (error.code === 11000) {
        return errorResponse(res, {
          statusCode: 409,
          message: "A registration already exists for this conference.",
        });
      }

      throw error;
    }
  }

  // Use the latest conference price for a new payment attempt.
  registration.amount = amount;
  registration.paymentStatus = "Pending";
  registration.registrationStatus = "PendingPayment";
  registration.paymentGateway = "Cashfree";

  const orderId = createOrderId();

  try {
    const cashfreeOrder = await createCashfreeOrder({
      orderId,
      amount,
      user: req.user,
      registrationId: registration._id,
    });

    if (!cashfreeOrder.payment_session_id) {
      throw new Error("Cashfree did not return a payment session ID.");
    }

    registration.cashfreeOrderId = cashfreeOrder.order_id;

    registration.paymentSessionId = cashfreeOrder.payment_session_id;

    registration.paymentResponse = {
      orderId: cashfreeOrder.order_id,
      orderStatus: cashfreeOrder.order_status,
    };

    await registration.save();

    return successResponse(res, {
      statusCode: 201,
      message: "Cashfree payment order created successfully.",
      data: {
        registrationId: registration._id,
        registrationNumber: registration.registrationNumber,
        orderId: cashfreeOrder.order_id,
        paymentSessionId: cashfreeOrder.payment_session_id,
        orderStatus: cashfreeOrder.order_status,
        amount,
        currency: "INR",
        paymentGateway: "Cashfree",
      },
    });
  } catch (error) {
    // A network/API error does not prove that the payment failed.
    // Keep the registration pending so it can be reconciled.
    throw error;
  }
});

//==================================================
// Verify Payment
// POST /api/payments/cashfree/verify
//==================================================

export const verifyPayment = asyncHandler(async (req, res) => {
  const { orderId } = req.body || {};

  if (!orderId?.trim()) {
    return errorResponse(res, {
      statusCode: 400,
      message: "Cashfree order ID is required.",
    });
  }

  const registration = await ConferenceRegistration.findOne({
    cashfreeOrderId: orderId.trim(),
    userId: req.user._id,
  });

  if (!registration) {
    return errorResponse(res, {
      statusCode: 404,
      message: "Payment registration not found.",
    });
  }

  if (
    registration.registrationStatus === "Confirmed" &&
    registration.paymentStatus === "Success"
  ) {
    const populatedRegistration = await populateRegistration(
      ConferenceRegistration.findById(registration._id),
    );

    return successResponse(res, {
      message: "Payment already verified successfully.",
      data: populatedRegistration,
    });
  }

  const order = await getCashfreeOrder(orderId.trim());

  if (order.order_id !== registration.cashfreeOrderId) {
    return errorResponse(res, {
      statusCode: 400,
      message: "Cashfree order ID mismatch.",
    });
  }

  if (order.order_status !== "PAID") {
    return successResponse(res, {
      message: "Payment is not completed yet.",
      data: {
        orderId,
        orderStatus: order.order_status,
        registrationStatus: registration.registrationStatus,
        paymentStatus: registration.paymentStatus,
      },
    });
  }

  const updatedRegistration = await confirmPaidRegistration({
    orderId: orderId.trim(),
    paymentResponse: order,
  });

  const populatedRegistration = await populateRegistration(
    ConferenceRegistration.findById(updatedRegistration._id),
  );

  return successResponse(res, {
    message: "Payment verified successfully.",
    data: populatedRegistration,
  });
});

//==================================================
// Cashfree Webhook
// POST /api/payments/cashfree/webhook
//==================================================

export const cashfreeWebhook = asyncHandler(async (req, res) => {
  const signature = req.headers["x-webhook-signature"];

  const timestamp = req.headers["x-webhook-timestamp"];

  if (!Buffer.isBuffer(req.body)) {
    return res.status(400).json({
      success: false,
      message: "Invalid webhook request body.",
    });
  }

  const rawBody = req.body.toString("utf8");

  const isValid = verifyCashfreeWebhookSignature({
    signature,
    timestamp,
    rawBody,
  });

  if (!isValid) {
    return res.status(400).json({
      success: false,
      message: "Invalid Cashfree webhook signature.",
    });
  }

  let payload;

  try {
    payload = JSON.parse(rawBody);
  } catch {
    return res.status(400).json({
      success: false,
      message: "Invalid webhook JSON.",
    });
  }

  const orderId = payload?.data?.order?.order_id;

  const paymentStatus = payload?.data?.payment?.payment_status;

  const paymentId = payload?.data?.payment?.cf_payment_id;

  if (!orderId) {
    return res.status(200).json({
      success: true,
      message: "Webhook received. No order ID found.",
    });
  }

  // Successful payment event.
  if (paymentStatus === "SUCCESS") {
    await confirmPaidRegistration({
      orderId,
      paymentId,
      paymentResponse: payload,
    });
  }

  // Failed payment event.
  if (paymentStatus === "FAILED") {
    await ConferenceRegistration.findOneAndUpdate(
      {
        cashfreeOrderId: orderId,
        paymentStatus: {
          $ne: "Success",
        },
        registrationStatus: {
          $ne: "Cancelled",
        },
      },
      {
        $set: {
          paymentStatus: "Failed",
          registrationStatus: "PaymentFailed",
          paymentResponse: payload,
        },
      },
    );
  }

  return res.status(200).json({
    success: true,
    message: "Webhook processed successfully.",
  });
});

//==================================================
// Get Payment Details
// GET /api/payments/:registrationId
//==================================================

export const getPaymentDetails = asyncHandler(async (req, res) => {
  const { registrationId, slug } = req.params;

  const query = {};

  if (slug !== undefined) {
    const normalizedSlug = slug.trim().toLowerCase();

    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(normalizedSlug)) {
      return errorResponse(res, {
        statusCode: 400,
        message: "Invalid registration slug.",
      });
    }

    query.slug = normalizedSlug;
  } else {
    if (!/^[a-f\d]{24}$/i.test(String(registrationId))) {
      return errorResponse(res, {
        statusCode: 400,
        message: "Invalid registration ID.",
      });
    }

    query._id = registrationId;
  }

  // Users can only access their own registration.
  // Admins can access any registration.
  if (req.user.role !== "admin") {
    query.userId = req.user._id;
  }

  const registration = await ConferenceRegistration.findOne(query);

  if (!registration) {
    return errorResponse(res, {
      statusCode: 404,
      message: "Payment details not found.",
    });
  }

  return successResponse(res, {
    message: "Payment details fetched successfully.",
    data: {
      registrationId: registration._id,
      slug: registration.slug,
      registrationNumber: registration.registrationNumber,
      conferenceId: registration.conferenceId,
      conferenceType: registration.conferenceType,
      registrationStatus: registration.registrationStatus,
      paymentStatus: registration.paymentStatus,
      amount: registration.amount,
      currency: registration.currency,
      paymentGateway: registration.paymentGateway,
      cashfreeOrderId: registration.cashfreeOrderId,
      cashfreePaymentId: registration.cashfreePaymentId,
      paymentMethod: registration.paymentMethod,
      paidAt: registration.paidAt,
      confirmedAt: registration.confirmedAt,
    },
  });
});
