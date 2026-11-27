import mongoose from 'mongoose'

const accountRecordSchema = new mongoose.Schema(
  {
    recordType: {
      type: String,
      enum: ['beneficiary', 'loan', 'bankAccount', 'creditCard', 'bankCard'],
      required: true,
    },
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    name: {
      type: String,
      trim: true,
      maxlength: 80,
    },
    nickname: {
      type: String,
      trim: true,
      maxlength: 50,
    },
    bankName: {
      type: String,
      trim: true,
      maxlength: 80,
    },
    accountType: {
      type: String,
      enum: ['current', 'savings'],
    },
    accountNumber: {
      type: String,
      unique: true,
      sparse: true,
    },
    cardType: {
      type: String,
      enum: ['Everyday', 'Rewards', 'Physical', 'Virtual'],
    },
    cardKind: {
      type: String,
      enum: ['debit', 'credit'],
    },
    loanType: {
      type: String,
      enum: ['personal', 'home', 'car'],
    },
    amount: {
      type: Number,
      min: 1,
      max: 1000000,
    },
    purpose: {
      type: String,
      trim: true,
      maxlength: 200,
    },
    termMonths: {
      type: Number,
      enum: [6, 12, 24, 36, 48, 60, 72, 84, 120, 180, 240, 360],
    },
    status: {
      type: String,
      enum: ['Active', 'Pending', 'Under review', 'Approved', 'Declined'],
      default: 'Pending',
    },
  },
  { timestamps: true, collection: 'anjali-finabank' },
)

accountRecordSchema.index({ ownerId: 1, recordType: 1, createdAt: -1 })

export default mongoose.model('AccountRecord', accountRecordSchema, 'anjali-finabank')
