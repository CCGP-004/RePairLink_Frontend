/** Every list endpoint of the API returns this shape and accepts ?limit=&offset=. */
export interface Page<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
}

export interface PageQuery {
  limit?: number;
  offset?: number;
}

export interface MessageOut {
  detail: string;
}
