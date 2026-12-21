
const paymentPaths = {
  "/payments/cashfree/create-order": {
    post: {
      tags: ["Payments - Cashfree"],
      summary: "Create Cashfree Payment Order",
      description:
        "Creates a Cashfree payment order for an active Paid conference. The backend calculates the amount from the conference record. The frontend must use the returned paymentSessionId to launch Cashfree Checkout. The user must be authenticated.",
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              $ref: "#/components/schemas/CashfreeCreateOrderRequest",
            },
          },
        },
      },
      responses: {
        201: {
          description: "Cashfree order created successfully.",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/CashfreeOrderResponse",
              },
            },
          },
        },
        200: {
          description: "An existing active Cashfree order was reused.",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/CashfreeOrderResponse",
              },
            },
          },
        },
        400: {
          description: "Invalid conference or payment details.",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ErrorResponse",
              },
            },
          },
        },
        401: {
          description: "Authentication required.",
        },
        404: {
          description: "Active conference not found.",
        },
        409: {
          description: "Registration already exists or payment is completed.",
        },
      },
    },
  },

  "/payments/cashfree/verify": {
    post: {
      tags: ["Payments - Cashfree"],
      summary: "Verify Cashfree Payment",
      description:
        "Verifies the Cashfree order directly from the backend. The frontend should call this API after the Cashfree Checkout flow returns. The backend confirms registration only after independently verifying successful payment with Cashfree.",
      security: [{ bearerAuth: [] }],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["orderId"],
              properties: {
                orderId: {
                  type: "string",
                  example: "MT_1765000000000_a1b2c3d4",
                  description:
                    "Cashfree order ID returned by the create-order API.",
                },
              },
            },
          },
        },
      },
      responses: {
        200: {
          description:
            "Payment verified successfully, already verified, or still pending.",
          content: {
            "application/json": {
              schema: {
                oneOf: [
                  {
                    $ref: "#/components/schemas/RegistrationSuccessResponse",
                  },
                  {
                    $ref: "#/components/schemas/CashfreeVerifyPendingResponse",
                  },
                ],
              },
              examples: {
                paymentSuccess: {
                  summary: "Payment successful",
                  value: {
                    success: true,
                    message: "Payment verified successfully.",
                    data: {
                      _id: "672d12345678901234567890",
                      registrationNumber: "MT-1765000000000-A1B2C3",
                      conferenceType: "Paid",
                      registrationStatus: "Confirmed",
                      paymentStatus: "Success",
                      amount: 1500,
                      currency: "INR",
                      paymentGateway: "Cashfree",
                    },
                  },
                },
                paymentPending: {
                  summary: "Payment pending",
                  value: {
                    success: true,
                    message: "Payment is not completed yet.",
                    data: {
                      orderId: "MT_1765000000000_a1b2c3d4",
                      orderStatus: "ACTIVE",
                      registrationStatus: "PendingPayment",
                      paymentStatus: "Pending",
                    },
                  },
                },
              },
            },
          },
        },
        400: {
          description: "Invalid Cashfree order ID or order mismatch.",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ErrorResponse",
              },
            },
          },
        },
        401: {
          description: "Authentication required.",
        },
        404: {
          description: "Payment registration not found.",
        },
      },
    },
  },

  "/payments/cashfree/webhook": {
    post: {
      tags: ["Payments - Cashfree"],
      summary: "Cashfree Payment Webhook",
      description:
        "Public server-to-server webhook endpoint called by Cashfree. The backend verifies the webhook signature using the original raw request body. Configure the webhook URL in Cashfree. The frontend must not call this endpoint.",
      security: [],
      parameters: [
        {
          name: "x-webhook-signature",
          in: "header",
          required: true,
          schema: {
            type: "string",
          },
          description: "Cashfree webhook signature.",
        },
        {
          name: "x-webhook-timestamp",
          in: "header",
          required: true,
          schema: {
            type: "string",
          },
          description: "Timestamp provided by Cashfree.",
        },
      ],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              description: "Cashfree webhook event payload.",
            },
          },
        },
      },
      responses: {
        200: {
          description: "Webhook received and processed.",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  success: {
                    type: "boolean",
                    example: true,
                  },
                  message: {
                    type: "string",
                    example: "Webhook processed successfully.",
                  },
                },
              },
            },
          },
        },
        400: {
          description: "Invalid signature, body or webhook JSON.",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ErrorResponse",
              },
            },
          },
        },
      },
    },
  },

  "/payments/{registrationId}": {
    get: {
      tags: ["Payments - Cashfree"],
      summary: "Get Payment Details",
      description:
        "Returns payment details for a conference registration. An authenticated user can view only their own registration. An authenticated admin can view any registration.",
      security: [{ bearerAuth: [] }],
      parameters: [
        {
          name: "registrationId",
          in: "path",
          required: true,
          description: "MongoDB ID of the conference registration.",
          schema: {
            type: "string",
            example: "672d12345678901234567890",
          },
        },
      ],
      responses: {
        200: {
          description: "Payment details fetched successfully.",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/PaymentDetailsResponse",
              },
              example: {
                success: true,
                message: "Payment details fetched successfully.",
                data: {
                  registrationId: "672d12345678901234567890",
                  registrationNumber: "MT-1765000000000-A1B2C3",
                  conferenceId: "672a12345678901234567890",
                  conferenceType: "Paid",
                  registrationStatus: "Confirmed",
                  paymentStatus: "Success",
                  amount: 1500,
                  currency: "INR",
                  paymentGateway: "Cashfree",
                  cashfreeOrderId: "MT_1765000000000_a1b2c3d4",
                  cashfreePaymentId: "123456789012",
                  paymentMethod: "upi",
                  paidAt: "2026-12-20T09:30:00.000Z",
                  confirmedAt: "2026-12-20T09:30:00.000Z",
                },
              },
            },
          },
        },
        400: {
          description: "Invalid registration ID.",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ErrorResponse",
              },
            },
          },
        },
        401: {
          description: "Authentication required.",
        },
        404: {
          description:
            "Payment details not found or registration does not belong to the authenticated user.",
        },
      },
    },
  },
  "/payments/slug/{slug}": {
  get: {
    tags: ["Payments - Cashfree"],
    summary: "Get Payment Details By Registration Slug",
    description:
      "Returns payment details using the unique registration slug. An authenticated user can view only their own registration. An authenticated admin can view any registration.",
    security: [{ bearerAuth: [] }],
    parameters: [
      {
        name: "slug",
        in: "path",
        required: true,
        description: "Unique slug of the conference registration.",
        schema: {
          type: "string",
          example: "mt-1765000000000-a1b2c3",
        },
      },
    ],
    responses: {
      200: {
        description: "Payment details fetched successfully.",
        content: {
          "application/json": {
            schema: {
              $ref: "#/components/schemas/PaymentDetailsResponse",
            },
          },
        },
      },
      400: {
        description: "Invalid registration slug.",
        content: {
          "application/json": {
            schema: {
              $ref: "#/components/schemas/ErrorResponse",
            },
          },
        },
      },
      401: {
        description: "Authentication required.",
      },
      404: {
        description:
          "Payment details not found or registration does not belong to the authenticated user.",
      },
    },
  },
},
};

export default paymentPaths;
