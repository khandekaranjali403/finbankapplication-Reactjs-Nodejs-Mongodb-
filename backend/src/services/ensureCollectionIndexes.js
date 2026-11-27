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
      { ownerId: 1, recordType: 1, createdAt: -1 },
      { name: 'ownerId_1_recordType_1_createdAt_-1' },
    ),
  ])
}
