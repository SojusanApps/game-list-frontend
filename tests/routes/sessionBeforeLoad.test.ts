import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * On a direct visit the loader used to ask for private data before the session check had finished, got a 404 without a
 * token, and showed "not found" to the owner. The loaders must wait for the check.
 */
const calls: string[] = [];
let finishSessionCheck: () => void = () => {};

vi.mock("@/lib/keycloak", () => ({
  waitForSession: () =>
    new Promise<void>(resolve => {
      finishSessionCheck = resolve;
    }),
}));
vi.mock("@/features/collections/pages/CollectionPage", () => ({ default: () => null }));
vi.mock("@/features/games", () => ({ GameListComparePage: () => null }));
vi.mock("@/features/collections/api/collection", () => ({
  getCollectionDetail: async () => calls.push("collection"),
}));
vi.mock("@/features/games/api/game", () => ({ getGameListCompare: async () => calls.push("compare") }));
vi.mock("@/features/users/api/user", () => ({ getUserDetails: async () => calls.push("user") }));

const queryClient = { query: ({ queryFn }: { queryFn: () => Promise<unknown> }) => queryFn() };

async function startLoader(routePromise: Promise<{ Route: { options: unknown } }>, params: Record<string, string>) {
  const { Route } = await routePromise;
  const { loader } = Route.options as { loader: (args: unknown) => Promise<void> };
  return loader({ context: { queryClient }, params });
}

const flush = () => new Promise(resolve => setTimeout(resolve, 0));

beforeEach(() => {
  calls.length = 0;
});

describe("loaders of pages that may be private", () => {
  it.each([
    ["a collection", () => import("@/routes/collection.$id.$slug"), { id: "1", slug: "x" }, ["collection"]],
    [
      "a game list comparison",
      () => import("@/routes/game-list.compare.$firstUserId.$firstUserSlug.$secondUserId.$secondUserSlug"),
      { firstUserId: "1", firstUserSlug: "a", secondUserId: "2", secondUserSlug: "b" },
      ["compare", "user", "user"],
    ],
  ])("load %s only after the session check", async (_name, importRoute, params, expected) => {
    const routePromise = importRoute() as Promise<{ Route: { options: unknown } }>;
    await routePromise;
    const loading = startLoader(routePromise, params);
    await flush();
    expect(calls).toEqual([]);

    finishSessionCheck();
    await loading;
    expect(calls.toSorted()).toEqual(expected);
  });
});
