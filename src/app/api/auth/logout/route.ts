import { NextResponse, type NextRequest } from "next/server";
import { getSession } from "@/lib/session";

export async function POST(request: NextRequest) {
  const session = await getSession();
  session.destroy();
  // 303 turns the POST into a GET for the home page.
  return NextResponse.redirect(new URL("/", request.nextUrl.origin), 303);
}