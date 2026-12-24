export const schemas = {
  //==================================================
  // Speciality
  //==================================================

  Speciality: {
    type: "object",
    properties: {
      _id: {
        type: "string",
        example: "672a12345678901234567890",
      },
      specialityName: {
        type: "string",
        example: "Cardiology",
      },
      slug: {
        type: "string",
        example: "cardiology",
        description: "Unique URL-friendly identifier for the speciality.",
      },
      usersCount: {
        type: "integer",
        example: 25,
        description: "Number of users registered under this speciality.",
      },
      createdAt: {
        type: "string",
        format: "date-time",
      },
      updatedAt: {
        type: "string",
        format: "date-time",
      },
    },
  },

  //==================================================
  // Speciality Request Schemas
  //==================================================

  CreateSpecialityRequest: {
    type: "object",
    required: ["specialityName"],
    properties: {
      specialityName: {
        type: "string",
        example: "Cardiology",
      },
    },
  },

  UpdateSpecialityRequest: {
    type: "object",
    required: ["specialityName"],
    properties: {
      specialityName: {
        type: "string",
        example: "Neurology",
      },
    },
  },

  SpecialitiesAdminResponse: {
    type: "object",
    properties: {
      success: {
        type: "boolean",
        example: true,
      },
      message: {
        type: "string",
        example: "Specialities fetched successfully.",
      },
      data: {
        type: "array",
        items: {
          allOf: [
            {
              $ref: "#/components/schemas/Speciality",
            },
          ],
        },
      },
      meta: {
        type: "object",
        properties: {
          page: {
            type: "integer",
            example: 1,
          },
          limit: {
            type: "integer",
            example: 20,
          },
          total: {
            type: "integer",
            example: 50,
          },
          totalPages: {
            type: "integer",
            example: 3,
          },
          hasPreviousPage: {
            type: "boolean",
            example: false,
          },
          hasNextPage: {
            type: "boolean",
            example: true,
          },
        },
      },
    },
  },

  //==================================================
  // Authentication Request Schemas
  //==================================================

  SetupAdminRequest: {
    type: "object",
    required: [
      "fullName",
      "email",
      "mobile",
      "affiliation",
      "specialityId",
      "password",
    ],
    properties: {
      fullName: {
        type: "string",
        example: "Asif Jamal",
      },
      email: {
        type: "string",
        format: "email",
        example: "admin@example.com",
      },
      mobile: {
        type: "string",
        example: "9876543210",
      },
      affiliation: {
        type: "string",
        example: "MedTalk",
      },
      specialityId: {
        type: "string",
        example: "672a12345678901234567890",
      },
      password: {
        type: "string",
        format: "password",
        minLength: 8,
        maxLength: 128,
        example: "StrongPassword@123",
      },
    },
  },

  AdminLoginRequest: {
    type: "object",
    required: ["email", "password"],
    properties: {
      email: {
        type: "string",
        format: "email",
        example: "admin@example.com",
      },
      password: {
        type: "string",
        format: "password",
        example: "StrongPassword@123",
      },
    },
  },

  AdminForgotPasswordRequest: {
    type: "object",
    required: ["email"],
    properties: {
      email: {
        type: "string",
        format: "email",
        example: "admin@example.com",
      },
    },
  },

  AdminResetPasswordRequest: {
    type: "object",
    required: ["password", "confirmPassword"],
    properties: {
      password: {
        type: "string",
        format: "password",
        minLength: 8,
        maxLength: 128,
        example: "NewStrongPassword@123",
      },
      confirmPassword: {
        type: "string",
        format: "password",
        example: "NewStrongPassword@123",
      },
    },
  },

  AdminChangePasswordRequest: {
    type: "object",
    required: ["currentPassword", "newPassword", "confirmPassword"],
    properties: {
      currentPassword: {
        type: "string",
        format: "password",
        example: "OldStrongPassword@123",
      },
      newPassword: {
        type: "string",
        format: "password",
        minLength: 8,
        maxLength: 128,
        example: "NewStrongPassword@123",
      },
      confirmPassword: {
        type: "string",
        format: "password",
        example: "NewStrongPassword@123",
      },
    },
  },

  RegisterUserRequest: {
    type: "object",
    required: ["fullName", "email", "mobile", "affiliation", "specialityId"],
    properties: {
      fullName: {
        type: "string",
        example: "Test User",
      },
      email: {
        type: "string",
        format: "email",
        example: "testuser@example.com",
      },
      mobile: {
        type: "string",
        example: "9876543210",
      },
      affiliation: {
        type: "string",
        example: "Apollo Hospital",
      },
      specialityId: {
        type: "string",
        example: "672a12345678901234567890",
      },
    },
  },

  SendMobileOtpRequest: {
    type: "object",
    required: ["mobile"],
    properties: {
      mobile: {
        type: "string",
        example: "9876543210",
      },
    },
  },

  VerifyMobileOtpRequest: {
    type: "object",
    required: ["mobile", "otp"],
    properties: {
      mobile: {
        type: "string",
        example: "9876543210",
      },
      otp: {
        type: "string",
        minLength: 6,
        maxLength: 6,
        example: "123456",
      },
    },
  },

  SendEmailOtpRequest: {
    type: "object",
    required: ["email"],
    properties: {
      email: {
        type: "string",
        format: "email",
        example: "testuser@example.com",
      },
    },
  },

  VerifyEmailOtpRequest: {
    type: "object",
    required: ["email", "otp"],
    properties: {
      email: {
        type: "string",
        format: "email",
        example: "testuser@example.com",
      },
      otp: {
        type: "string",
        minLength: 6,
        maxLength: 6,
        example: "123456",
      },
    },
  },

  //==================================================
  // Authentication Response Schemas
  //==================================================

  AuthUser: {
    type: "object",
    properties: {
      _id: {
        type: "string",
        example: "672a12345678901234567890",
      },
      fullName: {
        type: "string",
        example: "Asif Jamal",
      },
      email: {
        type: "string",
        format: "email",
        example: "admin@example.com",
      },
      mobile: {
        type: "string",
        example: "9876543210",
      },
      affiliation: {
        type: "string",
        example: "MedTalk",
      },
      specialityId: {
        type: "string",
        example: "672a12345678901234567890",
      },
      profileImage: {
        type: "string",
        nullable: true,
        example: null,
      },
      role: {
        type: "string",
        enum: ["user", "admin"],
        example: "user",
      },
      status: {
        type: "string",
        enum: ["pending", "active"],
        example: "active",
      },
      createdAt: {
        type: "string",
        format: "date-time",
      },
      updatedAt: {
        type: "string",
        format: "date-time",
      },
    },
  },

  AuthSession: {
    type: "object",
    properties: {
      _id: {
        type: "string",
        example: "672a12345678901234567890",
      },
      sessionId: {
        type: "string",
        example: "session_abc123",
      },
      user: {
        type: "string",
        example: "672a12345678901234567890",
      },
      deviceName: {
        type: "string",
        nullable: true,
        example: "Chrome on Windows",
      },
      browser: {
        type: "string",
        nullable: true,
        example: "Chrome",
      },
      operatingSystem: {
        type: "string",
        nullable: true,
        example: "Windows",
      },
      ipAddress: {
        type: "string",
        nullable: true,
        example: "127.0.0.1",
      },
      isActive: {
        type: "boolean",
        example: true,
      },
      lastActivityAt: {
        type: "string",
        format: "date-time",
      },
      expiresAt: {
        type: "string",
        format: "date-time",
      },
    },
  },

  AuthSuccessResponse: {
    type: "object",
    properties: {
      success: {
        type: "boolean",
        example: true,
      },
      message: {
        type: "string",
        example: "Operation completed successfully.",
      },
      data: {
        type: "object",
        nullable: true,
      },
    },
  },

  AuthErrorResponse: {
    type: "object",
    properties: {
      success: {
        type: "boolean",
        example: false,
      },
      message: {
        type: "string",
        example: "Validation error.",
      },
    },
  },

  ProfileImageResponse: {
    type: "object",
    properties: {
      success: {
        type: "boolean",
        example: true,
      },
      message: {
        type: "string",
        example: "Profile image updated successfully.",
      },
      data: {
        type: "object",
        properties: {
          profileImage: {
            type: "string",
            format: "uri",
            example:
              "https://bucket.s3.ap-south-1.amazonaws.com/users/profile-images/123.jpg",
          },
        },
      },
    },
  },

  //==================================================
  // Update Profile Request
  //==================================================

  UpdateProfileRequest: {
    type: "object",
    description:
      "Update the authenticated user's own profile. Email and mobile are updated directly without OTP verification. Profile image is managed through a separate API.",
    properties: {
      fullName: {
        type: "string",
        minLength: 2,
        maxLength: 100,
        example: "Rahul Sharma",
      },
      email: {
        type: "string",
        format: "email",
        example: "rahul.sharma@example.com",
      },
      mobile: {
        type: "string",
        nullable: true,
        example: "9876543210",
      },
      affiliation: {
        type: "string",
        minLength: 2,
        maxLength: 300,
        example: "Apollo Hospital",
      },
      specialityId: {
        type: "string",
        example: "672a12345678901234567890",
      },
      language: {
        type: "string",
        maxLength: 20,
        example: "en",
      },
      timezone: {
        type: "string",
        maxLength: 100,
        example: "Asia/Kolkata",
      },
    },
    additionalProperties: false,
  },

  //==================================================
  // Faculty
  //==================================================

  Faculty: {
    type: "object",
    properties: {
      _id: {
        type: "string",
        example: "672a12345678901234567890",
      },
      fullName: {
        type: "string",
        example: "Dr. Rahul Sharma",
      },
      slug: {
        type: "string",
        example: "dr-rahul-sharma",
        description: "Unique URL-friendly identifier for the Faculty.",
      },
      email: {
        type: "string",
        format: "email",
        example: "rahul.sharma@example.com",
      },
      mobile: {
        type: "string",
        example: "9876543210",
      },
      affiliation: {
        type: "string",
        example: "Apollo Hospital",
      },
      specialityId: {
        type: "object",
        properties: {
          _id: {
            type: "string",
            example: "672a12345678901234567890",
          },
          specialityName: {
            type: "string",
            example: "Cardiology",
          },
        },
      },
      createdAt: {
        type: "string",
        format: "date-time",
      },
      updatedAt: {
        type: "string",
        format: "date-time",
      },
    },
  },

  //==================================================
  // Faculty Request Schemas
  //==================================================

  CreateFacultyRequest: {
    type: "object",
    required: ["fullName", "email", "mobile", "affiliation", "specialityId"],
    properties: {
      fullName: {
        type: "string",
        example: "Dr. Rahul Sharma",
        minLength: 2,
        maxLength: 100,
      },
      email: {
        type: "string",
        format: "email",
        example: "rahul.sharma@example.com",
      },
      mobile: {
        type: "string",
        example: "9876543210",
      },
      affiliation: {
        type: "string",
        example: "Apollo Hospital",
      },
      specialityId: {
        type: "string",
        example: "672a12345678901234567890",
      },
    },
  },

  UpdateFacultyRequest: {
    type: "object",
    required: ["fullName", "email", "mobile", "affiliation", "specialityId"],
    properties: {
      fullName: {
        type: "string",
        example: "Dr. Rahul Sharma",
      },
      email: {
        type: "string",
        format: "email",
        example: "rahul.sharma@example.com",
      },
      mobile: {
        type: "string",
        example: "9876543210",
      },
      affiliation: {
        type: "string",
        example: "Yashoda Hospital",
      },
      specialityId: {
        type: "string",
        example: "672a12345678901234567890",
      },
    },
  },

  //==================================================
  // Faculty Responses
  //==================================================

  FacultySuccessResponse: {
    type: "object",
    properties: {
      success: {
        type: "boolean",
        example: true,
      },
      message: {
        type: "string",
        example: "Faculty fetched successfully.",
      },
      data: {
        $ref: "#/components/schemas/Faculty",
      },
    },
  },

  FacultiesListResponse: {
    type: "object",
    properties: {
      success: {
        type: "boolean",
        example: true,
      },
      message: {
        type: "string",
        example: "Faculties fetched successfully.",
      },
      data: {
        type: "array",
        items: {
          $ref: "#/components/schemas/Faculty",
        },
      },
      pagination: {
        type: "object",
        properties: {
          page: {
            type: "integer",
            example: 1,
          },
          limit: {
            type: "integer",
            example: 20,
          },
          total: {
            type: "integer",
            example: 50,
          },
          totalPages: {
            type: "integer",
            example: 3,
          },
          from: {
            type: "integer",
            example: 1,
          },
          to: {
            type: "integer",
            example: 20,
          },
          hasPreviousPage: {
            type: "boolean",
            example: false,
          },
          hasNextPage: {
            type: "boolean",
            example: true,
          },
        },
      },
    },
  },

  //==================================================
  // User Management
  //==================================================

  UserManagementUser: {
    type: "object",
    properties: {
      _id: {
        type: "string",
        example: "672a12345678901234567890",
      },
      fullName: {
        type: "string",
        example: "Rahul Sharma",
      },
      slug: {
        type: "string",
        example: "rahul-sharma",
        description: "Unique public URL identifier for the user.",
      },
      email: {
        type: "string",
        format: "email",
        example: "rahul.sharma@example.com",
      },
      mobile: {
        type: "string",
        example: "9876543210",
      },
      affiliation: {
        type: "string",
        example: "Apollo Hospital",
      },
      specialityId: {
        type: "object",
        properties: {
          _id: {
            type: "string",
            example: "672a12345678901234567890",
          },
          specialityName: {
            type: "string",
            example: "Cardiology",
          },
        },
      },
      profileImage: {
        type: "string",
        nullable: true,
        example: null,
      },
      role: {
        type: "string",
        example: "user",
      },
      status: {
        type: "string",
        enum: ["pending", "active"],
        example: "active",
      },
      createdAt: {
        type: "string",
        format: "date-time",
      },
      updatedAt: {
        type: "string",
        format: "date-time",
      },
    },
  },

  UpdateUserProfileRequest: {
    type: "object",
    properties: {
      fullName: {
        type: "string",
        minLength: 2,
        maxLength: 100,
        example: "Rahul Sharma",
      },
      email: {
        type: "string",
        format: "email",
        example: "rahul.sharma@example.com",
      },
      mobile: {
        type: "string",
        example: "9876543210",
      },
      affiliation: {
        type: "string",
        minLength: 2,
        maxLength: 300,
        example: "Yashoda Hospital",
      },
      specialityId: {
        type: "string",
        example: "672a12345678901234567890",
      },
      profileImage: {
        type: "string",
        nullable: true,
        example: null,
      },
    },
    description:
      "All fields are optional. Only profile fields can be updated. Role, password and authentication fields cannot be changed through this API.",
  },

  UsersListResponse: {
    type: "object",
    properties: {
      success: {
        type: "boolean",
        example: true,
      },
      message: {
        type: "string",
        example: "Users fetched successfully.",
      },
      data: {
        type: "array",
        items: {
          $ref: "#/components/schemas/UserManagementUser",
        },
      },
    },
  },

  UsersPaginatedResponse: {
    type: "object",
    properties: {
      success: {
        type: "boolean",
        example: true,
      },
      message: {
        type: "string",
        example: "Users fetched successfully.",
      },
      data: {
        type: "array",
        items: {
          $ref: "#/components/schemas/UserManagementUser",
        },
      },
      pagination: {
        type: "object",
        properties: {
          page: {
            type: "integer",
            example: 1,
          },
          limit: {
            type: "integer",
            example: 20,
          },
          total: {
            type: "integer",
            example: 100,
          },
          totalPages: {
            type: "integer",
            example: 5,
          },
          from: {
            type: "integer",
            example: 1,
          },
          to: {
            type: "integer",
            example: 20,
          },
          hasPreviousPage: {
            type: "boolean",
            example: false,
          },
          hasNextPage: {
            type: "boolean",
            example: true,
          },
        },
      },
    },
  },

  UserProfileSuccessResponse: {
    type: "object",
    properties: {
      success: {
        type: "boolean",
        example: true,
      },
      message: {
        type: "string",
        example: "User profile updated successfully.",
      },
      data: {
        $ref: "#/components/schemas/UserManagementUser",
      },
    },
  },

  Conference: {
    type: "object",
    properties: {
      _id: {
        type: "string",
        example: "672a12345678901234567890",
      },

      slug: {
        type: "string",
        example: "medtalk-annual-conference-2026",
        description: "Unique public URL identifier for the conference.",
      },

      conferenceName: {
        type: "string",
        example: "Annual Medical Conference 2026",
      },
      specialityId: {
        oneOf: [
          { type: "string" },
          { $ref: "#/components/schemas/Speciality" },
        ],
      },
      startDateTime: {
        type: "string",
        format: "date-time",
        example: "2026-12-10T09:00:00.000Z",
      },
      endDateTime: {
        type: "string",
        format: "date-time",
        example: "2026-12-12T18:00:00.000Z",
      },
      venue: {
        type: "string",
        example: "Hyderabad International Convention Centre",
      },
      conferenceType: {
        type: "string",
        enum: ["Paid", "Free", "Restricted"],
        example: "Paid",
      },
      amount: {
        type: "number",
        nullable: true,
        example: 1500,
      },
      image: {
        type: "string",
        format: "uri",
        example:
          "https://bucket.s3.ap-south-1.amazonaws.com/conferences/images/image.jpg",
      },
      banner: {
        type: "string",
        format: "uri",
        example:
          "https://bucket.s3.ap-south-1.amazonaws.com/conferences/images/banner.jpg",
      },
      brochureUpload: {
        type: "string",
        format: "uri",
        example:
          "https://bucket.s3.ap-south-1.amazonaws.com/conferences/brochures/brochure.pdf",
      },
      conferenceDetail: {
        type: "string",
        example:
          "This conference brings together medical professionals to discuss the latest advancements in healthcare, clinical research and patient care.",
      },
      status: {
        type: "string",
        enum: ["Active", "Inactive"],
        example: "Active",
      },
      dynamicStatus: {
        type: "string",
        nullable: true,
        enum: ["Upcoming", "Live", "Past"],
        example: "Upcoming",
      },
      createdAt: {
        type: "string",
        format: "date-time",
      },
      updatedAt: {
        type: "string",
        format: "date-time",
      },
    },
  },

  ConferenceRequest: {
    type: "object",
    required: [
      "conferenceName",
      "specialityId",
      "startDateTime",
      "endDateTime",
      "venue",
      "conferenceType",
      "image",
      "banner",
      "brochureUpload",
      "conferenceDetail",
    ],
    properties: {
      conferenceName: {
        type: "string",
        example: "Annual Medical Conference 2026",
      },
      specialityId: {
        type: "string",
        example: "672a12345678901234567890",
      },
      startDateTime: {
        type: "string",
        format: "date-time",
        example: "2026-12-10T09:00:00.000Z",
      },
      endDateTime: {
        type: "string",
        format: "date-time",
        example: "2026-12-12T18:00:00.000Z",
      },
      venue: {
        type: "string",
        example: "Hyderabad International Convention Centre",
      },
      conferenceType: {
        type: "string",
        enum: ["Paid", "Free", "Restricted"],
        example: "Paid",
      },
      amount: {
        type: "number",
        minimum: 0,
        example: 1500,
        description: "Required only when conferenceType is Paid.",
      },
      image: {
        type: "string",
        format: "binary",
        description: "Conference image. JPG, JPEG, PNG or WEBP. Maximum 5MB.",
      },
      banner: {
        type: "string",
        format: "binary",
        description: "Conference banner. JPG, JPEG, PNG or WEBP. Maximum 5MB.",
      },
      brochureUpload: {
        type: "string",
        format: "binary",
        description: "Conference brochure PDF. Maximum 10MB.",
      },
      conferenceDetail: {
        type: "string",
        example:
          "This conference brings together medical professionals to discuss the latest advancements in healthcare, clinical research and patient care.",
        description: "Detailed description of the conference.",
      },
      status: {
        type: "string",
        enum: ["Active", "Inactive"],
        default: "Active",
      },
    },
  },

  ConferenceSuccessResponse: {
    type: "object",
    properties: {
      success: {
        type: "boolean",
        example: true,
      },
      message: {
        type: "string",
        example: "Conference fetched successfully.",
      },
      data: {
        $ref: "#/components/schemas/Conference",
      },
    },
  },

  ConferencesListResponse: {
    type: "object",
    properties: {
      success: {
        type: "boolean",
        example: true,
      },
      message: {
        type: "string",
        example: "Conferences fetched successfully.",
      },
      data: {
        type: "array",
        items: {
          $ref: "#/components/schemas/Conference",
        },
      },
    },
  },

  ConferencesPaginatedResponse: {
    type: "object",
    properties: {
      success: {
        type: "boolean",
        example: true,
      },
      message: {
        type: "string",
        example: "Conferences fetched successfully.",
      },
      data: {
        type: "array",
        items: {
          $ref: "#/components/schemas/Conference",
        },
      },
      pagination: {
        type: "object",
        properties: {
          total: {
            type: "integer",
            example: 45,
          },
          page: {
            type: "integer",
            example: 1,
          },
          limit: {
            type: "integer",
            example: 20,
          },
          totalPages: {
            type: "integer",
            example: 3,
          },
          hasNextPage: {
            type: "boolean",
            example: true,
          },
          hasPrevPage: {
            type: "boolean",
            example: false,
          },
        },
      },
    },
  },

  ConferenceUpdateRequest: {
    type: "object",
    properties: {
      conferenceName: {
        type: "string",
        example: "Annual Medical Conference 2026",
      },
      specialityId: {
        type: "string",
        example: "672a12345678901234567890",
      },
      startDateTime: {
        type: "string",
        format: "date-time",
      },
      endDateTime: {
        type: "string",
        format: "date-time",
      },
      venue: {
        type: "string",
        example: "Hyderabad International Convention Centre",
      },
      conferenceType: {
        type: "string",
        enum: ["Paid", "Free", "Restricted"],
      },
      amount: {
        type: "number",
        minimum: 0,
      },
      image: {
        type: "string",
        format: "binary",
        description: "Optional replacement image. Maximum 5MB.",
      },
      banner: {
        type: "string",
        format: "binary",
        description: "Optional replacement banner. Maximum 5MB.",
      },
      brochureUpload: {
        type: "string",
        format: "binary",
        description: "Optional replacement PDF brochure. Maximum 10MB.",
      },
      conferenceDetail: {
        type: "string",
        example:
          "Updated conference details including the agenda, objectives and key topics.",
        description: "Updated conference description.",
      },
      status: {
        type: "string",
        enum: ["Active", "Inactive"],
      },
    },
  },

  Hall: {
    type: "object",
    properties: {
      _id: {
        type: "string",
        example: "672b12345678901234567890",
      },

      conferenceId: {
        oneOf: [
          {
            type: "string",
            example: "672a12345678901234567890",
          },
          {
            type: "object",
            properties: {
              _id: {
                type: "string",
              },
              conferenceName: {
                type: "string",
              },
            },
          },
        ],
      },

      hallName: {
        type: "string",
        example: "Main Auditorium",
      },

      slug: {
        type: "string",
        example: "main-auditorium",
        description:
          "Unique URL-friendly identifier for the Hall within its Conference.",
      },

      streamLink: {
        type: "string",
        format: "uri",
        example: "https://example.com/live-stream",
      },

      videoThumbnail: {
        type: "string",
        format: "uri",
        example:
          "https://bucket.s3.ap-south-1.amazonaws.com/conferences/halls/thumbnails/example.jpg",
      },

      status: {
        type: "string",
        enum: ["Active", "Inactive"],
        example: "Active",
      },

      createdAt: {
        type: "string",
        format: "date-time",
      },

      updatedAt: {
        type: "string",
        format: "date-time",
      },
    },
  },

  //==================================================
  // Registered Conference Details Response
  //==================================================

  RegisteredConferenceRegistrationSummary: {
    type: "object",
    properties: {
      registrationNumber: {
        type: "string",
        example: "MT-1765000000000-A1B2C3",
      },
      conferenceType: {
        type: "string",
        enum: ["Paid", "Free", "Restricted"],
        example: "Paid",
      },
      registrationStatus: {
        type: "string",
        enum: ["PendingPayment", "Confirmed", "PaymentFailed", "Cancelled"],
        example: "Confirmed",
      },
      paymentStatus: {
        type: "string",
        enum: ["NotRequired", "Pending", "Success", "Failed"],
        example: "Success",
      },
      amount: {
        type: "number",
        example: 1500,
      },
      currency: {
        type: "string",
        example: "INR",
      },
      confirmedAt: {
        type: "string",
        format: "date-time",
        nullable: true,
      },
      registeredAt: {
        type: "string",
        format: "date-time",
      },
    },
  },

  RegisteredConferenceDetailsResponse: {
    type: "object",
    properties: {
      success: {
        type: "boolean",
        example: true,
      },
      message: {
        type: "string",
        example: "Registered conference details fetched successfully.",
      },
      data: {
        type: "object",
        properties: {
          conference: {
            $ref: "#/components/schemas/Conference",
          },
          registration: {
            $ref: "#/components/schemas/RegisteredConferenceRegistrationSummary",
          },
          halls: {
            type: "array",
            description:
              "All halls belonging to this conference, including Active and Inactive halls.",
            items: {
              $ref: "#/components/schemas/Hall",
            },
          },
        },
      },
    },
  },

  //==================================================
  // Conference Registered Users Response Schemas
  //==================================================

  ConferenceRegisteredUser: {
    type: "object",
    properties: {
      userId: {
        type: "string",
        example: "672e12345678901234567890",
      },
      fullName: {
        type: "string",
        example: "Rahul Sharma",
      },
      email: {
        type: "string",
        format: "email",
        example: "rahul@example.com",
      },
      mobile: {
        type: "string",
        nullable: true,
        example: "9876543210",
      },
      registrationNumber: {
        type: "string",
        example: "MT-1765000000000-A1B2C3",
      },
      conferenceType: {
        type: "string",
        enum: ["Paid", "Free", "Restricted"],
        example: "Paid",
      },
      registrationStatus: {
        type: "string",
        enum: ["PendingPayment", "Confirmed", "PaymentFailed", "Cancelled"],
        example: "Confirmed",
      },
      paymentStatus: {
        type: "string",
        enum: ["NotRequired", "Pending", "Success", "Failed"],
        example: "Success",
      },
      registeredAt: {
        type: "string",
        format: "date-time",
        example: "2026-12-21T10:00:00.000Z",
      },
      paymentGateway: {
        type: "string",
        nullable: true,
        example: "Cashfree",
        description: "Payment gateway used for the registration.",
      },

      paymentMethod: {
        type: "string",
        nullable: true,
        example: "upi",
        description:
          "Payment group returned by Cashfree, such as upi, card, wallet or netbanking. Null when payment was not required or no successful payment has been recorded.",
      },

      cashfreeOrderId: {
        type: "string",
        nullable: true,
        example: "MT_1765000000000_a1b2c3d4",
        description:
          "Cashfree payment order ID. Null when Cashfree payment was not used.",
      },

      cashfreePaymentId: {
        type: "string",
        nullable: true,
        example: "123456789012",
        description:
          "Cashfree payment transaction ID. Null when successful Cashfree payment has not been recorded.",
      },

      amount: {
        type: "number",
        example: 1500,
        description: "Final registration amount.",
      },

      currency: {
        type: "string",
        example: "INR",
      },

      paidAt: {
        type: "string",
        format: "date-time",
        nullable: true,
        example: "2026-12-22T07:56:38.937Z",
      },
    },
  },

  ConferenceRegisteredUsersListResponse: {
    type: "object",
    properties: {
      success: {
        type: "boolean",
        example: true,
      },
      message: {
        type: "string",
        example: "Conference registered users fetched successfully.",
      },
      data: {
        type: "array",
        items: {
          $ref: "#/components/schemas/ConferenceRegisteredUser",
        },
      },
    },
  },

  ConferenceRegisteredUsersPaginatedResponse: {
    type: "object",
    properties: {
      success: {
        type: "boolean",
        example: true,
      },
      message: {
        type: "string",
        example: "Conference registered users fetched successfully.",
      },
      data: {
        type: "array",
        items: {
          $ref: "#/components/schemas/ConferenceRegisteredUser",
        },
      },
      pagination: {
        type: "object",
        properties: {
          page: {
            type: "integer",
            example: 1,
          },
          limit: {
            type: "integer",
            example: 10,
          },
          total: {
            type: "integer",
            example: 25,
          },
          totalPages: {
            type: "integer",
            example: 3,
          },
          from: {
            type: "integer",
            example: 1,
          },
          to: {
            type: "integer",
            example: 10,
          },
          hasPreviousPage: {
            type: "boolean",
            example: false,
          },
          hasNextPage: {
            type: "boolean",
            example: true,
          },
        },
      },
    },
  },

  Coupon: {
    type: "object",
    properties: {
      _id: {
        type: "string",
        example: "672c12345678901234567890",
      },

      conferenceId: {
        oneOf: [
          {
            type: "string",
            example: "672a12345678901234567890",
          },
          {
            $ref: "#/components/schemas/Conference",
          },
        ],
      },

      userId: {
        oneOf: [
          {
            type: "string",
            example: "672a12345678901234567890",
          },
          {
            $ref: "#/components/schemas/UserManagementUser",
          },
        ],
      },

      fullName: {
        type: "string",
        example: "Rahul Sharma",
      },

      email: {
        type: "string",
        format: "email",
        example: "rahul@example.com",
      },

      mobile: {
        type: "string",
        nullable: true,
        example: "9876543210",
      },

      couponCode: {
        type: "string",
        example: "A7F2C9D1",
      },

      slug: {
        type: "string",
        example: "a7f2c9d1",
        description: "Unique URL-friendly identifier for the Coupon.",
      },

      importedAt: {
        type: "string",
        format: "date-time",
      },

      couponExpiryDate: {
        type: "string",
        format: "date-time",
        nullable: true,
        example: "2027-12-31T00:00:00.000Z",
        description: "Expiry date assigned to the coupon by the Admin.",
      },

      status: {
        type: "string",
        enum: ["Unused", "Used", "Expired"],
        example: "Unused",
      },

      createdAt: {
        type: "string",
        format: "date-time",
      },

      updatedAt: {
        type: "string",
        format: "date-time",
      },
    },
  },

  CreateHallRequest: {
    type: "object",
    required: ["hallName", "streamLink", "videoThumbnail"],
    properties: {
      hallName: {
        type: "string",
        minLength: 2,
        maxLength: 100,
        example: "Main Auditorium",
      },

      streamLink: {
        type: "string",
        format: "uri",
        example: "https://example.com/live-stream",
      },

      videoThumbnail: {
        type: "string",
        format: "binary",
        description:
          "Hall video thumbnail image. JPG, JPEG, PNG or WEBP. Maximum size 5MB.",
      },

      status: {
        type: "string",
        enum: ["Active", "Inactive"],
        default: "Active",
      },
    },
  },

  UpdateHallRequest: {
    type: "object",
    minProperties: 1,
    properties: {
      hallName: {
        type: "string",
        minLength: 2,
        maxLength: 100,
        example: "Updated Main Auditorium",
      },

      streamLink: {
        type: "string",
        format: "uri",
        example: "https://example.com/new-live-stream",
      },

      videoThumbnail: {
        type: "string",
        format: "binary",
        description:
          "Optional replacement thumbnail. JPG, JPEG, PNG or WEBP. Maximum size 5MB.",
      },

      status: {
        type: "string",
        enum: ["Active", "Inactive"],
        example: "Inactive",
      },
    },
  },

  HallResponse: {
    type: "object",
    properties: {
      success: {
        type: "boolean",
        example: true,
      },
      message: {
        type: "string",
        example: "Hall fetched successfully.",
      },
      data: {
        $ref: "#/components/schemas/Hall",
      },
    },
  },

  HallsResponse: {
    type: "object",
    properties: {
      success: {
        type: "boolean",
        example: true,
      },
      message: {
        type: "string",
        example: "Halls fetched successfully.",
      },
      data: {
        type: "array",
        items: {
          $ref: "#/components/schemas/Hall",
        },
      },
    },
  },

  PaginatedHallsResponse: {
    type: "object",
    properties: {
      success: {
        type: "boolean",
        example: true,
      },
      message: {
        type: "string",
        example: "Halls fetched successfully.",
      },
      data: {
        type: "array",
        items: {
          $ref: "#/components/schemas/Hall",
        },
      },
      pagination: {
        type: "object",
        properties: {
          total: {
            type: "integer",
            example: 25,
          },
          page: {
            type: "integer",
            example: 1,
          },
          limit: {
            type: "integer",
            example: 20,
          },
          totalPages: {
            type: "integer",
            example: 2,
          },
          hasNextPage: {
            type: "boolean",
            example: true,
          },
          hasPrevPage: {
            type: "boolean",
            example: false,
          },
        },
      },
    },
  },
  CouponImportRequest: {
    type: "object",

    required: ["file", "couponExpiryDate"],

    properties: {
      file: {
        type: "string",
        format: "binary",
        description:
          "Excel (.xlsx) or CSV file containing name, email and optional mobile columns.",
      },

      couponExpiryDate: {
        type: "string",
        format: "date",
        example: "2027-12-31",
        description:
          "Expiry date selected by the Admin. This date will be assigned to every newly imported coupon. It must be provided separately from the Excel or CSV file.",
      },
    },
  },

  CouponExpiryDateUpdateRequest: {
    type: "object",

    required: ["couponExpiryDate"],

    properties: {
      couponExpiryDate: {
        type: "string",
        format: "date",
        nullable: true,
        example: "2027-12-31",
        description:
          "New coupon expiry date in YYYY-MM-DD format. Send null to remove the existing expiry date.",
      },
    },

    additionalProperties: false,
  },
  CouponResponse: {
    type: "object",

    properties: {
      success: {
        type: "boolean",
        example: true,
      },

      message: {
        type: "string",
        example: "Coupon fetched successfully.",
      },

      data: {
        $ref: "#/components/schemas/Coupon",
      },
    },
  },
  CouponsResponse: {
    type: "object",

    properties: {
      success: {
        type: "boolean",
        example: true,
      },

      message: {
        type: "string",
        example: "Coupons fetched successfully.",
      },

      data: {
        type: "array",

        items: {
          $ref: "#/components/schemas/Coupon",
        },
      },
    },
  },
  CouponImportResponse: {
    type: "object",

    properties: {
      success: {
        type: "boolean",
        example: true,
      },

      message: {
        type: "string",
        example: "Coupons imported successfully.",
      },

      data: {
        type: "object",

        properties: {
          conferenceId: {
            type: "string",
            example: "672a12345678901234567890",
          },

          importedCount: {
            type: "integer",
            example: 150,
          },

          skippedCount: {
            type: "integer",
            example: 10,
          },
        },
      },
    },
  },

  //==================================================
  // BULK COUPON EMAIL RESPONSE
  //==================================================

  BulkCouponEmailResponse: {
    type: "object",

    properties: {
      success: {
        type: "boolean",
        example: true,
      },

      message: {
        type: "string",
        example: "Bulk coupon email process completed successfully.",
      },

      data: {
        type: "object",

        properties: {
          conferenceId: {
            type: "string",
            example: "672a12345678901234567890",
          },

          conferenceName: {
            type: "string",
            example: "Annual Medical Conference 2026",
          },

          totalCoupons: {
            type: "integer",
            example: 100,
            description: "Total unused coupons fetched for this conference.",
          },

          eligibleCoupons: {
            type: "integer",
            example: 90,
            description:
              "Number of unused and non-expired coupons eligible for email delivery.",
          },

          sentCount: {
            type: "integer",
            example: 85,
          },

          failedCount: {
            type: "integer",
            example: 5,
          },

          skippedExpiredCount: {
            type: "integer",
            example: 10,
          },

          failedEmails: {
            type: "array",

            items: {
              type: "object",

              properties: {
                couponId: {
                  type: "string",
                  example: "672c12345678901234567890",
                },

                fullName: {
                  type: "string",
                  example: "Rahul Sharma",
                },

                email: {
                  type: "string",
                  format: "email",
                  example: "rahul@example.com",
                },

                couponCode: {
                  type: "string",
                  example: "A7F2C9D1",
                },

                message: {
                  type: "string",
                  example: "Failed to send coupon email.",
                },
              },
            },
          },
        },
      },
    },
  },

  //==================================================
  // SINGLE COUPON EMAIL RESPONSE
  //==================================================

  SingleCouponEmailResponse: {
    type: "object",

    properties: {
      success: {
        type: "boolean",
        example: true,
      },

      message: {
        type: "string",
        example: "Coupon email sent successfully.",
      },

      data: {
        type: "object",

        properties: {
          conferenceName: {
            type: "string",
            example: "Annual Medical Conference 2026",
          },

          couponId: {
            type: "string",
            example: "672c12345678901234567890",
          },

          couponCode: {
            type: "string",
            example: "A7F2C9D1",
          },

          fullName: {
            type: "string",
            example: "Rahul Sharma",
          },

          email: {
            type: "string",
            format: "email",
            example: "rahul@example.com",
          },
        },
      },
    },
  },

  //==================================================
  // Conference Registration Schemas
  //==================================================

  ConferenceRegistration: {
    type: "object",
    properties: {
      _id: {
        type: "string",
        example: "672d12345678901234567890",
      },
      slug: {
        type: "string",
        example: "mt-1765000000000-a1b2c3",
        description: "Unique URL identifier for the conference registration.",
      },
      conferenceId: {
        type: "object",
        properties: {
          _id: {
            type: "string",
            example: "672a12345678901234567890",
          },
          conferenceName: {
            type: "string",
            example: "Annual Medical Conference 2026",
          },
          startDateTime: {
            type: "string",
            format: "date-time",
          },
          endDateTime: {
            type: "string",
            format: "date-time",
          },
          venue: {
            type: "string",
            example: "Hyderabad International Convention Centre",
          },
          conferenceType: {
            type: "string",
            enum: ["Paid", "Free", "Restricted"],
            example: "Paid",
          },
          amount: {
            type: "number",
            example: 0,
            description:
              "Original registration fee configured for the conference. This is the conference's listed amount, even when a user registers using a coupon.",
          },
          image: {
            type: "string",
            nullable: true,
          },
          banner: {
            type: "string",
            nullable: true,
          },
        },
      },
      userId: {
        type: "object",
        properties: {
          _id: {
            type: "string",
            example: "672e12345678901234567890",
          },
          fullName: {
            type: "string",
            example: "Rahul Sharma",
          },
          email: {
            type: "string",
            format: "email",
            example: "rahul@example.com",
          },
          mobile: {
            type: "string",
            example: "9876543210",
          },
          affiliation: {
            type: "string",
            example: "Apollo Hospital",
          },
          specialityId: {
            type: "string",
            example: "672a12345678901234567890",
          },
          profileImage: {
            type: "string",
            nullable: true,
            example: null,
          },
        },
      },
      registrationNumber: {
        type: "string",
        example: "MT-1765000000000-A1B2C3",
      },
      conferenceType: {
        type: "string",
        enum: ["Paid", "Free", "Restricted"],
        example: "Paid",
      },
      registrationStatus: {
        type: "string",
        enum: ["PendingPayment", "Confirmed", "PaymentFailed", "Cancelled"],
        example: "Confirmed",
      },
      paymentStatus: {
        type: "string",
        enum: ["NotRequired", "Pending", "Success", "Failed"],
        example: "Success",
      },
      couponId: {
        type: "object",
        nullable: true,
        properties: {
          _id: {
            type: "string",
            example: "672f12345678901234567890",
          },
          couponCode: {
            type: "string",
            example: "A1B2C3D4",
          },
          couponExpiryDate: {
            type: "string",
            format: "date-time",
            nullable: true,
            example: "2026-12-31T00:00:00.000Z",
          },
          status: {
            type: "string",
            enum: ["Unused", "Used", "Expired"],
            example: "Used",
          },
        },
      },
      couponCode: {
        type: "string",
        nullable: true,
        example: "A1B2C3D4",
        description:
          "Coupon code used for registration. Null when no coupon was applied.",
      },
      amount: {
        type: "number",
        example: 0,
        description:
          "Final registration amount. Zero for Free and Restricted registrations and Paid registrations completed using a valid coupon. For normal Paid registrations, this contains the conference payment amount.",
      },
      currency: {
        type: "string",
        example: "INR",
      },
      paymentGateway: {
        type: "string",
        nullable: true,
        enum: ["Cashfree", null],
        example: "Cashfree",
      },
      cashfreeOrderId: {
        type: "string",
        nullable: true,
        example: "MT_1765000000000_a1b2c3d4",
      },
      cashfreePaymentId: {
        type: "string",
        nullable: true,
        example: "123456789012",
      },
      paymentMethod: {
        type: "string",
        nullable: true,
        example: "upi",
      },
      paidAt: {
        type: "string",
        format: "date-time",
        nullable: true,
      },
      confirmedAt: {
        type: "string",
        format: "date-time",
        nullable: true,
      },
      cancelledAt: {
        type: "string",
        format: "date-time",
        nullable: true,
      },
      adminRemarks: {
        type: "string",
        nullable: true,
        example: null,
      },
      createdAt: {
        type: "string",
        format: "date-time",
      },
      updatedAt: {
        type: "string",
        format: "date-time",
      },
    },
  },

  RegistrationSuccessResponse: {
    type: "object",
    properties: {
      success: {
        type: "boolean",
        example: true,
      },
      message: {
        type: "string",
        example: "Registration fetched successfully.",
      },
      data: {
        $ref: "#/components/schemas/ConferenceRegistration",
      },
    },
  },

  RegistrationsListResponse: {
    type: "object",
    properties: {
      success: {
        type: "boolean",
        example: true,
      },
      message: {
        type: "string",
        example: "Conference registrations fetched successfully.",
      },
      data: {
        type: "array",
        items: {
          $ref: "#/components/schemas/ConferenceRegistration",
        },
      },
    },
  },

  RegistrationsPaginatedResponse: {
    type: "object",
    properties: {
      success: {
        type: "boolean",
        example: true,
      },
      message: {
        type: "string",
        example: "Conference registrations fetched successfully.",
      },
      data: {
        type: "array",
        items: {
          $ref: "#/components/schemas/ConferenceRegistration",
        },
      },
      pagination: {
        type: "object",
        properties: {
          page: {
            type: "integer",
            example: 1,
          },
          limit: {
            type: "integer",
            example: 20,
          },
          total: {
            type: "integer",
            example: 45,
          },
          totalPages: {
            type: "integer",
            example: 3,
          },
          from: {
            type: "integer",
            example: 1,
          },
          to: {
            type: "integer",
            example: 20,
          },
          hasPreviousPage: {
            type: "boolean",
            example: false,
          },
          hasNextPage: {
            type: "boolean",
            example: true,
          },
        },
      },
    },
  },

  CouponValidationResponse: {
    type: "object",
    properties: {
      success: {
        type: "boolean",
        example: true,
      },
      message: {
        type: "string",
        example: "Coupon is valid.",
      },
      data: {
        type: "object",
        properties: {
          valid: {
            type: "boolean",
            example: true,
          },
          couponCode: {
            type: "string",
            example: "A1B2C3D4",
          },
          couponExpiryDate: {
            type: "string",
            format: "date-time",
            nullable: true,
            example: "2026-12-31T00:00:00.000Z",
            description: "Expiry date of the validated coupon.",
          },
          conferenceId: {
            type: "string",
            example: "672a12345678901234567890",
          },
          conferenceName: {
            type: "string",
            example: "Annual Medical Conference 2026",
          },
          userId: {
            type: "string",
            example: "672e12345678901234567890",
          },
        },
      },
    },
  },

  //==================================================
  // Cashfree Payment Schemas
  //==================================================

  CashfreeCreateOrderRequest: {
    type: "object",
    required: ["conferenceId"],
    properties: {
      conferenceId: {
        type: "string",
        example: "672a12345678901234567890",
        description: "MongoDB ID of the Paid conference.",
      },
    },
  },

  CashfreeOrderResponse: {
    type: "object",
    properties: {
      success: {
        type: "boolean",
        example: true,
      },
      message: {
        type: "string",
        example: "Cashfree payment order created successfully.",
      },
      data: {
        type: "object",
        properties: {
          registrationId: {
            type: "string",
            example: "672d12345678901234567890",
          },
          registrationNumber: {
            type: "string",
            example: "MT-1765000000000-A1B2C3",
          },
          slug: {
            type: "string",
            example: "mt-1765000000000-a1b2c3",
          },
          orderId: {
            type: "string",
            example: "MT_1765000000000_a1b2c3d4",
          },
          paymentSessionId: {
            type: "string",
            example: "session_xxxxxxxxxxxxxxxxx",
            description:
              "Pass this value to the Cashfree frontend checkout SDK.",
          },
          orderStatus: {
            type: "string",
            example: "ACTIVE",
          },
          amount: {
            type: "number",
            example: 1500,
          },
          currency: {
            type: "string",
            example: "INR",
          },
          paymentGateway: {
            type: "string",
            example: "Cashfree",
          },
        },
      },
    },
  },

  CashfreeVerifyPendingResponse: {
    type: "object",
    properties: {
      success: {
        type: "boolean",
        example: true,
      },
      message: {
        type: "string",
        example: "Payment is not completed yet.",
      },
      data: {
        type: "object",
        properties: {
          orderId: {
            type: "string",
            example: "MT_1765000000000_a1b2c3d4",
          },
          orderStatus: {
            type: "string",
            example: "ACTIVE",
          },
          registrationStatus: {
            type: "string",
            example: "PendingPayment",
          },
          paymentStatus: {
            type: "string",
            example: "Pending",
          },
        },
      },
    },
  },

  PaymentDetailsResponse: {
    type: "object",
    properties: {
      success: {
        type: "boolean",
        example: true,
      },
      message: {
        type: "string",
        example: "Payment details fetched successfully.",
      },
      data: {
        type: "object",
        properties: {
          registrationId: {
            type: "string",
            example: "672d12345678901234567890",
          },
          registrationNumber: {
            type: "string",
            example: "MT-1765000000000-A1B2C3",
          },
          slug: {
            type: "string",
            example: "mt-1765000000000-a1b2c3",
            description: "Unique slug of the conference registration.",
          },
          conferenceId: {
            type: "string",
            example: "672a12345678901234567890",
          },
          conferenceType: {
            type: "string",
            enum: ["Paid", "Free", "Restricted"],
            example: "Paid",
          },
          registrationStatus: {
            type: "string",
            enum: ["PendingPayment", "Confirmed", "PaymentFailed", "Cancelled"],
            example: "Confirmed",
          },
          paymentStatus: {
            type: "string",
            enum: ["NotRequired", "Pending", "Success", "Failed"],
            example: "Success",
          },
          amount: {
            type: "number",
            example: 1500,
          },
          currency: {
            type: "string",
            example: "INR",
          },
          paymentGateway: {
            type: "string",
            nullable: true,
            example: "Cashfree",
          },
          cashfreeOrderId: {
            type: "string",
            nullable: true,
            example: "MT_1765000000000_a1b2c3d4",
          },
          cashfreePaymentId: {
            type: "string",
            nullable: true,
            example: "123456789012",
          },
          paymentMethod: {
            type: "string",
            nullable: true,
            example: "upi",
          },
          paidAt: {
            type: "string",
            format: "date-time",
            nullable: true,
          },
          confirmedAt: {
            type: "string",
            format: "date-time",
            nullable: true,
          },
        },
      },
    },
  },

  ErrorResponse: {
    type: "object",
    properties: {
      success: {
        type: "boolean",
        example: false,
      },
      message: {
        type: "string",
        example: "Invalid registration ID.",
      },
      errors: {
        nullable: true,
        example: null,
      },
      data: {
        nullable: true,
        example: null,
      },
    },
  },

  //==================================================
  // Question Schemas
  //==================================================

  AskQuestionRequest: {
    type: "object",
    required: ["question"],
    additionalProperties: false,
    properties: {
      question: {
        type: "string",
        minLength: 3,
        maxLength: 2000,
        example: "Will the recorded session be available after the conference?",
      },
    },
  },

  Question: {
    type: "object",
    properties: {
      _id: {
        type: "string",
        example: "672c12345678901234567890",
      },

      slug: {
        type: "string",
        example: "question-672c12345678901234567890",
      },

      conferenceId: {
        type: "object",
        properties: {
          _id: { type: "string" },
          conferenceName: { type: "string" },
          slug: { type: "string" },
        },
      },

      hallId: {
        type: "object",
        properties: {
          _id: { type: "string" },
          hallName: { type: "string" },
          slug: { type: "string" },
        },
      },

      userId: {
        type: "object",
        properties: {
          _id: { type: "string" },
          fullName: {
            type: "string",
            example: "Rahul Sharma",
          },
        },
      },

      question: {
        type: "string",
        example: "Will the recorded session be available?",
      },

      createdAt: {
        type: "string",
        format: "date-time",
      },

      updatedAt: {
        type: "string",
        format: "date-time",
      },
    },
  },

  QuestionSuccessResponse: {
    type: "object",
    properties: {
      success: {
        type: "boolean",
        example: true,
      },
      message: {
        type: "string",
        example: "Question submitted successfully.",
      },
      data: {
        $ref: "#/components/schemas/Question",
      },
    },
  },

  QuestionListResponse: {
    type: "object",
    properties: {
      success: {
        type: "boolean",
        example: true,
      },
      message: {
        type: "string",
      },
      data: {
        type: "array",
        items: {
          $ref: "#/components/schemas/Question",
        },
      },
      pagination: {
        type: "object",
        properties: {
          page: { type: "integer" },
          limit: { type: "integer" },
          total: { type: "integer" },
          totalPages: { type: "integer" },
          from: { type: "integer" },
          to: { type: "integer" },
          hasPreviousPage: { type: "boolean" },
          hasNextPage: { type: "boolean" },
        },
      },
    },
  },
};

export default schemas;
