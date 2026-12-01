export interface ApiMeta {
  total: number;
  page: number;
  pageSize: number;
  timestamp: string;
  executionTimeMs: number;
}

export type ApiResponse<T> =
  | { success: true; data: T; meta: ApiMeta }
  | {
      success: false;
      data: null;
      meta: ApiMeta;
      error: { code: string; message: string };
    };
