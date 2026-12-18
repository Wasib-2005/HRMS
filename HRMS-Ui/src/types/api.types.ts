export interface ApiResponse<T = any> {
  success: boolean;
  status?: number;
  message?: string;
  data?: T;
  pagination?: {
    total?: number;
    page?: number;
    limit?: number;
    pages?: number;
  };
}

export interface PaginatedResponse<T = any> {
  success: boolean;
  data: T[];
  total?: number;
  page?: number;
  limit?: number;
}
