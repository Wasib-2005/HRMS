import dotenv from 'dotenv'
import { fileURLToPath } from 'node:url'
import { dirname, resolve } from 'node:path'
import { MongoClient } from 'mongodb'

const scriptDir = dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: resolve(scriptDir, '../../.env') })

const mongoURI = process.env.MONGO_URI?.trim()
if (!mongoURI) {
  throw new Error('MONGO_URI is not defined in the project-root .env file.')
}

const normalize = (value) => value.trim().toLowerCase()

const client = new MongoClient(mongoURI)

try {
  await client.connect()
  const db = client.db()
  const rolesCollection = db.collection('roles')
  const usersCollection = db.collection('user')

  const roles = await rolesCollection.find(
    { name: { $type: 'string' } },
    { projection: { _id: 1, name: 1, isDeleted: 1 } }
  ).toArray()

  const activeRoleNames = new Map()
  const conflicts = []

  for (const role of roles) {
    const name = normalize(role.name)
    if (!name) {
      throw new Error(`Role ${role._id} has an empty name after trimming.`)
    }

    if (role.isDeleted !== true) {
      const previous = activeRoleNames.get(name)
      if (previous) {
        conflicts.push(`${name}: ${previous.name} (${previous._id}) and ${role.name} (${role._id})`)
      } else {
        activeRoleNames.set(name, role)
      }
    }
  }

  if (conflicts.length > 0) {
    throw new Error(
      `Role-name normalization stopped; resolve these non-deleted role conflicts first:\n${conflicts.join('\n')}`
    )
  }

  const users = await usersCollection.find(
    {
      $or: [
        { role: { $type: 'string' } },
        { roleName: { $type: 'string' } }
      ]
    },
    { projection: { _id: 1, role: 1, roleName: 1 } }
  ).toArray()

  const roleUpdates = roles
    .filter(role => role.name !== normalize(role.name))
    .map(role => ({
      updateOne: {
        filter: { _id: role._id },
        update: { $set: { name: normalize(role.name) } }
      }
    }))

  const userUpdates = users
    .map(user => {
      const update = {}
      if (typeof user.role === 'string') update.role = normalize(user.role)
      if (typeof user.roleName === 'string') update.roleName = normalize(user.roleName)
      if (
        update.role === user.role &&
        update.roleName === user.roleName
      ) {
        return null
      }

      return {
        updateOne: {
          filter: { _id: user._id },
          update: { $set: update }
        }
      }
    })
    .filter(Boolean)

  if (roleUpdates.length > 0) {
    await rolesCollection.bulkWrite(roleUpdates)
  }
  if (userUpdates.length > 0) {
    await usersCollection.bulkWrite(userUpdates)
  }

  console.log(
    `Role names normalized. Updated ${roleUpdates.length} roles and ${userUpdates.length} user role references.`
  )
} finally {
  await client.close()
}
