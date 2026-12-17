import { QueryClient } from '@tanstack/react-query'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000, // data is "fresh" for 30s — no refetch on quick page revisits
      gcTime: 5 * 60_000, // keep cached data 5 min after a page is left, for instant back-nav
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
})