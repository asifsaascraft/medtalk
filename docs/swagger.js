import swaggerJsdoc from "swagger-jsdoc";

import paths from "./index.js";
import schemas from "./schemas.js";

const options = {
  definition: {
    openapi: "3.0.3",

    info: {
      title: "MedTalk API",
      version: "1.0.0",
      description: "Official REST API documentation for the MedTalk Backend.",
    },

    servers: [
      {
        url: `http://localhost:${process.env.PORT || 5000}/api`,
        description: "Local Development",
      },
      {
        url: `${(
          process.env.API_BASE_URL || "https://medtalk-l8td.onrender.com"
        ).replace(/\/$/, "")}/api`,
        description: "Production",
      },
    ],

    tags: [
      {
        name: "Authentication",
        description: "User authentication and session management APIs.",
      },
      {
        name: "Users",
        description: "User registration and user-related APIs.",
      },
      {
        name: "Admin",
        description: "Admin account and authentication APIs.",
      },
      {
        name: "Speciality",
        description: "Speciality management APIs.",
      },
      {
        name: "Faculty",
        description: "Faculty management APIs. Admin access only.",
      },
      {
        name: "Conference",
        description:
          "Conference management, uploads and public conference APIs.",
      },
      {
        name: "Admin - Halls",
        description: "Manage Conference Halls and their live stream links.",
      },
      {
        name: "Admin - Coupons",
        description:
          "Import Conference Coupons using Excel or CSV files and manage Conference Coupons.",
      },
      {
        name: "Conference Registration",
        description:
          "User conference registration, coupon validation and personal registration history.",
      },
      {
        name: "Admin - Conference Registrations",
        description:
          "Admin registration listing, filtering, detail and status management.",
      },
      {
        name: "Payments - Cashfree",
        description:
          "Cashfree payment order creation, verification, webhook and payment details.",
      },
      {
        name: "Questions - User",
        description: "Submit questions and view logged-in user's questions.",
      },
      {
        name: "Questions - Public",
        description: "View publicly available conference and hall questions.",
      },
      {
        name: "Questions - Admin",
        description:
          "Admin APIs to view conference-wise and hall-wise questions.",
      },
    ],

    components: {
      securitySchemes: {
        bearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
        },

        refreshCookie: {
          type: "apiKey",
          in: "cookie",
          name: "refreshToken",
          description:
            "HTTP-only refresh token cookie set automatically after successful login.",
        },
      },

      schemas,
    },

    // Protected by default.
    // Public endpoints override this using security: [].
    security: [
      {
        bearerAuth: [],
      },
    ],

    paths,
  },

  apis: [],
};

const swaggerSpec = swaggerJsdoc(options);

export default swaggerSpec;
