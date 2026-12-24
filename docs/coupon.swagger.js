const conferenceIdParameter = {
  name: "conferenceId",
  in: "path",
  required: true,

  schema: {
    type: "string",
    example: "672a12345678901234567890",
  },

  description: "MongoDB ID of the Conference.",
};

const couponIdParameter = {
  name: "couponId",
  in: "path",
  required: true,

  schema: {
    type: "string",
    example: "672c12345678901234567890",
  },

  description: "MongoDB ID of the Coupon.",
};

const couponSlugParameter = {
  name: "slug",
  in: "path",
  required: true,

  schema: {
    type: "string",
    example: "a7f2c9d1",
  },

  description: "Unique URL-friendly slug of the Coupon.",
};

const couponPaths = {
  "/conferences/{conferenceId}/coupons/import": {
    post: {
      tags: ["Admin - Coupons"],

      summary: "Import Coupons",

      description:
        "Import Conference Coupons using an Excel or CSV file. Users are automatically created if they do not already exist. Coupon slugs are generated automatically from coupon codes. The Admin must also provide a couponExpiryDate, which will be applied to every newly imported coupon.",

      security: [{ bearerAuth: [] }],

      parameters: [conferenceIdParameter],

      requestBody: {
        required: true,

        content: {
          "multipart/form-data": {
            schema: {
              $ref: "#/components/schemas/CouponImportRequest",
            },
          },
        },
      },

      responses: {
        200: {
          description: "Coupons imported successfully.",

          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/CouponImportResponse",
              },
            },
          },
        },

        400: {
          description: "Validation error.",
        },

        401: {
          description: "Unauthorized.",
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
  "/conferences/{conferenceId}/coupons/{couponId}/expiry-date": {
    patch: {
      tags: ["Admin - Coupons"],

      summary: "Update Coupon Expiry Date",

      description:
        "Updates only the expiry date of a specific coupon belonging to the specified Conference. Admin authentication is required. Send null to clear the existing expiry date.",

      security: [{ bearerAuth: [] }],

      parameters: [conferenceIdParameter, couponIdParameter],

      requestBody: {
        required: true,

        content: {
          "application/json": {
            schema: {
              $ref: "#/components/schemas/CouponExpiryDateUpdateRequest",
            },
          },
        },
      },

      responses: {
        200: {
          description: "Coupon expiry date updated successfully.",

          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/CouponResponse",
              },
            },
          },
        },

        400: {
          description: "Invalid coupon ID or expiry date.",
        },

        401: {
          description: "Unauthorized.",
        },

        403: {
          description: "Admin access required.",
        },

        404: {
          description: "Coupon not found.",
        },
      },
    },
  },

  "/conferences/{conferenceId}/coupons": {
    get: {
      tags: ["Admin - Coupons"],

      summary: "Get All Coupons",

      description: "Returns all coupons belonging to a Conference.",

      security: [{ bearerAuth: [] }],

      parameters: [conferenceIdParameter],

      responses: {
        200: {
          description: "Coupons fetched successfully.",

          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/CouponsResponse",
              },
            },
          },
        },
      },
    },
  },

  //==================================================
  // SEND BULK COUPON EMAILS
  //==================================================

  "/conferences/{conferenceId}/coupons/send-emails": {
    post: {
      tags: ["Admin - Coupons"],

      summary: "Send Bulk Coupon Emails",

      description:
        "Sends the assigned coupon code to all users with unused and non-expired coupons belonging to the specified conference. Emails are processed in batches. The response includes sent, failed and skipped-expired counts.",

      security: [{ bearerAuth: [] }],

      parameters: [conferenceIdParameter],

      responses: {
        200: {
          description: "Bulk coupon email process completed successfully.",

          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/BulkCouponEmailResponse",
              },
            },
          },
        },

        400: {
          description: "Invalid conference ID.",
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

        500: {
          description: "Coupon email configuration is incomplete.",
        },
      },
    },
  },

  //==================================================
  // SEND SINGLE COUPON EMAIL
  //==================================================

  "/conferences/{conferenceId}/coupons/{couponId}/send-email": {
    post: {
      tags: ["Admin - Coupons"],

      summary: "Send Single Coupon Email",

      description:
        "Sends the assigned coupon code to the user associated with the specified coupon. Only unused and non-expired coupons can be emailed.",

      security: [{ bearerAuth: [] }],

      parameters: [conferenceIdParameter, couponIdParameter],

      responses: {
        200: {
          description: "Coupon email sent successfully.",

          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/SingleCouponEmailResponse",
              },
            },
          },
        },

        400: {
          description: "Invalid conference ID, coupon ID or expired coupon.",
        },

        401: {
          description: "Authentication required.",
        },

        403: {
          description: "Admin access required.",
        },

        404: {
          description: "Conference or coupon not found.",
        },

        409: {
          description: "Only unused coupons can be emailed.",
        },

        500: {
          description: "Coupon email configuration is incomplete.",
        },
      },
    },
  },

  //==================================================
  // COUPON BY SLUG
  //==================================================

  "/conferences/{conferenceId}/coupons/slug/{slug}": {
    get: {
      tags: ["Admin - Coupons"],

      summary: "Get Coupon By Slug",

      description:
        "Returns a coupon belonging to the specified Conference using its unique slug.",

      security: [{ bearerAuth: [] }],

      parameters: [conferenceIdParameter, couponSlugParameter],

      responses: {
        200: {
          description: "Coupon fetched successfully.",

          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/CouponResponse",
              },
            },
          },
        },

        400: {
          description: "Invalid coupon slug.",
        },

        401: {
          description: "Unauthorized.",
        },

        403: {
          description: "Admin access required.",
        },

        404: {
          description: "Coupon not found.",
        },
      },
    },

    delete: {
      tags: ["Admin - Coupons"],

      summary: "Delete Coupon By Slug",

      description:
        "Deletes a coupon belonging to the specified Conference using its unique slug.",

      security: [{ bearerAuth: [] }],

      parameters: [conferenceIdParameter, couponSlugParameter],

      responses: {
        200: {
          description: "Coupon deleted successfully.",
        },

        400: {
          description: "Invalid coupon slug.",
        },

        401: {
          description: "Unauthorized.",
        },

        403: {
          description: "Admin access required.",
        },

        404: {
          description: "Coupon not found.",
        },
      },
    },
  },

  //==================================================
  // COUPON BY ID
  //==================================================

  "/conferences/{conferenceId}/coupons/{couponId}": {
    get: {
      tags: ["Admin - Coupons"],

      summary: "Get Coupon By ID",

      security: [{ bearerAuth: [] }],

      parameters: [conferenceIdParameter, couponIdParameter],

      responses: {
        200: {
          description: "Coupon fetched successfully.",

          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/CouponResponse",
              },
            },
          },
        },

        400: {
          description: "Invalid coupon ID.",
        },

        401: {
          description: "Unauthorized.",
        },

        403: {
          description: "Admin access required.",
        },

        404: {
          description: "Coupon not found.",
        },
      },
    },

    delete: {
      tags: ["Admin - Coupons"],

      summary: "Delete Coupon",

      security: [{ bearerAuth: [] }],

      parameters: [conferenceIdParameter, couponIdParameter],

      responses: {
        200: {
          description: "Coupon deleted successfully.",
        },

        400: {
          description: "Invalid coupon ID.",
        },

        401: {
          description: "Unauthorized.",
        },

        403: {
          description: "Admin access required.",
        },

        404: {
          description: "Coupon not found.",
        },
      },
    },
  },
};

export default couponPaths;
