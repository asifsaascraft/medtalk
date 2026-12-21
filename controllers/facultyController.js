import mongoose from "mongoose";

import Faculty from "../models/Faculty.js";
import Speciality from "../models/Speciality.js";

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
// Helper: Clear Faculty Cache
//==================================================

const clearFacultyCache = async () => {
  await deleteCacheByPattern("faculties:*");
  await deleteCacheByPattern("faculty:*");
};

//==================================================
// Helper: Validate Speciality
//==================================================

const validateSpeciality = async (specialityId) => {
  if (!mongoose.Types.ObjectId.isValid(specialityId)) {
    return false;
  }

  const speciality = await Speciality.findById(specialityId);

  return !!speciality;
};

//==================================================
// Helper: Slugify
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

//==================================================
// Helper: Generate Unique Faculty Slug
//==================================================

const generateUniqueFacultySlug = async (
  fullName,
  excludeId = null,
) => {
  const baseSlug = slugify(fullName);

  if (!baseSlug) {
    throw new Error("Unable to generate faculty slug.");
  }

  let slug = baseSlug;
  let counter = 2;

  while (true) {
    const query = { slug };

    if (excludeId) {
      query._id = { $ne: excludeId };
    }

    const existingFaculty = await Faculty.exists(query);

    if (!existingFaculty) {
      return slug;
    }

    slug = `${baseSlug}-${counter}`;
    counter += 1;
  }
};

//==================================================
// Helper: Validate Slug
//==================================================

const isValidSlug = (slug) => {
  return (
    typeof slug === "string" &&
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)
  );
};

//==================================================
// Create Faculty (Admin Only)
//==================================================

export const createFaculty = asyncHandler(async (req, res) => {
  const {
    fullName,
    email,
    mobile,
    affiliation,
    specialityId,
  } = req.body || {};

  // Validate Required Fields

  if (
    typeof fullName !== "string" ||
    !fullName.trim() ||
    typeof email !== "string" ||
    !email.trim() ||
    typeof mobile !== "string" ||
    !mobile.trim() ||
    typeof affiliation !== "string" ||
    !affiliation.trim() ||
    !specialityId
  ) {
    return errorResponse(res, {
      statusCode: 400,
      message: "All faculty fields are required.",
    });
  }

  const trimmedFullName = fullName.trim();
  const trimmedEmail = email.trim().toLowerCase();
  const trimmedMobile = mobile.trim();
  const trimmedAffiliation = affiliation.trim();

  // Validate Speciality ID and Existence

  const isValidSpeciality = await validateSpeciality(specialityId);

  if (!isValidSpeciality) {
    return errorResponse(res, {
      statusCode: 400,
      message: "Invalid or non-existing speciality.",
    });
  }

  // Check Duplicate Email or Mobile

  const existingFaculty = await Faculty.findOne({
    $or: [
      { email: trimmedEmail },
      { mobile: trimmedMobile },
    ],
  });

  if (existingFaculty) {
    return errorResponse(res, {
      statusCode: 409,
      message:
        "Faculty with this email or mobile number already exists.",
    });
  }

  // Generate Unique Slug

  const slug = await generateUniqueFacultySlug(trimmedFullName);

  // Create Faculty

  let faculty;

  try {
    faculty = await Faculty.create({
      fullName: trimmedFullName,
      slug,
      email: trimmedEmail,
      mobile: trimmedMobile,
      affiliation: trimmedAffiliation,
      specialityId,
    });
  } catch (error) {
    if (error.code === 11000) {
      return errorResponse(res, {
        statusCode: 409,
        message:
          "Faculty with this email, mobile or slug already exists.",
      });
    }

    throw error;
  }

  // Populate Speciality

  await faculty.populate("specialityId", "specialityName");

  // Clear Redis Cache

  await clearFacultyCache();

  return successResponse(res, {
    statusCode: 201,
    message: "Faculty created successfully.",
    data: faculty,
  });
});

//==================================================
// Get All Faculties (Admin Only)
// Pagination, Search, Filters, Sorting and Redis
//==================================================

export const getFaculties = asyncHandler(async (req, res) => {
  // Pagination

  const { page, limit, skip } = getPagination(req);

  // Search

  const searchQuery = buildSearchQuery(req, [
    "fullName",
    "slug",
    "email",
    "mobile",
    "affiliation",
  ]);

  // Filters

  const filtersQuery = buildFiltersQuery(req, [
    "specialityId",
  ]);

  // Final Query

  const query = {
    ...searchQuery,
    ...filtersQuery,
  };

  // Sorting

  const sort = buildSortQuery(
    req,
    ["fullName", "email", "createdAt", "updatedAt"],
    "createdAt",
  );

  // Redis Cache Key

  const cacheKey = `faculties:list:${JSON.stringify({
    query,
    sort,
    page,
    limit,
  })}`;

  // Check Redis Cache

  const cachedData = await getCache(cacheKey);

  if (cachedData) {
    return successResponse(res, {
      message: "Faculties fetched successfully (from cache).",
      data: cachedData.data,
      pagination: cachedData.pagination,
    });
  }

  // Total Faculties

  const total = await Faculty.countDocuments(query);

  // Fetch Faculties

  const faculties = await Faculty.find(query)
    .populate("specialityId", "specialityName")
    .sort(sort)
    .skip(skip)
    .limit(limit);

  // Pagination Metadata

  const pagination = buildPaginationMeta(
    total,
    page,
    limit,
  );

  // Prepare Response Data

  const responseData = {
    data: faculties,
    pagination,
  };

  // Save Redis Cache

  await setCache(cacheKey, responseData, 3600);

  return successResponse(res, {
    message: "Faculties fetched successfully.",
    data: faculties,
    pagination,
  });
});

//==================================================
// Internal Helper: Get Faculty By Identifier
//==================================================

const getFacultyByIdentifier = async (
  req,
  res,
  identifierType,
) => {
  const { id, slug } = req.params;

  let query;
  let cacheIdentifier;

  if (identifierType === "id") {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return errorResponse(res, {
        statusCode: 400,
        message: "Invalid faculty ID.",
      });
    }

    query = { _id: id };
    cacheIdentifier = id;
  } else {
    const normalizedSlug = slug?.trim().toLowerCase();

    if (!isValidSlug(normalizedSlug)) {
      return errorResponse(res, {
        statusCode: 400,
        message: "Invalid faculty slug.",
      });
    }

    query = { slug: normalizedSlug };
    cacheIdentifier = `slug:${normalizedSlug}`;
  }

  // Redis Cache Key

  const cacheKey = `faculty:${cacheIdentifier}`;

  // Check Redis Cache

  const cachedData = await getCache(cacheKey);

  if (cachedData) {
    return successResponse(res, {
      message: "Faculty fetched successfully (from cache).",
      data: cachedData,
    });
  }

  // MongoDB

  const faculty = await Faculty.findOne(query).populate(
    "specialityId",
    "specialityName",
  );

  if (!faculty) {
    return errorResponse(res, {
      statusCode: 404,
      message: "Faculty not found.",
    });
  }

  // Save Redis Cache

  await setCache(cacheKey, faculty, 3600);

  return successResponse(res, {
    message: "Faculty fetched successfully.",
    data: faculty,
  });
};

//==================================================
// Get Faculty By ID (Admin Only)
//==================================================

export const getFacultyById = asyncHandler(async (req, res) => {
  return getFacultyByIdentifier(req, res, "id");
});

//==================================================
// Get Faculty By Slug (Admin Only)
//==================================================

export const getFacultyBySlug = asyncHandler(async (req, res) => {
  return getFacultyByIdentifier(req, res, "slug");
});

//==================================================
// Update Faculty (Admin Only)
// Supports ID and Slug
//==================================================

export const updateFaculty = asyncHandler(async (req, res) => {
  const { id, slug } = req.params;

  const {
    fullName,
    email,
    mobile,
    affiliation,
    specialityId,
  } = req.body || {};

  let facultyLookup;

  if (slug !== undefined) {
    const normalizedSlug = slug.trim().toLowerCase();

    if (!isValidSlug(normalizedSlug)) {
      return errorResponse(res, {
        statusCode: 400,
        message: "Invalid faculty slug.",
      });
    }

    facultyLookup = { slug: normalizedSlug };
  } else {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return errorResponse(res, {
        statusCode: 400,
        message: "Invalid faculty ID.",
      });
    }

    facultyLookup = { _id: id };
  }

  // Validate Required Fields

  if (
    typeof fullName !== "string" ||
    !fullName.trim() ||
    typeof email !== "string" ||
    !email.trim() ||
    typeof mobile !== "string" ||
    !mobile.trim() ||
    typeof affiliation !== "string" ||
    !affiliation.trim() ||
    !specialityId
  ) {
    return errorResponse(res, {
      statusCode: 400,
      message: "All faculty fields are required.",
    });
  }

  // Find Faculty

  const faculty = await Faculty.findOne(facultyLookup);

  if (!faculty) {
    return errorResponse(res, {
      statusCode: 404,
      message: "Faculty not found.",
    });
  }

  const trimmedFullName = fullName.trim();
  const trimmedEmail = email.trim().toLowerCase();
  const trimmedMobile = mobile.trim();
  const trimmedAffiliation = affiliation.trim();

  // Validate Speciality

  const isValidSpeciality = await validateSpeciality(specialityId);

  if (!isValidSpeciality) {
    return errorResponse(res, {
      statusCode: 400,
      message: "Invalid or non-existing speciality.",
    });
  }

  // Check Duplicate Email or Mobile

  const existingFaculty = await Faculty.findOne({
    _id: { $ne: faculty._id },
    $or: [
      { email: trimmedEmail },
      { mobile: trimmedMobile },
    ],
  });

  if (existingFaculty) {
    return errorResponse(res, {
      statusCode: 409,
      message:
        "Another faculty already uses this email or mobile number.",
    });
  }

  // Update Faculty
  // Existing slug is intentionally preserved.

  faculty.fullName = trimmedFullName;
  faculty.email = trimmedEmail;
  faculty.mobile = trimmedMobile;
  faculty.affiliation = trimmedAffiliation;
  faculty.specialityId = specialityId;

  try {
    await faculty.save();
  } catch (error) {
    if (error.code === 11000) {
      return errorResponse(res, {
        statusCode: 409,
        message:
          "Another faculty already uses this email, mobile or slug.",
      });
    }

    throw error;
  }

  // Populate Speciality

  await faculty.populate("specialityId", "specialityName");

  // Clear Redis Cache

  await clearFacultyCache();

  return successResponse(res, {
    message: "Faculty updated successfully.",
    data: faculty,
  });
});

//==================================================
// Delete Faculty (Admin Only)
// Supports ID and Slug
//==================================================

export const deleteFaculty = asyncHandler(async (req, res) => {
  const { id, slug } = req.params;

  let facultyLookup;

  if (slug !== undefined) {
    const normalizedSlug = slug.trim().toLowerCase();

    if (!isValidSlug(normalizedSlug)) {
      return errorResponse(res, {
        statusCode: 400,
        message: "Invalid faculty slug.",
      });
    }

    facultyLookup = { slug: normalizedSlug };
  } else {
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return errorResponse(res, {
        statusCode: 400,
        message: "Invalid faculty ID.",
      });
    }

    facultyLookup = { _id: id };
  }

  // Find Faculty

  const faculty = await Faculty.findOne(facultyLookup);

  if (!faculty) {
    return errorResponse(res, {
      statusCode: 404,
      message: "Faculty not found.",
    });
  }

  // Delete Faculty

  await faculty.deleteOne();

  // Clear Redis Cache

  await clearFacultyCache();

  return successResponse(res, {
    message: "Faculty deleted successfully.",
  });
});