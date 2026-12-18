import Department from '../department/department.model.js'
import { Asset } from '../asset/asset.model.js'
import { AssetAssign } from '../assetAssign/assetAssign.model.js'
import { User } from '../auth/user.model.js'

export type RecycleBinEntityType = 'department' | 'asset' | 'assetAssign' | 'user'

export interface RecycleBinItem {
  id: string
  type: RecycleBinEntityType
  name: string
  details: string
  deletedAt: Date | null
}

const getModelByType = (type: RecycleBinEntityType) => {
  switch (type) {
    case 'department':
      return Department
    case 'asset':
      return Asset
    case 'assetAssign':
      return AssetAssign
    case 'user':
      return User
  }
}

export const getRecycleBinItemsService = async (
  type?: RecycleBinEntityType
): Promise<RecycleBinItem[]> => {
  const items: RecycleBinItem[] = []

  if (!type || type === 'department') {
    const depts = await Department.find({ isDeleted: true })
      .setOptions({ includeDeleted: true })
      .lean()
    for (const d of depts) {
      items.push({
        id: String(d._id),
        type: 'department',
        name: d.name || d.dept_id || 'Department',
        details: d.dept_id ? `Code: ${d.dept_id}` : 'Department',
        deletedAt: d.deletedAt ?? null
      })
    }
  }

  if (!type || type === 'asset') {
    const assets = await Asset.find({ isDeleted: true })
      .setOptions({ includeDeleted: true })
      .lean()
    for (const a of assets) {
      items.push({
        id: String(a._id),
        type: 'asset',
        name: a.assetName || a.serialNumber || 'Asset',
        details: a.serialNumber ? `Serial: ${a.serialNumber}` : 'Asset',
        deletedAt: a.deletedAt ?? null
      })
    }
  }

  if (!type || type === 'assetAssign') {
    const assigns = await AssetAssign.find({ isDeleted: true })
      .setOptions({ includeDeleted: true })
      .lean()
    for (const asgn of assigns) {
      items.push({
        id: String(asgn._id),
        type: 'assetAssign',
        name: `Asset Assignment #${String(asgn._id).slice(-6)}`,
        details: asgn.status ? `Status: ${asgn.status}` : 'Asset assignment record',
        deletedAt: asgn.deletedAt ?? null
      })
    }
  }

  if (!type || type === 'user') {
    const users = await User.find({ isDeleted: true }).lean()
    for (const u of users) {
      items.push({
        id: String(u._id),
        type: 'user',
        name: u.name || u.email || 'User',
        details: u.email || 'User account',
        deletedAt: u.deletedAt ?? null
      })
    }
  }

  return items.sort((a, b) => {
    const timeA = a.deletedAt ? new Date(a.deletedAt).getTime() : 0
    const timeB = b.deletedAt ? new Date(b.deletedAt).getTime() : 0
    return timeB - timeA
  })
}

export const restoreRecycleBinItemService = async (
  type: RecycleBinEntityType,
  id: string
) => {
  const Model = getModelByType(type) as any
  return await Model.findByIdAndUpdate(
    id,
    { $set: { isDeleted: false, deletedAt: null, deletedBy: null } },
    { new: true }
  )
}

export const permanentDeleteRecycleBinItemService = async (
  type: RecycleBinEntityType,
  id: string
) => {
  const Model = getModelByType(type) as any
  return await Model.findByIdAndDelete(id)
}
