import {
  DataOperationError,
  executeDataOperation,
  listPublishedDataOperations,
} from "@/lib/datafeed/data-operations";
import {
  DATA_OPERATION_PATH,
  DATA_OPERATION_VERSION,
} from "@/lib/datafeed/data-operation-contracts";
import {
  DATA_MCP_PATH,
  DATA_MCP_SUPPORTED_VERSIONS,
  DATA_MCP_VERSION,
} from "@/lib/agents/data-mcp-contract";
import { knownAgentName } from "@/lib/data-api/key-refusal";
import { readBoundedUtf8Body } from "@/lib/http/read-bounded-utf8-body";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
const baseHeaders = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};

export function GET(): Response {
  return Response.json(
    {
      schemaVersion: DATA_OPERATION_VERSION,
      operations: listPublishedDataOperations(),
      transports: {
        http: DATA_OPERATION_PATH,
        mcp: DATA_MCP_PATH,
        mcpProtocolVersion: DATA_MCP_VERSION,
        mcpSupportedVersions: [...DATA_MCP_SUPPORTED_VERSIONS],
      },
      access:
        "Discovery, identity.resolve, and datasets.list are public. Protected price and derived market operations require a member data key, which a person makes at https://cambridgetcg.com/key; derived market operations serve while DATA_API_READS=on under plan limits. key.end takes the same key and ends it. Legacy /api/mcp agent keys are separate.",
    },
    { headers: baseHeaders },
  );
}

export async function POST(request: Request): Promise<Response> {
  if (
    request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !==
    "application/json"
  ) {
    return Response.json(
      {
        error: {
          code: "INVALID_INPUT",
          message: "Content-Type must be application/json.",
        },
      },
      { status: 415, headers: baseHeaders },
    );
  }
  const read = await readBoundedUtf8Body(request, 64 * 1024, "data operation");
  if (!read.ok) {
    return Response.json(
      {
        error: {
          code: "INVALID_INPUT",
          message: "A bounded UTF-8 JSON body is required.",
        },
      },
      {
        status: read.kind === "too_large" ? 413 : 400,
        headers: baseHeaders,
      },
    );
  }
  let body: unknown;
  try {
    body = JSON.parse(read.text);
  } catch {
    return Response.json(
      { error: { code: "INVALID_INPUT", message: "Invalid JSON request." } },
      { status: 400, headers: baseHeaders },
    );
  }
  if (
    !body ||
    typeof body !== "object" ||
    Array.isArray(body) ||
    Object.keys(body).some((key) => !["operation", "arguments"].includes(key)) ||
    typeof (body as Record<string, unknown>).operation !== "string" ||
    !Object.hasOwn(body, "arguments")
  ) {
    return Response.json(
      {
        error: {
          code: "INVALID_INPUT",
          message: "Provide operation and arguments only.",
        },
      },
      { status: 400, headers: baseHeaders },
    );
  }
  const input = body as { operation: string; arguments: unknown };
  try {
    const result = await executeDataOperation(input.operation, input.arguments, {
      authorization: request.headers.get("authorization"),
      agent: knownAgentName(request.headers.get("user-agent")),
    });
    return Response.json(result.data, {
      status: result.isError ? 503 : 200,
      headers: {
        ...baseHeaders,
        ...(result.retryAfter !== undefined
          ? { "Retry-After": String(result.retryAfter) }
          : {}),
      },
    });
  } catch (error) {
    const failure =
      error instanceof DataOperationError
        ? error
        : new DataOperationError(
            503,
            "DATA_UNAVAILABLE",
            "Data service is unavailable.",
          );
    return Response.json(
      {
        error: {
          code: failure.code,
          message: failure.message,
          ...(failure.reasonCode ? { reason_code: failure.reasonCode } : {}),
          ...(failure.issues?.length ? { issues: failure.issues } : {}),
        },
      },
      {
        status: failure.status,
        headers: {
          ...baseHeaders,
          ...(failure.retryAfter
            ? { "Retry-After": String(failure.retryAfter) }
            : {}),
          ...(failure.status === 401
            ? { "WWW-Authenticate": 'Bearer realm="member-prices"' }
            : {}),
        },
      },
    );
  }
}
