import { apiClient } from './api.client';
import { ApiResponse } from '@/types/api.types';

export type GlobalSearchResultType =
  | 'employee'
  | 'leave'
  | 'task'
  | 'attendance'
  | 'page';

export interface GlobalSearchResult {
  id: string;
  type: GlobalSearchResultType;
  title: string;
  description: string;
  href: string;
}

export const globalSearchService = {
  search(query: string) {
    return apiClient.get<ApiResponse<GlobalSearchResult[]>>('/search', {
      params: { q: query },
    });
  },
};

export default globalSearchService;
