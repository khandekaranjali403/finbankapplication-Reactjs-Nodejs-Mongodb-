import mongoose from 'mongoose'

export async function ensureSharedCollectionIndexes() {
  const collection = mongoose.connection.db.collection('anjali-finabank')
  const indexes = await collection.indexes()
  const emailIndex = indexes.find((index) => index.key.email === 1)

  if (emailIndex && !emailIndex.partialFilterExpression?.email) {
    try {
      await collection.dropIndex(emailIndex.name)
    } catch (error) {
      if (error?.code !== 27) throw error
    }
  }

  await Promise.all([
    collection.createIndex(
      { email: 1 },
      {
        name: 'email_1',
        unique: true,
        partialFilterExpression: { email: { $type: 'string' } },
      },
    ),
    collection.createIndex({ accountNumber: 1 }, { name: 'accountNumber_1', unique: true, sparse: true }),
    collection.createIndex({ ownerId: 1 }, { name: 'ownerId_1' }),
    collection.createIndex(
      { mobile: 1 },
      { name: 'mobile_1', unique: true, partialFilterExpression: { mobile: { $type: 'string' } } },
    ),
    collection.createIndex(
      { upiId: 1 },
      { name: 'upiId_1', unique: true, partialFilterExpression: { upiId: { $type: 'string' } } },
    ),
    collection.createIndex(
      { fromUserId: 1, idempotencyKey: 1 },
      { name: 'fromUserId_1_idempotencyKey_1', unique: true, partialFilterExpression: { recordType: 'transaction' } },
    ),
    collection.createIndex(
      { fromUserId: 1, createdAt: -1 },
      { name: 'fromUserId_1_createdAt_-1', partialFilterExpression: { recordType: 'transaction' } },
    ),
    collection.createIndex(
      { toUserId: 1, createdAt: -1 },
      { name: 'toUserId_1_createdAt_-1', partialFilterExpression: { recordType: 'transaction' } },
    ),
    collection.createIndex(
      { ownerId: 1, recordType: 1, createdAt: -1 },
      { name: 'ownerId_1_recordType_1_createdAt_-1' },
    ),
  ])
}
