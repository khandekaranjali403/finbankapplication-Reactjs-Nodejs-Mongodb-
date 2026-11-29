import mongoose from 'mongoose'

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    phone: {
      type: String,
      trim: true,
      maxlength: 32,
      default: '',
    },
    address: {
      type: String,
      trim: true,
      maxlength: 200,
      default: '',
    },
    theme: {
      type: String,
      enum: ['light', 'dark'],
      default: 'light',
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    passwordResetTokenHash: {
      type: String,
      select: false,
    },
    passwordResetExpiresAt: {
      type: Date,
      select: false,
    },
    upiId: {
      type: String,
      lowercase: true,
      trim: true,
      maxlength: 60,
    },
    // Demo funds in cents; Finabank does not hold or move real money.
    balance: {
      type: Number,
      min: 0,
      default: 500000,
    },
    pinHash: { type: String, select: false },
    pinFailedAttempts: { type: Number, default: 0, select: false },
    pinLockedUntil: { type: Date, select: false },
    mobile: { type: String, trim: true, maxlength: 10 },
    status: { type: String, enum: ['active', 'blocked'], default: 'active' },
    primaryAccountNo: { type: String, trim: true, maxlength: 16 },
    // SHA-256 hashes of device IDs that completed OTP verification.
    trustedDevices: { type: [String], default: [], select: false },
    biometricSecretHash: { type: String, select: false },
  },
  { timestamps: true, collection: 'anjali-finabank' },
)

userSchema.index(
  { email: 1 },
  { unique: true, partialFilterExpression: { email: { $type: 'string' } } },
)

export default mongoose.model('User', userSchema, 'anjali-finabank')
