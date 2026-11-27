import mongoose from 'mongoose'

export async function migrateLegacyUsers() {
  const database = mongoose.connection.db
  if (!database) throw new Error('MongoDB must be connected before migrating user records.')

  const legacyExists = await database.listCollections({ name: 'users' }, { nameOnly: true }).hasNext()
  if (!legacyExists) return 0

  const legacyUsers = await database.collection('users')
    .find({ email: { $type: 'string' }, passwordHash: { $type: 'string' } })
    .toArray()
  const destination = database.collection('anjali-finabank')
  let migrated = 0

  for (const legacyUser of legacyUsers) {
    const alreadyPresent = await destination.findOne({
      $or: [{ _id: legacyUser._id }, { email: legacyUser.email }],
    }, { projection: { _id: 1 } })
    if (alreadyPresent) continue

    await destination.insertOne({
      ...legacyUser,
      phone: legacyUser.phone || '',
      address: legacyUser.address || '',
      theme: legacyUser.theme === 'dark' ? 'dark' : 'light',
    })
    migrated += 1
  }

  return migrated
}
