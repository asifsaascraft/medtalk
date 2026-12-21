const conferenceRegistrationPaths = {
  "/conference-registrations/{conferenceId}/validate-coupon": {
    post: {
      tags: ["Conference Registration"],
      summary: "Validate Restricted Conference Coupon",
      description:
        "Validates an unused coupon assigned to the authenticated user for the specified active Restricted conference. This API does not consume the coupon.",
      security: [{ bearerAuth: [] }],
      parameters: [
        {
          name: "conferenceId",
          in: "path",
          required: true,
          description: "MongoDB ID of the Restricted conference.",
          schema: {
            type: "string",
            example: "672a12345678901234567890",
          },
        },
      ],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["couponCode"],
              properties: {
                couponCode: {
                  type: "string",
                  example: "A1B2C3D4",
                },
              },
            },
          },
        },
      },
      responses: {
        200: {
          description: "Coupon is valid.",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/CouponValidationResponse",
              },
            },
          },
        },
        400: {
          description: "Invalid conference or coupon.",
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
          description: "User already registered.",
        },
      },
    },
  },

  "/conference-registrations/{conferenceId}/register": {
    post: {
      tags: ["Conference Registration"],
      summary: "Register for Conference",
      description:
        "Registers the authenticated user for a Free or Restricted conference. For Restricted conferences, couponCode is required. Paid conferences must use the Cashfree create-order API.",
      security: [{ bearerAuth: [] }],
      parameters: [
        {
          name: "conferenceId",
          in: "path",
          required: true,
          description: "MongoDB ID of the conference.",
          schema: {
            type: "string",
            example: "672a12345678901234567890",
          },
        },
      ],
      requestBody: {
        required: false,
        content: {
          "application/json": {
            schema: {
              type: "object",
              properties: {
                couponCode: {
                  type: "string",
                  example: "A1B2C3D4",
                  description:
                    "Required only for Restricted conferences. Do not send for Free conferences.",
                },
              },
            },
          },
        },
      },
      responses: {
        201: {
          description: "Free or Restricted conference registration completed.",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/RegistrationSuccessResponse",
              },
            },
          },
        },
        400: {
          description:
            "Invalid conference, missing coupon, or Paid conference requiring payment.",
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
          description: "User already registered.",
        },
      },
    },
  },

  "/conference-registrations/my": {
    get: {
      tags: ["Conference Registration"],
      summary: "Get My Conference Registrations",
      description:
        "Returns the authenticated user's conference registrations, sorted by newest first. Supports pagination.",
      security: [{ bearerAuth: [] }],
      parameters: [
        {
          name: "page",
          in: "query",
          required: false,
          description: "Page number. Defaults to 1.",
          schema: {
            type: "integer",
            minimum: 1,
            default: 1,
            example: 1,
          },
        },
        {
          name: "limit",
          in: "query",
          required: false,
          description:
            "Number of registrations per page. Defaults to 20; maximum is 100.",
          schema: {
            type: "integer",
            minimum: 1,
            maximum: 100,
            default: 20,
            example: 20,
          },
        },
      ],
      responses: {
        200: {
          description: "User registrations fetched successfully.",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/RegistrationsPaginatedResponse",
              },
              example: {
                success: true,
                message: "Your conference registrations fetched successfully.",
                data: [
                  {
                    _id: "672d12345678901234567890",
                    registrationNumber: "MT-1765000000000-A1B2C3",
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
                ],
                pagination: {
                  page: 1,
                  limit: 20,
                  total: 1,
                  totalPages: 1,
                  from: 1,
                  to: 1,
                  hasPreviousPage: false,
                  hasNextPage: false,
                },
              },
            },
          },
        },
        401: {
          description: "Authentication required.",
        },
      },
    },
  },

  "/conference-registrations/my/{registrationId}": {
    get: {
      tags: ["Conference Registration"],
      summary: "Get My Registration By ID",
      description:
        "Returns the details of a specific registration belonging to the authenticated user.",
      security: [{ bearerAuth: [] }],
      parameters: [
        {
          name: "registrationId",
          in: "path",
          required: true,
          description: "MongoDB ID of the registration.",
          schema: {
            type: "string",
            example: "672d12345678901234567890",
          },
        },
      ],
      responses: {
        200: {
          description: "Registration fetched successfully.",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/RegistrationSuccessResponse",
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
            "Registration not found or does not belong to the authenticated user.",
        },
      },
    },
  },

  "/conference-registrations": {
    get: {
      tags: ["Admin - Conference Registrations"],
      summary: "Get Conference Registrations",
      description:
        "Admin-only paginated registration listing. Supports filtering by conference, user, conference type, registration status and payment status, as well as searching by registration number, coupon code, Cashfree order ID, user name, email or mobile.",
      security: [{ bearerAuth: [] }],
      parameters: [
        {
          name: "page",
          in: "query",
          schema: {
            type: "integer",
            minimum: 1,
            default: 1,
            example: 1,
          },
        },
        {
          name: "limit",
          in: "query",
          schema: {
            type: "integer",
            minimum: 1,
            maximum: 100,
            default: 20,
            example: 20,
          },
        },
        {
          name: "conferenceId",
          in: "query",
          description: "Filter by conference MongoDB ID.",
          schema: {
            type: "string",
            example: "672a12345678901234567890",
          },
        },
        {
          name: "userId",
          in: "query",
          description: "Filter by user MongoDB ID.",
          schema: {
            type: "string",
            example: "672e12345678901234567890",
          },
        },
        {
          name: "conferenceType",
          in: "query",
          schema: {
            type: "string",
            enum: ["Paid", "Free", "Restricted"],
          },
        },
        {
          name: "registrationStatus",
          in: "query",
          schema: {
            type: "string",
            enum: ["PendingPayment", "Confirmed", "PaymentFailed", "Cancelled"],
          },
        },
        {
          name: "paymentStatus",
          in: "query",
          schema: {
            type: "string",
            enum: ["NotRequired", "Pending", "Success", "Failed"],
          },
        },
        {
          name: "search",
          in: "query",
          description:
            "Search by registration number, coupon code, Cashfree order ID, user name, email or mobile.",
          schema: {
            type: "string",
            example: "Rahul",
          },
        },
      ],
      responses: {
        200: {
          description: "Registrations fetched successfully.",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/RegistrationsPaginatedResponse",
              },
            },
          },
        },
        400: {
          description: "Invalid conference ID or user ID.",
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
        403: {
          description: "Admin access required.",
        },
      },
    },
  },

  "/conference-registrations/all": {
    get: {
      tags: ["Admin - Conference Registrations"],
      summary: "Get All Conference Registrations",
      description:
        "Admin-only endpoint. Returns registrations sorted by newest first, limited to a maximum of 5000 records. This endpoint does not use pagination.",
      security: [{ bearerAuth: [] }],
      responses: {
        200: {
          description: "All registrations fetched successfully.",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/RegistrationsListResponse",
              },
            },
          },
        },
        401: {
          description: "Authentication required.",
        },
        403: {
          description: "Admin access required.",
        },
      },
    },
  },

  //==================================================
  // ADMIN: GET CONFERENCE REGISTERED USERS (PAGINATED)
  //==================================================

  "/conference-registrations/conference/{conferenceId}/users": {
    get: {
      tags: ["Admin - Conference Registrations"],
      summary: "Get Conference Registered Users (Paginated)",
      description:
        "Admin-only endpoint. Returns users registered for a particular conference with pagination. Supports filtering by registration status and searching by user's full name, email or mobile number. Results are sorted by newest registration first.",
      security: [{ bearerAuth: [] }],
      parameters: [
        {
          name: "conferenceId",
          in: "path",
          required: true,
          description: "MongoDB ObjectId of the conference.",
          schema: {
            type: "string",
            example: "672a12345678901234567890",
          },
        },
        {
          name: "page",
          in: "query",
          required: false,
          description: "Page number. Defaults to 1.",
          schema: {
            type: "integer",
            minimum: 1,
            default: 1,
            example: 1,
          },
        },
        {
          name: "limit",
          in: "query",
          required: false,
          description:
            "Number of registered users per page. Defaults to 20; maximum is 100.",
          schema: {
            type: "integer",
            minimum: 1,
            maximum: 100,
            default: 20,
            example: 10,
          },
        },
        {
          name: "registrationStatus",
          in: "query",
          required: false,
          description: "Filter users by registration status.",
          schema: {
            type: "string",
            enum: ["PendingPayment", "Confirmed", "PaymentFailed", "Cancelled"],
            example: "Confirmed",
          },
        },
        {
          name: "search",
          in: "query",
          required: false,
          description: "Search by user full name, email or mobile number.",
          schema: {
            type: "string",
            example: "Rahul",
          },
        },
      ],
      responses: {
        200: {
          description: "Conference registered users fetched successfully.",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ConferenceRegisteredUsersPaginatedResponse",
              },
            },
          },
        },
        400: {
          description: "Invalid conference ID or registration status.",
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
        403: {
          description: "Admin access required.",
        },
        404: {
          description: "Conference not found.",
        },
      },
    },
  },

  //==================================================
  // ADMIN: GET ALL CONFERENCE REGISTERED USERS
  // WITHOUT PAGINATION
  //==================================================

  "/conference-registrations/conference/{conferenceId}/users/all": {
    get: {
      tags: ["Admin - Conference Registrations"],
      summary: "Get All Conference Registered Users Without Pagination",
      description:
        "Admin-only endpoint. Returns all users registered for a particular conference without pagination. Supports filtering by registration status and searching by user's full name, email or mobile number. Results are sorted by newest registration first.",
      security: [{ bearerAuth: [] }],
      parameters: [
        {
          name: "conferenceId",
          in: "path",
          required: true,
          description: "MongoDB ObjectId of the conference.",
          schema: {
            type: "string",
            example: "672a12345678901234567890",
          },
        },
        {
          name: "registrationStatus",
          in: "query",
          required: false,
          description: "Filter users by registration status.",
          schema: {
            type: "string",
            enum: ["PendingPayment", "Confirmed", "PaymentFailed", "Cancelled"],
            example: "Confirmed",
          },
        },
        {
          name: "search",
          in: "query",
          required: false,
          description: "Search by user full name, email or mobile number.",
          schema: {
            type: "string",
            example: "Rahul",
          },
        },
      ],
      responses: {
        200: {
          description: "All conference registered users fetched successfully.",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/ConferenceRegisteredUsersListResponse",
              },
            },
          },
        },
        400: {
          description: "Invalid conference ID or registration status.",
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
        403: {
          description: "Admin access required.",
        },
        404: {
          description: "Conference not found.",
        },
      },
    },
  },

  "/conference-registrations/{registrationId}": {
    get: {
      tags: ["Admin - Conference Registrations"],
      summary: "Get Registration By ID",
      description:
        "Admin-only endpoint. Returns one registration with populated conference, user and coupon details.",
      security: [{ bearerAuth: [] }],
      parameters: [
        {
          name: "registrationId",
          in: "path",
          required: true,
          description: "MongoDB ID of the registration.",
          schema: {
            type: "string",
            example: "672d12345678901234567890",
          },
        },
      ],
      responses: {
        200: {
          description: "Registration fetched successfully.",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/RegistrationSuccessResponse",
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
        403: {
          description: "Admin access required.",
        },
        404: {
          description: "Registration not found.",
        },
      },
    },
  },

  "/conference-registrations/{registrationId}/status": {
    patch: {
      tags: ["Admin - Conference Registrations"],
      summary: "Update Registration Status",
      description:
        "Admin can confirm eligible registrations or cancel a registration. Paid registrations cannot be manually confirmed before successful payment verification. Paid registrations with successful payment cannot be cancelled until a refund has been processed.",
      security: [{ bearerAuth: [] }],
      parameters: [
        {
          name: "registrationId",
          in: "path",
          required: true,
          schema: {
            type: "string",
            example: "672d12345678901234567890",
          },
        },
      ],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["registrationStatus"],
              properties: {
                registrationStatus: {
                  type: "string",
                  enum: ["Confirmed", "Cancelled"],
                  example: "Cancelled",
                },
                adminRemarks: {
                  type: "string",
                  maxLength: 1000,
                  example: "Cancelled after admin review.",
                },
              },
            },
          },
        },
      },
      responses: {
        200: {
          description: "Registration status updated successfully.",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/RegistrationSuccessResponse",
              },
            },
          },
        },
        400: {
          description:
            "Invalid status, paid payment not verified, paid registration not refunded, or registration already cancelled.",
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
        403: {
          description: "Admin access required.",
        },
        404: {
          description: "Registration not found.",
        },
      },
    },
  },
  "/conference-registrations/my/slug/{slug}": {
    get: {
      tags: ["Conference Registration"],
      summary: "Get My Registration By Slug",
      description:
        "Returns a specific conference registration belonging to the authenticated user using its unique registration slug.",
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
          description: "Registration fetched successfully.",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/RegistrationSuccessResponse",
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
          description: "Registration not found.",
        },
      },
    },
  },
  "/conference-registrations/slug/{slug}": {
    get: {
      tags: ["Admin - Conference Registrations"],
      summary: "Get Registration By Slug",
      description:
        "Admin-only endpoint. Returns one conference registration using its unique slug, with populated conference, user and coupon details.",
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
          description: "Registration fetched successfully.",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/RegistrationSuccessResponse",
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
        403: {
          description: "Admin access required.",
        },
        404: {
          description: "Registration not found.",
        },
      },
    },
  },
  "/conference-registrations/slug/{slug}/status": {
    patch: {
      tags: ["Admin - Conference Registrations"],
      summary: "Update Registration Status By Slug",
      description:
        "Admin can confirm eligible registrations or cancel a registration using its unique slug. Existing payment restrictions remain applicable.",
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
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["registrationStatus"],
              properties: {
                registrationStatus: {
                  type: "string",
                  enum: ["Confirmed", "Cancelled"],
                  example: "Cancelled",
                },
                adminRemarks: {
                  type: "string",
                  maxLength: 1000,
                  example: "Cancelled after admin review.",
                },
              },
            },
          },
        },
      },
      responses: {
        200: {
          description: "Registration status updated successfully.",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/RegistrationSuccessResponse",
              },
            },
          },
        },
        400: {
          description: "Invalid slug or registration status update.",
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
        403: {
          description: "Admin access required.",
        },
        404: {
          description: "Registration not found.",
        },
      },
    },
  },
};

export default conferenceRegistrationPaths;
