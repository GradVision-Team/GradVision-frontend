import { proxyBackendGet } from "@/lib/server/proxy-backend-get";

export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{
    professorId: string;
  }>;
};

export async function GET(
  _request: Request,
  context: RouteContext,
) {
  const { professorId } = await context.params;

  return proxyBackendGet(
    `/professors/${professorId}/papers`,
    "Unable to load papers.",
  );
}
