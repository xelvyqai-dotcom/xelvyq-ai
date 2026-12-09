import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Chat is public. Google authentication is optional and starts inside the workspace.
export function middleware(_request: NextRequest) {
  return NextResponse.next();
}

export const config = { matcher: ["/"] };
