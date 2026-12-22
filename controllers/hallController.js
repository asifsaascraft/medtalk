import mongoose from "mongoose";

import Hall from "../models/Hall.js";
import Conference from "../models/Conference.js";

import {
  deleteHallThumbnailByUrl,
} from "../middlewares/uploadHallThumbnail.js";

import asyncHandler from "../utils/asyncHandler.js";

import {
  successResponse,
  errorResponse,
} from "../utils/response.js";

import buildSearchQuery from "../utils/search.js";
import buildSortQuery from "../utils/sort.js";
import buildFiltersQuery from "../utils/filters.js";

import {
  getPagination,
  buildPaginationMeta,
} from "../utils/pagination.js";

import {
  getCache,
  setCache,
  deleteCacheByPattern,
} from "../utils/redisCache.js";

//==================================================
// Constants
//==================================================

const HALL_SEARCH_FIELDS = ["hallName"];

const HALL_FILTER_FIELDS = ["status"];

const HALL_SORT_FIELDS = [
  "hallName",
  "status",
  "createdAt",
  "updatedAt",
];

const HALL_SELECT_FIELDS =
  "conferenceId hallName slug streamLink videoThumbnail status createdAt updatedAt";

//==================================================
// Helper: Validate ObjectId
//==================================================

const isValidObjectId = (id) =>
  mongoose.Types.ObjectId.isValid(id);

//==================================================
// Helper: Generate Hall Slug
//==================================================

const slugify = (value) => {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
};

const generateUniqueHallSlug = async (
  hallName,
  conferenceId,
  excludeId = null,
) => {
  const baseSlug = slugify(hallName);

  if (!baseSlug) {
    throw new Error("Unable to generate hall slug.");
  }

  let slug = baseSlug;
  let counter = 2;

  while (true) {
    const query = {
      conferenceId,
      slug,
    };

    if (excludeId) {
      query._id = { $ne: excludeId };
    }

    const existingHall = await Hall.exists(query);

    if (!existingHall) {
      return slug;
    }

    slug = `${baseSlug}-${counter}`;
    counter += 1;
  }
};

const isValidSlug = (slug) => {
  return (
    typeof slug === "string" &&
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)
  );
};

//==================================================
// Helper: Validate Conference
//==================================================

const findConference = async (conferenceId) => {
  if (!isValidObjectId(conferenceId)) {
    return null;
  }

  return Conference.findById(conferenceId).select(
    "_id conferenceName",
  );
};

//==================================================
// Helper: Clear Hall Cache
//==================================================

const clearHallCache = async (conferenceId) => {
  await Promise.all([
    deleteCacheByPattern(`halls:${conferenceId}:*`),
    deleteCacheByPattern(`hall:${conferenceId}:*`),
  ]);
};

//==================================================
// Helper: Build Hall Query
//==================================================

const buildHallQuery = (req, extraQuery = {}) => {
  const searchQuery = buildSearchQuery(
    req,
    HALL_SEARCH_FIELDS,
  );

  const filtersQuery = buildFiltersQuery(
    req,
    HALL_FILTER_FIELDS,
  );

  return {
    ...filtersQuery,
    ...searchQuery,
    conferenceId: req.params.conferenceId,
    ...extraQuery,
  };
};

//==================================================
// Helper: Populate Conference
//==================================================

const populateConference = (query) => {
  return query.populate(
    "conferenceId",
    "conferenceName startDateTime endDateTime venue",
  );
};

//==================================================
// CREATE HALL
// POST /api/conferences/:conferenceId/halls
//==================================================

export const createHall = asyncHandler(async (req, res) => {
  const { conferenceId } = req.params;

  const {
    hallName,
    streamLink,
    status,
  } = req.body || {};

  const videoThumbnail = req.videoThumbnailUrl;

  if (!isValidObjectId(conferenceId)) {
    return errorResponse(res, {
      statusCode: 400,
      message: "Invalid conference ID.",
    });
  }

  const conference = await findConference(conferenceId);

  if (!conference) {
    return errorResponse(res, {
      statusCode: 404,
      message: "Conference not found.",
    });
  }

  if (
    typeof hallName !== "string" ||
    !hallName.trim() ||
    typeof streamLink !== "string" ||
    !streamLink.trim() ||
    typeof videoThumbnail !== "string" ||
    !videoThumbnail.trim()
  ) {
    return errorResponse(res, {
      statusCode: 400,
      message:
        "Hall name, stream link and video thumbnail are required.",
    });
  }

  if (
    status !== undefined &&
    !["Active", "Inactive"].includes(status)
  ) {
    return errorResponse(res, {
      statusCode: 400,
      message: "Status must be Active or Inactive.",
    });
  }

  const trimmedHallName = hallName.trim();

  const existingHall = await Hall.findOne({
    conferenceId,
    hallName: trimmedHallName,
  });

  if (existingHall) {
    return errorResponse(res, {
      statusCode: 409,
      message:
        "A hall with this name already exists in this conference.",
    });
  }

  const slug = await generateUniqueHallSlug(
    trimmedHallName,
    conferenceId,
  );

  let hall;

  try {
    hall = await Hall.create({
      conferenceId,
      hallName: trimmedHallName,
      slug,
      streamLink: streamLink.trim(),
      videoThumbnail: videoThumbnail.trim(),
      status: status || "Active",
    });
  } catch (error) {
    if (error.code === 11000) {
      return errorResponse(res, {
        statusCode: 409,
        message:
          "A hall with this name or slug already exists in this conference.",
      });
    }

    throw error;
  }

  await populateConference(hall);

  await clearHallCache(conferenceId);

  return successResponse(res, {
    statusCode: 201,
    message: "Hall created successfully.",
    data: hall,
  });
});

//==================================================
// GET ALL HALLS WITH PAGINATION
//==================================================

export const getHalls = asyncHandler(async (req, res) => {
  const { conferenceId } = req.params;

  if (!isValidObjectId(conferenceId)) {
    return errorResponse(res, {
      statusCode: 400,
      message: "Invalid conference ID.",
    });
  }

  const conference = await findConference(conferenceId);

  if (!conference) {
    return errorResponse(res, {
      statusCode: 404,
      message: "Conference not found.",
    });
  }

  const { page, limit, skip } = getPagination(req);

  const query = buildHallQuery(req);

  const sort = buildSortQuery(
    req,
    HALL_SORT_FIELDS,
    "createdAt",
  );

  const cacheKey =
    `halls:${conferenceId}:admin:${JSON.stringify({
      query,
      sort,
      page,
      limit,
    })}`;

  const cachedData = await getCache(cacheKey);

  if (cachedData) {
    return successResponse(res, {
      message: "Halls fetched successfully (from cache).",
      data: cachedData.data,
      pagination: cachedData.pagination,
    });
  }

  const [halls, total] = await Promise.all([
    populateConference(
      Hall.find(query)
        .select(HALL_SELECT_FIELDS)
        .sort(sort)
        .skip(skip)
        .limit(limit),
    ),

    Hall.countDocuments(query),
  ]);

  const pagination = buildPaginationMeta(
    total,
    page,
    limit,
  );

  const responseData = {
    data: halls,
    pagination,
  };

  await setCache(cacheKey, responseData, 3600);

  return successResponse(res, {
    message: "Halls fetched successfully.",
    data: halls,
    pagination,
  });
});

//==================================================
// GET ACTIVE HALLS WITH PAGINATION
//==================================================

export const getActiveHalls = asyncHandler(async (req, res) => {
  const { conferenceId } = req.params;

  if (!isValidObjectId(conferenceId)) {
    return errorResponse(res, {
      statusCode: 400,
      message: "Invalid conference ID.",
    });
  }

  const conference = await findConference(conferenceId);

  if (!conference) {
    return errorResponse(res, {
      statusCode: 404,
      message: "Conference not found.",
    });
  }

  const { page, limit, skip } = getPagination(req);

  const query = buildHallQuery(req, {
    status: "Active",
  });

  const sort = buildSortQuery(
    req,
    HALL_SORT_FIELDS,
    "createdAt",
  );

  const cacheKey =
    `halls:${conferenceId}:active:${JSON.stringify({
      query,
      sort,
      page,
      limit,
    })}`;

  const cachedData = await getCache(cacheKey);

  if (cachedData) {
    return successResponse(res, {
      message:
        "Active halls fetched successfully (from cache).",
      data: cachedData.data,
      pagination: cachedData.pagination,
    });
  }

  const [halls, total] = await Promise.all([
    populateConference(
      Hall.find(query)
        .select(HALL_SELECT_FIELDS)
        .sort(sort)
        .skip(skip)
        .limit(limit),
    ),

    Hall.countDocuments(query),
  ]);

  const pagination = buildPaginationMeta(
    total,
    page,
    limit,
  );

  const responseData = {
    data: halls,
    pagination,
  };

  await setCache(cacheKey, responseData, 3600);

  return successResponse(res, {
    message: "Active halls fetched successfully.",
    data: halls,
    pagination,
  });
});

//==================================================
// GET ALL ACTIVE HALLS WITHOUT PAGINATION
//==================================================

export const getAllActiveHalls = asyncHandler(
  async (req, res) => {
    const { conferenceId } = req.params;

    if (!isValidObjectId(conferenceId)) {
      return errorResponse(res, {
        statusCode: 400,
        message: "Invalid conference ID.",
      });
    }

    const conference = await findConference(conferenceId);

    if (!conference) {
      return errorResponse(res, {
        statusCode: 404,
        message: "Conference not found.",
      });
    }

    const query = buildHallQuery(req, {
      status: "Active",
    });

    const sort = buildSortQuery(
      req,
      HALL_SORT_FIELDS,
      "hallName",
    );

    const cacheKey =
      `halls:${conferenceId}:active:all:${JSON.stringify({
        query,
        sort,
      })}`;

    const cachedData = await getCache(cacheKey);

    if (cachedData) {
      return successResponse(res, {
        message:
          "Active halls fetched successfully (from cache).",
        data: cachedData,
      });
    }

    const halls = await populateConference(
      Hall.find(query)
        .select(HALL_SELECT_FIELDS)
        .sort(sort),
    );

    await setCache(cacheKey, halls, 3600);

    return successResponse(res, {
      message: "Active halls fetched successfully.",
      data: halls,
    });
  },
);

//==================================================
// GET HALL BY ID
//==================================================

export const getHallById = asyncHandler(async (req, res) => {
  const { conferenceId, hallId } = req.params;

  if (
    !isValidObjectId(conferenceId) ||
    !isValidObjectId(hallId)
  ) {
    return errorResponse(res, {
      statusCode: 400,
      message: "Invalid conference ID or hall ID.",
    });
  }

  const conference = await findConference(conferenceId);

  if (!conference) {
    return errorResponse(res, {
      statusCode: 404,
      message: "Conference not found.",
    });
  }

  const cacheKey = `hall:${conferenceId}:${hallId}`;

  const cachedData = await getCache(cacheKey);

  if (cachedData) {
    return successResponse(res, {
      message: "Hall fetched successfully (from cache).",
      data: cachedData,
    });
  }

  const hall = await populateConference(
    Hall.findOne({
      _id: hallId,
      conferenceId,
    }).select(HALL_SELECT_FIELDS),
  );

  if (!hall) {
    return errorResponse(res, {
      statusCode: 404,
      message: "Hall not found in this conference.",
    });
  }

  await setCache(cacheKey, hall, 3600);

  return successResponse(res, {
    message: "Hall fetched successfully.",
    data: hall,
  });
});

//==================================================
// GET HALL BY SLUG
//==================================================

export const getHallBySlug = asyncHandler(async (req, res) => {
  const { conferenceId } = req.params;

  const slug = req.params.slug?.trim().toLowerCase();

  if (!isValidObjectId(conferenceId)) {
    return errorResponse(res, {
      statusCode: 400,
      message: "Invalid conference ID.",
    });
  }

  if (!isValidSlug(slug)) {
    return errorResponse(res, {
      statusCode: 400,
      message: "Invalid hall slug.",
    });
  }

  const conference = await findConference(conferenceId);

  if (!conference) {
    return errorResponse(res, {
      statusCode: 404,
      message: "Conference not found.",
    });
  }

  const cacheKey = `hall:${conferenceId}:slug:${slug}`;

  const cachedData = await getCache(cacheKey);

  if (cachedData) {
    return successResponse(res, {
      message: "Hall fetched successfully (from cache).",
      data: cachedData,
    });
  }

  const hall = await populateConference(
    Hall.findOne({
      conferenceId,
      slug,
    }).select(HALL_SELECT_FIELDS),
  );

  if (!hall) {
    return errorResponse(res, {
      statusCode: 404,
      message: "Hall not found in this conference.",
    });
  }

  await setCache(cacheKey, hall, 3600);

  return successResponse(res, {
    message: "Hall fetched successfully.",
    data: hall,
  });
});

//==================================================
// UPDATE HALL
//==================================================

export const updateHall = asyncHandler(async (req, res) => {
  const { conferenceId, hallId, slug } = req.params;

  const normalizedSlug =
    typeof slug === "string"
      ? slug.trim().toLowerCase()
      : null;

  const hallLookup = normalizedSlug
    ? { slug: normalizedSlug }
    : { _id: hallId };

  const {
    hallName,
    streamLink,
    status,
  } = req.body || {};

  const videoThumbnail = req.videoThumbnailUrl;

  if (
    !isValidObjectId(conferenceId) ||
    (
      normalizedSlug
        ? !isValidSlug(normalizedSlug)
        : !isValidObjectId(hallId)
    )
  ) {
    return errorResponse(res, {
      statusCode: 400,
      message: "Invalid conference ID or hall identifier.",
    });
  }

  const conference = await findConference(conferenceId);

  if (!conference) {
    return errorResponse(res, {
      statusCode: 404,
      message: "Conference not found.",
    });
  }

  const hall = await Hall.findOne({
    conferenceId,
    ...hallLookup,
  });

  if (!hall) {
    return errorResponse(res, {
      statusCode: 404,
      message: "Hall not found in this conference.",
    });
  }

  // Validate at least one field.
  if (
    hallName === undefined &&
    streamLink === undefined &&
    status === undefined &&
    videoThumbnail === undefined
  ) {
    return errorResponse(res, {
      statusCode: 400,
      message: "Please provide at least one field to update.",
    });
  }

  if (
    hallName !== undefined &&
    (
      typeof hallName !== "string" ||
      !hallName.trim()
    )
  ) {
    return errorResponse(res, {
      statusCode: 400,
      message: "Hall name cannot be empty.",
    });
  }

  if (
    streamLink !== undefined &&
    (
      typeof streamLink !== "string" ||
      !streamLink.trim()
    )
  ) {
    return errorResponse(res, {
      statusCode: 400,
      message: "Stream link cannot be empty.",
    });
  }

  if (
    status !== undefined &&
    !["Active", "Inactive"].includes(status)
  ) {
    return errorResponse(res, {
      statusCode: 400,
      message: "Status must be Active or Inactive.",
    });
  }

  const nextHallName =
    hallName !== undefined
      ? hallName.trim()
      : hall.hallName;

  // Check duplicate name inside this Conference.
  if (nextHallName !== hall.hallName) {
    const existingHall = await Hall.findOne({
      _id: { $ne: hall._id },
      conferenceId,
      hallName: nextHallName,
    });

    if (existingHall) {
      return errorResponse(res, {
        statusCode: 409,
        message:
          "A hall with this name already exists in this conference.",
      });
    }
  }

  if (hallName !== undefined) {
    hall.hallName = nextHallName;
  }

  if (streamLink !== undefined) {
    hall.streamLink = streamLink.trim();
  }

  if (status !== undefined) {
    hall.status = status;
  }

  const previousThumbnail = hall.videoThumbnail;

  if (videoThumbnail !== undefined) {
    hall.videoThumbnail = videoThumbnail;
  }

  await hall.save();

  // Delete old thumbnail only after the new Hall data is saved.
  if (
    videoThumbnail !== undefined &&
    previousThumbnail !== videoThumbnail
  ) {
    await deleteHallThumbnailByUrl(previousThumbnail);
  }

  await populateConference(hall);

  await clearHallCache(conferenceId);

  return successResponse(res, {
    message: "Hall updated successfully.",
    data: hall,
  });
});

//==================================================
// DELETE HALL
//==================================================

export const deleteHall = asyncHandler(async (req, res) => {
  const { conferenceId, hallId, slug } = req.params;

  const normalizedSlug =
    typeof slug === "string"
      ? slug.trim().toLowerCase()
      : null;

  const hallLookup = normalizedSlug
    ? { slug: normalizedSlug }
    : { _id: hallId };

  if (
    !isValidObjectId(conferenceId) ||
    (
      normalizedSlug
        ? !isValidSlug(normalizedSlug)
        : !isValidObjectId(hallId)
    )
  ) {
    return errorResponse(res, {
      statusCode: 400,
      message: "Invalid conference ID or hall identifier.",
    });
  }

  const conference = await findConference(conferenceId);

  if (!conference) {
    return errorResponse(res, {
      statusCode: 404,
      message: "Conference not found.",
    });
  }

  const hall = await Hall.findOne({
    conferenceId,
    ...hallLookup,
  });

  if (!hall) {
    return errorResponse(res, {
      statusCode: 404,
      message: "Hall not found in this conference.",
    });
  }

  await hall.deleteOne();

  // Delete thumbnail from S3.
  await deleteHallThumbnailByUrl(hall.videoThumbnail);

  await clearHallCache(conferenceId);

  return successResponse(res, {
    message: "Hall deleted successfully.",
  });
});