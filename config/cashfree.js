
const CASHFREE_ENV = (
  process.env.CASHFREE_ENV || "SANDBOX"
).toUpperCase();

if (!["SANDBOX", "PRODUCTION"].includes(CASHFREE_ENV)) {
  throw new Error(
    "Invalid CASHFREE_ENV. Use SANDBOX or PRODUCTION.",
  );
}

const CASHFREE_BASE_URL =
  CASHFREE_ENV === "PRODUCTION"
    ? "https://api.cashfree.com/pg"
    : "https://sandbox.cashfree.com/pg";

const CASHFREE_API_VERSION =
  process.env.CASHFREE_API_VERSION || "2025-01-01";

const getCashfreeConfig = () => {
  const appId = process.env.CASHFREE_APP_ID;
  const secretKey = process.env.CASHFREE_SECRET_KEY;

  if (!appId || !secretKey) {
    throw new Error(
      "Cashfree credentials are not configured.",
    );
  }

  return {
    baseURL: CASHFREE_BASE_URL,
    appId,
    secretKey,
    apiVersion: CASHFREE_API_VERSION,
  };
};

export {
  CASHFREE_ENV,
  CASHFREE_BASE_URL,
  CASHFREE_API_VERSION,
  getCashfreeConfig,
};
