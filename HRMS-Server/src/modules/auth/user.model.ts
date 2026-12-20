import crypto from 'node:crypto'
import mongoose, { Schema } from 'mongoose'

const userSchema = new Schema(
  {
    name: { type: String },
    email: { type: String, required: true },
    shortId: {
      type: String,
      trim: true,
      uppercase: true
    },
    emailVerified: { type: Boolean, default: false },
    image: { type: String },
    role: {
      type: String,
      default: 'employee',
      lowercase: true
    },
    mustChangePassword: {
      type: Boolean,
      default: true
    },
    status: {
      type: String,
      enum: ['active', 'disabled'],
      default: 'active'
    },
    shift: {
      type: Schema.Types.ObjectId,
      ref: 'Shift',
      default: null
    },
    isDeleted: {
      type: Boolean,
      default: false
    },
    deletedAt: {
      type: Date,
      default: null
    }
  },
  {
    collection: 'user', // Points to Better-Auth's user collection in MongoDB
    strict: false,
    timestamps: true
  }
)

userSchema.index(
  { shortId: 1 },
  {
    unique: true,
    partialFilterExpression: { shortId: { $type: 'string' } }
  }
)

export const User = (mongoose.models.User as mongoose.Model<any>) || mongoose.model('User', userSchema)

const SHORT_ID_CHARS = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'

const randomShortId = (): string => {
  const bytes = crypto.randomBytes(6)
  let out = ''
  for (let i = 0; i < 6; i++) {
    out += SHORT_ID_CHARS[(bytes[i] ?? 0) % SHORT_ID_CHARS.length]
  }
  return out
}

/**
 * Generates a unique 6-character uppercase ID for a user, preferring the last
 * 6 hex characters of their MongoDB ObjectId when available and collision-free.
 */
export const generateUniqueUserShortId = async (
  objectId?: mongoose.Types.ObjectId | string,
  excludeUserId?: mongoose.Types.ObjectId | string
): Promise<string> => {
  const isDbConnected = User.db?.readyState === 1
  const rawId = objectId ? String(objectId).trim() : ''
  const preferred =
    rawId.length >= 6 ? rawId.slice(-6).toUpperCase() : randomShortId()

  if (!isDbConnected) {
    return preferred
  }

  const excludeFilter = excludeUserId ? { _id: { $ne: excludeUserId } } : {}

  const preferredExists = await User.exists({ shortId: preferred, ...excludeFilter })
  if (!preferredExists) {
    return preferred
  }

  for (let i = 0; i < 50; i++) {
    const candidate = randomShortId()
    const exists = await User.exists({ shortId: candidate, ...excludeFilter })
    if (!exists) {
      return candidate
    }
  }

  return Date.now().toString(36).slice(-6).toUpperCase().padStart(6, '0')
}

/**
 * Backfills missing 6-character shortIds on existing User records.
 */
export const backfillMissingUserShortIds = async (): Promise<void> => {
  const missingUsers = await User.find({
    $or: [{ shortId: { $exists: false } }, { shortId: null }, { shortId: '' }]
  })
    .select('_id')
    .lean<Array<{ _id: mongoose.Types.ObjectId }>>()

  for (const user of missingUsers) {
    const shortId = await generateUniqueUserShortId(user._id, user._id)
    await User.updateOne({ _id: user._id }, { $set: { shortId } })
  }
}

export default User
