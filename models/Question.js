
import mongoose from "mongoose";

const QuestionSchema = new mongoose.Schema(
  {
    conferenceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Conference",
      required: [true, "Conference is required."],
      index: true,
    },

    hallId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Hall",
      required: [true, "Hall is required."],
      index: true,
    },

    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User is required."],
      index: true,
    },

    slug: {
      type: String,
      lowercase: true,
      trim: true,
    },

    question: {
      type: String,
      required: [true, "Question is required."],
      trim: true,
      minlength: [3, "Question must be at least 3 characters."],
      maxlength: [2000, "Question cannot exceed 2000 characters."],
    },
  },
  {
    timestamps: true,
  },
);

QuestionSchema.index({ conferenceId: 1, hallId: 1, createdAt: -1 });
QuestionSchema.index({
  userId: 1,
  conferenceId: 1,
  hallId: 1,
  createdAt: -1,
});
QuestionSchema.index({ slug: 1 }, { unique: true });

QuestionSchema.pre("validate", function () {
  if (!this.slug && this._id) {
    this.slug = `question-${this._id.toString()}`;
  }
});

QuestionSchema.set("toJSON", {
  transform(doc, ret) {
    delete ret.__v;
    return ret;
  },
});

const Question =
  mongoose.models.Question || mongoose.model("Question", QuestionSchema);

export default Question;
