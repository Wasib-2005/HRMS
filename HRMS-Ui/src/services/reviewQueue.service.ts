import apiClient from "./api.client";
import { ApiResponse } from "@/types/api.types";

export type ReviewQueueItemType = "leave" | "resignation";

export interface ReviewQueueItem {
  id: string;
  type: ReviewQueueItemType;
  title: string;
  requesterName: string;
  requesterEmail: string;
  details: string;
  submittedAt: string | null;
  status: string;
}

export const reviewQueueService = {
  getAll: (type?: ReviewQueueItemType) =>
    apiClient.get<ApiResponse<ReviewQueueItem[]>>("/review-queue", {
      params: type ? { type } : undefined,
    }),

  process: (
    type: ReviewQueueItemType,
    id: string,
    action: "approved" | "rejected" | "cancelled",
    reviewNotes?: string
  ) =>
    apiClient.post<ApiResponse<unknown>>(`/review-queue/${type}/${id}/process`, {
      action,
      reviewNotes,
    }),
};

export default reviewQueueService;
