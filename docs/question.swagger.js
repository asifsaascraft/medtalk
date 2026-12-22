
const questionRequestBody = {
  required: true,
  content: {
    "application/json": {
      schema: {
        $ref: "#/components/schemas/AskQuestionRequest",
      },
      example: {
        question:
          "Will the recorded session be available after the conference?",
      },
    },
  },
};

const conferenceIdParameter = {
  name: "conferenceId",
  in: "path",
  required: true,
  schema: {
    type: "string",
    example: "672a12345678901234567890",
  },
};

const conferenceSlugParameter = {
  name: "conferenceSlug",
  in: "path",
  required: true,
  schema: {
    type: "string",
    example: "medtalk-annual-conference-2026",
  },
};

const hallIdParameter = {
  name: "hallId",
  in: "path",
  required: true,
  schema: {
    type: "string",
    example: "672b12345678901234567890",
  },
};

const hallSlugParameter = {
  name: "hallSlug",
  in: "path",
  required: true,
  schema: {
    type: "string",
    example: "main-auditorium",
  },
};

const paginationParameters = [
  {
    name: "page",
    in: "query",
    schema: {
      type: "integer",
      minimum: 1,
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
      example: 20,
    },
  },
  {
    name: "search",
    in: "query",
    schema: {
      type: "string",
      example: "recorded session",
    },
  },
  {
    name: "sortBy",
    in: "query",
    schema: {
      type: "string",
      enum: ["createdAt", "updatedAt"],
    },
  },
  {
    name: "order",
    in: "query",
    schema: {
      type: "string",
      enum: ["asc", "desc"],
    },
  },
];

const listResponse = (description) => ({
  description,
  content: {
    "application/json": {
      schema: {
        $ref: "#/components/schemas/QuestionListResponse",
      },
    },
  },
});

const questionPaths = {
  //==================================================
  // USER: SUBMIT QUESTION
  //==================================================

  "/questions/conferences/{conferenceId}/halls/{hallId}": {
    post: {
      tags: ["Questions - User"],
      summary: "Submit Question Using Conference and Hall IDs",
      description:
        "User must have confirmed registration. Paid registration must have successful payment. Conference must be dynamically Live.",
      security: [{ bearerAuth: [] }],
      parameters: [
        conferenceIdParameter,
        hallIdParameter,
      ],
      requestBody: questionRequestBody,
      responses: {
        201: {
          description: "Question submitted successfully.",
        },
        400: {
          description: "Invalid question or request body.",
        },
        401: {
          description: "Authentication required.",
        },
        403: {
          description:
            "Conference is not Live or user registration is invalid.",
        },
        404: {
          description: "Conference or hall not found.",
        },
      },
    },
  },

  "/questions/conferences/slug/{conferenceSlug}/halls/slug/{hallSlug}": {
    post: {
      tags: ["Questions - User"],
      summary: "Submit Question Using Conference and Hall Slugs",
      description:
        "User must have confirmed registration. Paid registration must have successful payment. Conference must be dynamically Live.",
      security: [{ bearerAuth: [] }],
      parameters: [
        conferenceSlugParameter,
        hallSlugParameter,
      ],
      requestBody: questionRequestBody,
      responses: {
        201: {
          description: "Question submitted successfully.",
        },
        400: {
          description: "Invalid question or request body.",
        },
        401: {
          description: "Authentication required.",
        },
        403: {
          description:
            "Conference is not Live or user registration is invalid.",
        },
        404: {
          description: "Conference or hall not found.",
        },
      },
    },
  },

  //==================================================
  // USER: MY QUESTIONS
  //==================================================

  "/questions/my/conferences/{conferenceId}/halls/{hallId}": {
    get: {
      tags: ["Questions - User"],
      summary: "Get My Questions Using Conference and Hall IDs",
      security: [{ bearerAuth: [] }],
      parameters: [
        conferenceIdParameter,
        hallIdParameter,
        ...paginationParameters,
      ],
      responses: {
        200: listResponse("Your questions fetched successfully."),
        401: { description: "Authentication required." },
        403: { description: "User access required." },
        404: { description: "Conference or hall not found." },
      },
    },
  },

  "/questions/my/conferences/slug/{conferenceSlug}/halls/slug/{hallSlug}": {
    get: {
      tags: ["Questions - User"],
      summary: "Get My Questions Using Conference and Hall Slugs",
      security: [{ bearerAuth: [] }],
      parameters: [
        conferenceSlugParameter,
        hallSlugParameter,
        ...paginationParameters,
      ],
      responses: {
        200: listResponse("Your questions fetched successfully."),
        401: { description: "Authentication required." },
        403: { description: "User access required." },
        404: { description: "Conference or hall not found." },
      },
    },
  },

  //==================================================
  // PUBLIC: CONFERENCE-WISE QUESTIONS
  //==================================================

  "/questions/public/conferences/{conferenceId}": {
    get: {
      tags: ["Questions - Public"],
      summary: "Get Public Questions Conference-Wise Using ID",
      security: [],
      parameters: [
        conferenceIdParameter,
        ...paginationParameters,
      ],
      responses: {
        200: listResponse("Conference questions fetched successfully."),
        404: { description: "Conference not found." },
      },
    },
  },

  "/questions/public/conferences/slug/{conferenceSlug}": {
    get: {
      tags: ["Questions - Public"],
      summary: "Get Public Questions Conference-Wise Using Slug",
      security: [],
      parameters: [
        conferenceSlugParameter,
        ...paginationParameters,
      ],
      responses: {
        200: listResponse("Conference questions fetched successfully."),
        404: { description: "Conference not found." },
      },
    },
  },

  //==================================================
  // PUBLIC: CONFERENCE + HALL-WISE QUESTIONS
  //==================================================

  "/questions/public/conferences/{conferenceId}/halls/{hallId}": {
    get: {
      tags: ["Questions - Public"],
      summary: "Get Public Questions Conference and Hall-Wise Using IDs",
      security: [],
      parameters: [
        conferenceIdParameter,
        hallIdParameter,
        ...paginationParameters,
      ],
      responses: {
        200: listResponse("Conference hall questions fetched successfully."),
        404: { description: "Conference or hall not found." },
      },
    },
  },

  "/questions/public/conferences/slug/{conferenceSlug}/halls/slug/{hallSlug}": {
    get: {
      tags: ["Questions - Public"],
      summary: "Get Public Questions Conference and Hall-Wise Using Slugs",
      security: [],
      parameters: [
        conferenceSlugParameter,
        hallSlugParameter,
        ...paginationParameters,
      ],
      responses: {
        200: listResponse("Conference hall questions fetched successfully."),
        404: { description: "Conference or hall not found." },
      },
    },
  },

  //==================================================
  // ADMIN: CONFERENCE-WISE QUESTIONS
  //==================================================

  "/questions/admin/conferences/{conferenceId}": {
    get: {
      tags: ["Questions - Admin"],
      summary: "Get Admin Questions Conference-Wise Using ID",
      security: [{ bearerAuth: [] }],
      parameters: [
        conferenceIdParameter,
        ...paginationParameters,
      ],
      responses: {
        200: listResponse("Conference questions fetched successfully."),
        401: { description: "Authentication required." },
        403: { description: "Admin access required." },
        404: { description: "Conference not found." },
      },
    },
  },

  "/questions/admin/conferences/slug/{conferenceSlug}": {
    get: {
      tags: ["Questions - Admin"],
      summary: "Get Admin Questions Conference-Wise Using Slug",
      security: [{ bearerAuth: [] }],
      parameters: [
        conferenceSlugParameter,
        ...paginationParameters,
      ],
      responses: {
        200: listResponse("Conference questions fetched successfully."),
        401: { description: "Authentication required." },
        403: { description: "Admin access required." },
        404: { description: "Conference not found." },
      },
    },
  },

  //==================================================
  // ADMIN: CONFERENCE + HALL-WISE QUESTIONS
  //==================================================

  "/questions/admin/conferences/{conferenceId}/halls/{hallId}": {
    get: {
      tags: ["Questions - Admin"],
      summary: "Get Admin Questions Conference and Hall-Wise Using IDs",
      security: [{ bearerAuth: [] }],
      parameters: [
        conferenceIdParameter,
        hallIdParameter,
        ...paginationParameters,
      ],
      responses: {
        200: listResponse("Conference hall questions fetched successfully."),
        401: { description: "Authentication required." },
        403: { description: "Admin access required." },
        404: { description: "Conference or hall not found." },
      },
    },
  },

  "/questions/admin/conferences/slug/{conferenceSlug}/halls/slug/{hallSlug}": {
    get: {
      tags: ["Questions - Admin"],
      summary: "Get Admin Questions Conference and Hall-Wise Using Slugs",
      security: [{ bearerAuth: [] }],
      parameters: [
        conferenceSlugParameter,
        hallSlugParameter,
        ...paginationParameters,
      ],
      responses: {
        200: listResponse("Conference hall questions fetched successfully."),
        401: { description: "Authentication required." },
        403: { description: "Admin access required." },
        404: { description: "Conference or hall not found." },
      },
    },
  },
};

export default questionPaths;
