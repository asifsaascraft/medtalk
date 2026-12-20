import axios from "axios";
import crypto from "crypto";

import { getCashfreeConfig } from "../config/cashfree.js";

//==================================================
// Cashfree API Client
//==================================================

const getCashfreeClient = () => {
  const config = getCashfreeConfig();

  return axios.create({
    baseURL: config.baseURL,
    timeout: 20000,
    headers: {
      "x-client-id": config.appId,
      "x-client-secret": config.secretKey,
      "x-api-version": config.apiVersion,
      Accept: "application/json",
      "Content-Type": "application/json",
    },
  });
};

//==================================================
// Create Cashfree Order
//==================================================


export const createCashfreeOrder = async ({
  orderId,
  amount,
  user,
  registrationId,
}) => {
  if (!user?.email) {
    throw new Error(
      "User email is required for Cashfree payment.",
    );
  }

  if (!user?.mobile) {
    throw new Error(
      "User mobile number is required for Cashfree payment.",
    );
  }

  const numericAmount = Number(amount);

  if (
    !Number.isFinite(numericAmount) ||
    numericAmount < 1 ||
    Math.round(numericAmount * 100) !==
      numericAmount * 100
  ) {
    throw new Error(
      "Payment amount must be at least INR 1 and have at most two decimal places.",
    );
  }

  const phoneDigits = String(user.mobile).replace(/\D/g, "");

  // Accept either 10-digit mobile or 91 + 10-digit mobile.
  const customerPhone =
    phoneDigits.length === 12 && phoneDigits.startsWith("91")
      ? phoneDigits.slice(2)
      : phoneDigits;

  if (!/^[6-9]\d{9}$/.test(customerPhone)) {
    throw new Error(
      "User must have a valid 10-digit Indian mobile number.",
    );
  }

  const returnUrl = process.env.CASHFREE_RETURN_URL;
  const notifyUrl = process.env.CASHFREE_NOTIFY_URL;

  if (!returnUrl) {
    throw new Error(
      "CASHFREE_RETURN_URL is not configured.",
    );
  }

  if (!notifyUrl) {
    throw new Error(
      "CASHFREE_NOTIFY_URL is not configured.",
    );
  }

  const payload = {
    order_id: orderId,
    order_amount: numericAmount,
    order_currency: "INR",

    customer_details: {
      customer_id: String(user._id),
      customer_name: user.fullName || "MedTalk User",
      customer_email: user.email,
      customer_phone: customerPhone,
    },

    order_meta: {
      return_url:
        `${returnUrl}?registrationId=${registrationId}&order_id={order_id}`,
      notify_url: notifyUrl,
    },

    order_note: `Conference registration ${registrationId}`,
  };

  const client = getCashfreeClient();

  const response = await client.post("/orders", payload);

  return response.data;
};


//==================================================
// Get Cashfree Order
//==================================================

export const getCashfreeOrder = async (orderId) => {
  const client = getCashfreeClient();

  const response = await client.get(
    `/orders/${encodeURIComponent(orderId)}`,
  );

  return response.data;
};

//==================================================
// Get Payments For Cashfree Order
//==================================================

export const getCashfreePayments = async (orderId) => {
  const client = getCashfreeClient();

  const response = await client.get(
    `/orders/${encodeURIComponent(orderId)}/payments`,
  );

  return response.data;
};

//==================================================
// Verify Cashfree Webhook Signature
//==================================================

export const verifyCashfreeWebhookSignature = ({
  signature,
  timestamp,
  rawBody,
}) => {
  if (!signature || !timestamp || !rawBody) {
    return false;
  }

  const { secretKey } = getCashfreeConfig();

  const signedPayload = `${timestamp}${rawBody}`;

  const expectedSignature = crypto
    .createHmac("sha256", secretKey)
    .update(signedPayload)
    .digest("base64");

  const receivedBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expectedSignature);

  if (receivedBuffer.length !== expectedBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(
    receivedBuffer,
    expectedBuffer,
  );
};