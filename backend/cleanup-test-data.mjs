import 'dotenv/config'
import mongoose from 'mongoose'

await mongoose.connect(process.env.MONGODB_URI, { dbName: process.env.MONGODB_DB || 'finabank' })
const collection = mongoose.connection.db.collection('anjali-finabank')
const result = await collection.deleteMany({ name: /^Copilot /, email: /@mobile\.finabank\.local$/ })
await mongoose.disconnect()
console.log('deleted', result.deletedCount)
