import { handleExtractWorkloadPost } from "../../../src/lib/ai/extract-workload-handler";

export async function POST(request: Request) {
  return handleExtractWorkloadPost(request);
}
