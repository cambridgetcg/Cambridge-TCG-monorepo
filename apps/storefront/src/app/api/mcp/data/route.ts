import { dataMcpMethodNotAllowed, handleDataMcp } from "@/lib/agents/data-mcp";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const POST = handleDataMcp;
export const GET = dataMcpMethodNotAllowed;
export const DELETE = dataMcpMethodNotAllowed;
export const PUT = dataMcpMethodNotAllowed;
export const PATCH = dataMcpMethodNotAllowed;
export const HEAD = dataMcpMethodNotAllowed;
export const OPTIONS = dataMcpMethodNotAllowed;
