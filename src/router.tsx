import { QueryClient } from "@tanstack/react-query";
import { createMemoryHistory, createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

export const getRouter = () => {
  const queryClient = new QueryClient();

  // Opened straight from disk (file://), the URL path is a file-system path, not a route, and
  // the in-page "#section" links would clash with hash routing. Keep history in memory there.
  const history =
    window.location.protocol === "file:"
      ? createMemoryHistory({ initialEntries: ["/"] })
      : undefined;

  const router = createRouter({
    routeTree,
    context: { queryClient },
    ...(history && { history }),
    scrollRestoration: true,
    // Lets Query own freshness; set caching defaults on the QueryClient, not the router.
    defaultPreloadStaleTime: 0,
  });

  return router;
};

declare module "@tanstack/react-router" {
  interface Register {
    router: ReturnType<typeof getRouter>;
  }
}
