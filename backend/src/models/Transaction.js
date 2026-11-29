import mongoose from 'mongoose'

const transactionSchema = new mongoose.Schema(
  {
    recordType: { type: String, default: 'transaction', immutable: true },
    reference: { type: String, required: true },
    idempotencyKey: { type: String, required: true },
    fromUserId: { type: mongoose.Schema.Types.ObjectId, required: true },
    toUserId: { type: mongoose.Schema.Types.ObjectId, required: true },
    fromName: { type: String, required: true },
    toName: { type: String, required: true },
    fromUpiId: { type: String, required: true },
    toUpiId: { type: String, required: true },
    // Amount in cents.
    amount: { type: Number, required: true, min: 1 },
    note: { type: String, trim: true, maxlength: 80, default: '' },
    authMethod: { type: String, enum: ['pin', 'biometric'], required: true },
    status: { type: String, enum: ['Success'], default: 'Success' },
  },
  { timestamps: true, collection: 'anjali-finabank' },
)

export default mongoose.model('Transaction', transactionSchema, 'anjali-finabank')
