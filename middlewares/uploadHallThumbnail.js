import multer from "multer";
import path from "node:path";
import crypto from "node:crypto";

import {
  PutObjectCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";

import s3 from "../config/s3.js";

const BUCKET = process.env.AWS_BUCKET_NAME;
const REGION = process.env.AWS_REGION;

const MAX_SIZE = 5 * 1024 * 1024; // 5MB

const allowedExtensions = [".jpg", ".jpeg", ".png", ".webp"];

const allowedMimeTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

const upload = multer({
  storage: multer.memoryStorage(),

  fileFilter(req, file, cb) {
    const extension = path.extname(file.originalname).toLowerCase();

    if (
      !allowedExtensions.includes(extension) ||
      !allowedMimeTypes.includes(file.mimetype)
    ) {
      return cb(
        new Error(
          "Only JPG, JPEG, PNG and WEBP thumbnail images are allowed.",
        ),
      );
    }

    return cb(null, true);
  },

  limits: {
    files: 1,
    fileSize: MAX_SIZE,
  },
}).single("videoThumbnail");

// Delete S3 object using its key.
const deleteS3Object = async (key) => {
  if (!key || !BUCKET) return;

  await s3.send(
    new DeleteObjectCommand({
      Bucket: BUCKET,
      Key: key,
    }),
  );
};

// Delete thumbnail using its S3 URL.
export const deleteHallThumbnailByUrl = async (url) => {
  if (!url || typeof url !== "string") return;

  try {
    const parsedUrl = new URL(url);

    const key = decodeURIComponent(
      parsedUrl.pathname.replace(/^\//, ""),
    );

    if (key) {
      await deleteS3Object(key);
    }
  } catch (error) {
    console.error("Hall thumbnail S3 delete error:", error);
  }
};

// Upload Hall thumbnail middleware.
const uploadHallThumbnail = ({ required = false } = {}) => {
  return (req, res, next) => {
    upload(req, res, async (error) => {
      if (error) {
        const message =
          error instanceof multer.MulterError
            ? error.code === "LIMIT_FILE_SIZE"
              ? "Hall thumbnail size must not exceed 5MB."
              : error.message
            : error.message;

        return res.status(400).json({
          success: false,
          message,
        });
      }

      // Validate required image.
      if (!req.file) {
        if (required) {
          return res.status(400).json({
            success: false,
            message: "Hall video thumbnail is required.",
          });
        }

        return next();
      }

      if (!BUCKET || !REGION) {
        return res.status(500).json({
          success: false,
          message: "S3 bucket configuration is missing.",
        });
      }

      const extension = path.extname(
        req.file.originalname,
      ).toLowerCase();

      const key =
        `conferences/halls/thumbnails/${crypto.randomUUID()}${extension}`;

      try {
        await s3.send(
          new PutObjectCommand({
            Bucket: BUCKET,
            Key: key,
            Body: req.file.buffer,
            ContentType: req.file.mimetype,
          }),
        );

        req.videoThumbnailUrl =
          `https://${BUCKET}.s3.${REGION}.amazonaws.com/${key}`;

        req.uploadedHallThumbnailKey = key;

        // If the controller returns an error, clean up the new upload.
        res.once("finish", () => {
          if (res.statusCode >= 400) {
            deleteS3Object(key).catch((deleteError) => {
              console.error(
                "Hall thumbnail cleanup error:",
                deleteError,
              );
            });
          }
        });

        return next();
      } catch (uploadError) {
        console.error(
          "Hall thumbnail S3 upload error:",
          uploadError,
        );

        return res.status(500).json({
          success: false,
          message: "Unable to upload hall video thumbnail.",
        });
      }
    });
  };
};

// Create requires thumbnail.
export const uploadHallThumbnailRequired =
  uploadHallThumbnail({ required: true });

// Update allows thumbnail replacement.
export const uploadHallThumbnailOptional =
  uploadHallThumbnail({ required: false });

export default uploadHallThumbnailRequired;