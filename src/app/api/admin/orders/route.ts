import { NextRequest, NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { getOrders } from "@/services/orderService";

export async function GET(request: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ success: false, error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const status = searchParams.get("status") || undefined;
  const search = searchParams.get("search") || undefined;
  const page = parseInt(searchParams.get("page") || "1", 10);
  const limit = parseInt(searchParams.get("limit") || "100", 10);

  // Admin Orders portal displays website (ONLINE) orders only; POS sales are managed exclusively in /pos/sales
  const result = await getOrders({ status, search, source: "ONLINE", page, limit });
  return NextResponse.json({
    success: true,
    data: result.orders,
    total: result.total,
    page: result.page,
    totalPages: result.totalPages,
  });
}
