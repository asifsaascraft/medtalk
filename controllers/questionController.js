
import mongoose from "mongoose";

import Question from "../models/Question.js";
import Conference from "../models/Conference.js";
import Hall from "../models/Hall.js";
import ConferenceRegistration from "../models/ConferenceRegistration.js";

import asyncHandler from "../utils/asyncHandler.js";
import { successResponse, errorResponse } from "../utils/response.js";
import { getPagination, buildPaginationMeta } from "../utils/pagination.js";
import buildSearchQuery from "../utils/search.js";
import buildSortQuery from "../utils/sort.js";

//==================================================
// Constants and Helpers
//==================================================

const QUESTION_SEARCH_FIELDS = ["question"];
const QUESTION_SORT_FIELDS = ["createdAt", "updatedAt"];

const isValidObjectId = (value) =>
  mongoose.Types.ObjectId.isValid(value);

const isValidSlug = (value) =>
  typeof value === "string" &&
  /^[a-z0-9]+(?:-[a-z0-9]+)*$/i.test(value.trim());

const sendParentError = (res, result) =>
  errorResponse(res, {
    statusCode: result.statusCode || 400,
    message: result.error,
  });

const getQuestionQueryOptions = (req) => ({
  search: buildSearchQuery(req, QUESTION_SEARCH_FIELDS),
  sort: buildSortQuery(req, QUESTION_SORT_FIELDS, "createdAt"),
});

// Populate user fullName in every GET response.
// Do not expose email or mobile.
const populateQuestion = (query) =>
  query
    .populate("conferenceId", "conferenceName slug")
    .populate("hallId", "hallName slug")
    .populate("userId", "fullName");

//==================================================
// Resolve Conference
// Supports ID and Slug
//==================================================

const resolveConference = async (req, { activeOnly = false } = {}) => {
  const { conferenceId, conferenceSlug } = req.params;

  let conferenceQuery;

  if (conferenceId !== undefined) {
    if (!isValidObjectId(conferenceId)) {
      return {
        error: "Invalid conference ID.",
        statusCode: 400,
      };
    }

    conferenceQuery = { _id: conferenceId };
  } else if (conferenceSlug !== undefined) {
    const normalizedSlug = conferenceSlug.trim().toLowerCase();

    if (!isValidSlug(normalizedSlug)) {
      return {
        error: "Invalid conference slug.",
        statusCode: 400,
      };
    }

    conferenceQuery = { slug: normalizedSlug };
  } else {
    return {
      error: "Conference identifier is required.",
      statusCode: 400,
    };
  }

  if (activeOnly) {
    conferenceQuery.status = "Active";
  }

  const conference = await Conference.findOne(conferenceQuery).select(
    "_id conferenceName slug status conferenceType startDateTime endDateTime",
  );

  if (!conference) {
    return {
      error: "Conference not found.",
      statusCode: 404,
    };
  }

  return { conference };
};

//==================================================
// Resolve Conference + Hall
// Supports ID and Slug
//==================================================

const resolveConferenceAndHall = async (
  req,
  { activeOnly = false } = {},
) => {
  const conferenceResult = await resolveConference(req, {
    activeOnly,
  });

  if (conferenceResult.error) {
    return conferenceResult;
  }

  const { conference } = conferenceResult;
  const { hallId, hallSlug } = req.params;

  let hallQuery;

  if (hallId !== undefined) {
    if (!isValidObjectId(hallId)) {
      return {
        error: "Invalid hall ID.",
        statusCode: 400,
      };
    }

    hallQuery = { _id: hallId };
  } else if (hallSlug !== undefined) {
    const normalizedSlug = hallSlug.trim().toLowerCase();

    if (!isValidSlug(normalizedSlug)) {
      return {
        error: "Invalid hall slug.",
        statusCode: 400,
      };
    }

    hallQuery = { slug: normalizedSlug };
  } else {
    return {
      error: "Hall identifier is required.",
      statusCode: 400,
    };
  }

  const hall = await Hall.findOne({
    ...hallQuery,
    conferenceId: conference._id,
    ...(activeOnly ? { status: "Active" } : {}),
  }).select("_id conferenceId hallName slug status");

  if (!hall) {
    return {
      error: "Hall not found in the specified conference.",
      statusCode: 404,
    };
  }

  return { conference, hall };
};

//==================================================
// Dynamic Conference Live Status
//==================================================

const isConferenceLive = (conference) => {
  const now = Date.now();

  const startTime = new Date(
    conference.startDateTime,
  ).getTime();

  const endTime = new Date(
    conference.endDateTime,
  ).getTime();

  if (
    !Number.isFinite(startTime) ||
    !Number.isFinite(endTime) ||
    startTime > endTime
  ) {
    return false;
  }

  return now >= startTime && now <= endTime;
};

//==================================================
// Common Question List
//==================================================

const getQuestionList = async ({
  req,
  query,
  message,
  res,
}) => {
  const { page, limit, skip } = getPagination(req);

  const { search, sort } = getQuestionQueryOptions(req);

  const finalQuery = {
    ...query,
    ...search,
  };

  const [questions, total] = await Promise.all([
    populateQuestion(
      Question.find(finalQuery)
        .sort(sort)
        .skip(skip)
        .limit(limit),
    ),

    Question.countDocuments(finalQuery),
  ]);

  return successResponse(res, {
    message,
    data: questions,
    pagination: buildPaginationMeta(total, page, limit),
  });
};

//==================================================
// USER: Submit Question
// POST ID and Slug
//==================================================

export const createQuestion = asyncHandler(async (req, res) => {
  // Only one field is allowed in request body.
  const bodyKeys = Object.keys(req.body || {});

  if (bodyKeys.length !== 1 || bodyKeys[0] !== "question") {
    return errorResponse(res, {
      statusCode: 400,
      message:
        'Request body must contain only the "question" field.',
    });
  }

  const { question } = req.body;

  if (typeof question !== "string" || !question.trim()) {
    return errorResponse(res, {
      statusCode: 400,
      message: "Question is required.",
    });
  }

  const normalizedQuestion = question.trim();

  if (
    normalizedQuestion.length < 3 ||
    normalizedQuestion.length > 2000
  ) {
    return errorResponse(res, {
      statusCode: 400,
      message:
        "Question must contain between 3 and 2000 characters.",
    });
  }

  // Conference and hall must be Active.
  const context = await resolveConferenceAndHall(req, {
    activeOnly: true,
  });

  if (context.error) {
    return sendParentError(res, context);
  }

  // Conference must be dynamically Live.
  if (!isConferenceLive(context.conference)) {
    return errorResponse(res, {
      statusCode: 403,
      message:
        "You can ask a question only while the conference is Live.",
    });
  }

  // User must have confirmed registration.
  // Paid conference additionally requires successful payment.
  const registration = await ConferenceRegistration.findOne({
    conferenceId: context.conference._id,
    userId: req.user._id,
    registrationStatus: "Confirmed",
    $or: [
      {
        conferenceType: {
          $in: ["Free", "Restricted"],
        },
      },
      {
        conferenceType: "Paid",
        paymentStatus: "Success",
      },
    ],
  }).select("_id");

  if (!registration) {
    return errorResponse(res, {
      statusCode: 403,
      message:
        "You must have a confirmed registration for this conference before asking a question.",
    });
  }

  const createdQuestion = await Question.create({
    conferenceId: context.conference._id,
    hallId: context.hall._id,
    userId: req.user._id,
    question: normalizedQuestion,
  });

  const result = await populateQuestion(
    Question.findById(createdQuestion._id),
  );

  return successResponse(res, {
    statusCode: 201,
    message: "Question submitted successfully.",
    data: result,
  });
});

//==================================================
// USER: Get My Questions
// Conference + Hall
//==================================================

export const getMyQuestions = asyncHandler(async (req, res) => {
  const context = await resolveConferenceAndHall(req);

  if (context.error) {
    return sendParentError(res, context);
  }

  return getQuestionList({
    req,
    res,
    query: {
      conferenceId: context.conference._id,
      hallId: context.hall._id,
      userId: req.user._id,
    },
    message: "Your questions fetched successfully.",
  });
});

//==================================================
// PUBLIC: Conference-Wise Questions
// All halls of one conference
//==================================================

export const getPublicConferenceQuestions = asyncHandler(
  async (req, res) => {
    const context = await resolveConference(req);

    if (context.error) {
      return sendParentError(res, context);
    }

    return getQuestionList({
      req,
      res,
      query: {
        conferenceId: context.conference._id,
      },
      message: "Conference questions fetched successfully.",
    });
  },
);

//==================================================
// PUBLIC: Conference + Hall-Wise Questions
//==================================================

export const getPublicConferenceHallQuestions = asyncHandler(
  async (req, res) => {
    const context = await resolveConferenceAndHall(req);

    if (context.error) {
      return sendParentError(res, context);
    }

    return getQuestionList({
      req,
      res,
      query: {
        conferenceId: context.conference._id,
        hallId: context.hall._id,
      },
      message: "Conference hall questions fetched successfully.",
    });
  },
);

//==================================================
// ADMIN: Conference-Wise Questions
// All halls of one conference
//==================================================

export const getAdminConferenceQuestions = asyncHandler(
  async (req, res) => {
    const context = await resolveConference(req);

    if (context.error) {
      return sendParentError(res, context);
    }

    return getQuestionList({
      req,
      res,
      query: {
        conferenceId: context.conference._id,
      },
      message: "Conference questions fetched successfully.",
    });
  },
);

//==================================================
// ADMIN: Conference + Hall-Wise Questions
//==================================================

export const getAdminConferenceHallQuestions = asyncHandler(
  async (req, res) => {
    const context = await resolveConferenceAndHall(req);

    if (context.error) {
      return sendParentError(res, context);
    }

    return getQuestionList({
      req,
      res,
      query: {
        conferenceId: context.conference._id,
        hallId: context.hall._id,
      },
      message: "Conference hall questions fetched successfully.",
    });
  },
);
