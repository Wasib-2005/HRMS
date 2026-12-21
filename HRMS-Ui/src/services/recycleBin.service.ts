import apiClient from "./api.client";
import { ApiResponse } from "@/types/api.types";

export type RecycleBinEntityType =
  | "department"
  | "asset"
  | "assetAssign"
  | "departmentAssign"
  | "holiday"
  | "role"
  | "shift"
  | "user";

export interface RecycleBinItem {
  id: string;
  type: RecycleBinEntityType;
  name: string;
  details: string;
  deletedAt: string | null;
}

export const recycleBinService = {
  getAll: (type?: RecycleBinEntityType) =>
    apiClient.get<ApiResponse<RecycleBinItem[]>>("/recycle-bin", {
      params: type ? { type } : undefined,
    }),

  restore: (type: RecycleBinEntityType, id: string) =>
    apiClient.post<ApiResponse<unknown>>(`/recycle-bin/${type}/${id}/restore`),

  permanentDelete: (type: RecycleBinEntityType, id: string) =>
    apiClient.delete<ApiResponse<unknown>>(`/recycle-bin/${type}/${id}`),
};

export default recycleBinService;
