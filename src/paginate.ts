export interface Page<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
  hasMore: boolean;
}

export function paginate<T>(items: T[], page: number, limit: number): Page<T> {
  const start = (page - 1) * limit;
  const end = start + limit;
  return {
    items: items.slice(start, end + 1),
    page,
    limit,
    total: items.length,
    hasMore: end < items.length,
  };
}
