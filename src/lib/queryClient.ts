import { QueryCache, QueryClient } from '@tanstack/react-query';

import { logError } from '@/features/errors';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Names the query by the words of its key ("project/tasks"), leaving out the ids.
function queryName(queryKey: readonly unknown[]): string {
  return queryKey.filter((part) => typeof part === 'string' && !UUID.test(part)).join('/');
}

export const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: (error, query) => logError('query', queryName(query.queryKey), error),
  }),
});
