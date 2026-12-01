import { proxyBackendGet } from "@/lib/server/proxy-backend-get";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const query = searchParams.toString();

  return proxyBackendGet(
    `/search/universities${query ? `?${query}` : ""}`,
    "Unable to search universities.",
  );
}
