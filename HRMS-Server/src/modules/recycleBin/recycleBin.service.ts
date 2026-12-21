import mongoose from 'mongoose'
import { ObjectId } from 'mongodb'
import { authMongoClient } from '../../config/auth.config.js'
import Department from '../department/department.model.js'
import { Asset } from '../asset/asset.model.js'
import { AssetAssign } from '../assetAssign/assetAssign.model.js'
import { User } from '../auth/user.model.js'
import Role from '../role/role.model.js'
import { invalidateRoleAuthorizationCache } from '../role/role.service.js'
import Shift from '../shift/shift.model.js'
import DepartmentAssign from '../departmentAssign/departmentAssign.model.js'
import Holiday from '../holiday/holiday.model.js'
import { isSystemRoleName } from '../../constants/roles.constant.js'
import ApiError from '../../utils/ApiError.js'

export type RecycleBinEntityType =
  | 'department'
  | 'asset'
  | 'assetAssign'
  | 'departmentAssign'
  | 'holiday'
  | 'role'
  | 'shift'
  | 'user'

export interface RecycleBinItem {
  id: string
  type: RecycleBinEntityType
  name: string
  details: string
  deletedAt: Date | null
}

export const getRecycleBinItemsService = async (
  type?: RecycleBinEntityType,
  page = 1,
  limit = 50
): Promise<RecycleBinItem[]> => {
  const fetchLimit = page * limit
  const [
    depts,
    assets,
    assigns,
    users,
    departmentAssignments,
    holidays,
    roles,
    shifts
  ] = await Promise.all([
    !type || type === 'department'
      ? Department.find({ isDeleted: true })
          .setOptions({ includeDeleted: true })
          .select('_id name dept_id deletedAt')
          .sort({ deletedAt: -1 })
          .limit(fetchLimit)
          .lean()
      : Promise.resolve([]),
    !type || type === 'asset'
      ? Asset.find({ isDeleted: true })
          .setOptions({ includeDeleted: true })
          .select('_id assetName serialNumber deletedAt')
          .sort({ deletedAt: -1 })
          .limit(fetchLimit)
          .lean()
      : Promise.resolve([]),
    !type || type === 'assetAssign'
      ? AssetAssign.find({ isDeleted: true })
          .setOptions({ includeDeleted: true })
          .select('_id status deletedAt')
          .sort({ deletedAt: -1 })
          .limit(fetchLimit)
          .lean()
      : Promise.resolve([]),
    !type || type === 'user'
      ? User.find({ isDeleted: true })
          .select('_id name email deletedAt')
          .sort({ deletedAt: -1 })
          .limit(fetchLimit)
          .lean()
      : Promise.resolve([]),
    !type || type === 'departmentAssign'
      ? DepartmentAssign.find({ isDeleted: true })
          .setOptions({ includeDeleted: true })
          .select('_id user dept_id status deletedAt')
          .sort({ deletedAt: -1 })
          .limit(fetchLimit)
          .lean()
      : Promise.resolve([]),
    !type || type === 'holiday'
      ? Holiday.find({ isDeleted: true })
          .setOptions({ includeDeleted: true })
          .select('_id titleEn type startDate endDate deletedAt')
          .sort({ deletedAt: -1 })
          .limit(fetchLimit)
          .lean()
      : Promise.resolve([]),
    !type || type === 'role'
      ? Role.find({ isDeleted: true })
          .setOptions({ includeDeleted: true })
          .select('_id name description deletedAt')
          .sort({ deletedAt: -1 })
          .limit(fetchLimit)
          .lean()
      : Promise.resolve([]),
    !type || type === 'shift'
      ? Shift.find({ isDeleted: true })
          .setOptions({ includeDeleted: true })
          .select('_id shiftTitle startAt endAt department deletedAt')
          .sort({ deletedAt: -1 })
          .limit(fetchLimit)
          .lean()
      : Promise.resolve([])
  ])
  const items: RecycleBinItem[] = [
    ...depts.map((d): RecycleBinItem => ({
        id: String(d._id),
        type: 'department',
        name: d.name || d.dept_id || 'Department',
        details: d.dept_id ? `Code: ${d.dept_id}` : 'Department',
        deletedAt: d.deletedAt ?? null
      })),
    ...assets.map((a): RecycleBinItem => ({
        id: String(a._id),
        type: 'asset',
        name: a.assetName || a.serialNumber || 'Asset',
        details: a.serialNumber ? `Serial: ${a.serialNumber}` : 'Asset',
        deletedAt: a.deletedAt ?? null
      })),
    ...assigns.map((asgn): RecycleBinItem => ({
        id: String(asgn._id),
        type: 'assetAssign',
        name: `Asset Assignment #${String(asgn._id).slice(-6)}`,
        details: asgn.status ? `Status: ${asgn.status}` : 'Asset assignment record',
        deletedAt: asgn.deletedAt ?? null
      })),
    ...users.map((u): RecycleBinItem => ({
        id: String(u._id),
        type: 'user',
        name: u.name || u.email || 'User',
        details: u.email || 'User account',
        deletedAt: u.deletedAt ?? null
      })),
    ...departmentAssignments.map((assignment): RecycleBinItem => ({
        id: String(assignment._id),
        type: 'departmentAssign',
        name: `Department Assignment #${String(assignment._id).slice(-6)}`,
        details: `Employee ID: ${String(assignment.user)}; Department: ${assignment.dept_id}`,
        deletedAt: assignment.deletedAt ?? null
      })),
    ...holidays.map((holiday): RecycleBinItem => ({
        id: String(holiday._id),
        type: 'holiday',
        name: holiday.titleEn,
        details: `${holiday.type}: ${
          holiday.startDate.toISOString().slice(0, 10)
        } - ${holiday.endDate.toISOString().slice(0, 10)}`,
        deletedAt: holiday.deletedAt ?? null
      })),
    ...roles.map((role): RecycleBinItem => ({
        id: String(role._id),
        type: 'role',
        name: role.name,
        details: role.description || 'Role',
        deletedAt: role.deletedAt ?? null
      })),
    ...shifts.map((shift): RecycleBinItem => ({
        id: String(shift._id),
        type: 'shift',
        name: shift.shiftTitle,
        details: `${shift.startAt} - ${shift.endAt}; Department ID: ${String(shift.department)}`,
        deletedAt: shift.deletedAt ?? null
      }))
  ]

  return items.sort((a, b) => {
    const timeA = a.deletedAt ? new Date(a.deletedAt).getTime() : 0
    const timeB = b.deletedAt ? new Date(b.deletedAt).getTime() : 0
    return timeB - timeA
  }).slice((page - 1) * limit, page * limit)
}

export const restoreRecycleBinItemService = async (
  type: RecycleBinEntityType,
  id: string
) => {
  const filter = { _id: new mongoose.Types.ObjectId(id), isDeleted: true }
  const update = { $set: { isDeleted: false, deletedAt: null, deletedBy: null } }
  switch (type) {
    case 'department':
      return Department.findOneAndUpdate(filter, update, { new: true })
        .setOptions({ includeDeleted: true })
    case 'asset':
      return Asset.findOneAndUpdate(filter, update, { new: true })
        .setOptions({ includeDeleted: true })
    case 'assetAssign':
      return AssetAssign.findOneAndUpdate(filter, update, { new: true })
        .setOptions({ includeDeleted: true })
    case 'user':
      return User.findOneAndUpdate(filter, update, { new: true })
    case 'departmentAssign':
      return DepartmentAssign.findOneAndUpdate(filter, update, { new: true })
        .setOptions({ includeDeleted: true })
    case 'holiday':
      return Holiday.findOneAndUpdate(filter, update, { new: true })
        .setOptions({ includeDeleted: true })
    case 'role': {
      const existingRole = await Role.findOne(filter).setOptions({ includeDeleted: true })
      if (!existingRole) return null
      if (isSystemRoleName(existingRole.name)) {
        throw new ApiError(403, 'System roles cannot be restored.')
      }
      const restoredRole = await Role.findOneAndUpdate(filter, update, { new: true })
        .setOptions({ includeDeleted: true })
      if (restoredRole) invalidateRoleAuthorizationCache()
      return restoredRole
    }
    case 'shift':
      return Shift.findOneAndUpdate(filter, update, { new: true })
        .setOptions({ includeDeleted: true })
  }
}

export const permanentDeleteRecycleBinItemService = async (
  type: RecycleBinEntityType,
  id: string
) => {
  const filter = { _id: new mongoose.Types.ObjectId(id), isDeleted: true }
  switch (type) {
    case 'department':
      return Department.findOneAndDelete(filter).setOptions({ includeDeleted: true })
    case 'asset':
      return Asset.findOneAndDelete(filter).setOptions({ includeDeleted: true })
    case 'assetAssign':
      return AssetAssign.findOneAndDelete(filter).setOptions({ includeDeleted: true })
    case 'user': {
      const deletedUser = await User.findOne(filter)
        .lean<{ _id: mongoose.Types.ObjectId }>()
      if (!deletedUser) return null
      const userId = String(deletedUser._id)
      const userIds = { $in: [userId, new ObjectId(userId)] }
      await Promise.all([
        authMongoClient.db().collection('account').deleteMany({ userId: userIds }),
        authMongoClient.db().collection('session').deleteMany({ userId: userIds })
      ])
      return User.findOneAndDelete(filter)
    }
    case 'departmentAssign':
      return DepartmentAssign.findOneAndDelete(filter)
        .setOptions({ includeDeleted: true })
    case 'holiday':
      return Holiday.findOneAndDelete(filter)
        .setOptions({ includeDeleted: true })
    case 'role': {
      const existingRole = await Role.findOne(filter).setOptions({ includeDeleted: true })
      if (!existingRole) return null
      if (isSystemRoleName(existingRole.name)) {
        throw new ApiError(403, 'System roles cannot be permanently deleted.')
      }
      const deletedRole = await Role.findOneAndDelete(filter)
        .setOptions({ includeDeleted: true })
      if (deletedRole) invalidateRoleAuthorizationCache()
      return deletedRole
    }
    case 'shift':
      return Shift.findOneAndDelete(filter)
        .setOptions({ includeDeleted: true })
  }
}
