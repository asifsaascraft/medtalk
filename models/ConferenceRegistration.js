import mongoose from "mongoose";

const ConferenceRegistrationSchema = new mongoose.Schema(
  {
    conferenceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Conference",
      required: true,
      index: true,
    },

    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    registrationNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    slug: {
      type: String,
      lowercase: true,
      trim: true,
      default: undefined,
    },

    conferenceType: {
      type: String,
      enum: ["Paid", "Free", "Restricted"],
      required: true,
    },

    registrationStatus: {
      type: String,
      enum: ["PendingPayment", "Confirmed", "PaymentFailed", "Cancelled"],
      default: "PendingPayment",
      index: true,
    },

    paymentStatus: {
      type: String,
      enum: ["NotRequired", "Pending", "Success", "Failed"],
      default: "NotRequired",
      index: true,
    },

    couponId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Coupon",
      default: null,
    },

    couponCode: {
      type: String,
      default: null,
      uppercase: true,
      trim: true,
    },

    amount: {
      type: Number,
      default: 0,
      min: 0,
    },

    currency: {
      type: String,
      default: "INR",
      uppercase: true,
    },

    paymentGateway: {
      type: String,
      enum: ["Cashfree", null],
      default: null,
    },

    cashfreeOrderId: {
      type: String,
      default: undefined,
      unique: true,
      sparse: true,
    },

    cashfreePaymentId: {
      type: String,
      default: null,
    },

    paymentSessionId: {
      type: String,
      default: null,
      select: false,
    },

    paymentMethod: {
      type: String,
      default: null,
    },

    paymentResponse: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
      select: false,
    },

    paidAt: {
      type: Date,
      default: null,
    },

    confirmedAt: {
      type: Date,
      default: null,
    },

    cancelledAt: {
      type: Date,
      default: null,
    },

    adminRemarks: {
      type: String,
      default: null,
      trim: true,
      maxlength: 1000,
    },
  },
  {
    timestamps: true,
  },
);

// One registration per user per conference.
ConferenceRegistrationSchema.index(
  {
    conferenceId: 1,
    userId: 1,
  },
  {
    unique: true,
  },
);

ConferenceRegistrationSchema.index(
  { slug: 1 },
  {
    unique: true,
    sparse: true,
  },
);

ConferenceRegistrationSchema.index({
  conferenceId: 1,
  registrationStatus: 1,
  createdAt: -1,
});

ConferenceRegistrationSchema.index({
  userId: 1,
  createdAt: -1,
});

const slugify = (value) => {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
};

// Automatically generate slug from registrationNumber.
// Existing slug is preserved when the document is updated.
ConferenceRegistrationSchema.pre("validate", function (next) {
  if (!this.slug && this.registrationNumber) {
    this.slug = slugify(this.registrationNumber);
  }

  next();
});

ConferenceRegistrationSchema.set("toJSON", {
  transform(doc, ret) {
    delete ret.__v;
    delete ret.paymentSessionId;
    delete ret.paymentResponse;

    return ret;
  },
});

const ConferenceRegistration =
  mongoose.models.ConferenceRegistration ||
  mongoose.model("ConferenceRegistration", ConferenceRegistrationSchema);

export default ConferenceRegistration;
