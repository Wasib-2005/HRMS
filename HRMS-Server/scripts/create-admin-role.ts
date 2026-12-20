import dotenv from 'dotenv'
import { MongoClient } from 'mongodb'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { PERMISSIONS_LIST } from '../src/constants/permissions.constant.js'

const scriptDirectory = dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: resolve(scriptDirectory, '../../.env') })

const usage = `Usage: pnpm createAdmin

Creates the lowercase admin system role with all permissions locked.
Requires an active user in the configured MongoDB database.`

const main = async () => {
  if (process.argv.includes('--help') || process.argv.includes('-h')) {
    console.log(usage)
    return
  }

  const mongoUri = process.env.MONGO_URI?.trim()
  if (!mongoUri) {
    throw new Error('MONGO_URI is not configured in the project-root .env file.')
  }

  const client = new MongoClient(mongoUri)
  try {
    await client.connect()
    const db = client.db()
    const roles = db.collection('roles')
    const existingRole = await roles.findOne({
      name: /^admin$/i,
      isDeleted: { $ne: true }
    })

    if (existingRole) {
      console.log(`Already have admin role (${existingRole.name}). No changes made.`)
      return
    }

    const creator = await db.collection('user').findOne(
      { status: 'active', isDeleted: { $ne: true } },
      { projection: { _id: 1 } }
    )
    if (!creator) {
      throw new Error('Create an active user account before creating the admin role.')
    }

    const now = new Date()
    await roles.insertOne({
      name: 'admin',
      description: 'Full system access; all permissions are locked',
      status: 'active',
      permissions: Object.fromEntries(
        PERMISSIONS_LIST.map(permission => [permission, true])
      ),
      createdBy: creator._id,
      isDeleted: false,
      deletedAt: null,
      deletedBy: null,
      createdAt: now,
      updatedAt: now
    })

    console.log(`Created admin role with ${PERMISSIONS_LIST.length} locked permissions.`)
  } finally {
    await client.close()
  }
}

main().catch(error => {
  console.error(error instanceof Error ? error.message : error)
  process.exitCode = 1
})
