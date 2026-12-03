import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requirePosSession } from "@/lib/posAuth";
import { getAdminSession } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    // Require authenticated POS staff session or Admin session before issuing offline credentials pack
    let sessionDeviceCode: string | null = null;
    try {
      const posSession = await requirePosSession();
      sessionDeviceCode = posSession.deviceCode;
    } catch {
      const adminSession = await getAdminSession();
      if (!adminSession) {
        return NextResponse.json(
          { success: false, error: "Authentication required to download offline credentials." },
          { status: 401 }
        );
      }
    }

    const { searchParams } = new URL(request.url);
    const rawDeviceCode = sessionDeviceCode || searchParams.get("deviceCode") || "POS-01";
    const deviceCode = rawDeviceCode.trim() || "POS-01";

    let device = await db.device.findUnique({
      where: { deviceCode },
    });

    if (!device) {
      device = await db.device.findFirst({
        where: {
          deviceCode: { equals: deviceCode, mode: "insensitive" },
        },
      });
    }

    if (!device) {
      return NextResponse.json(
        { success: false, error: "Authorized terminal not found." },
        { status: 404 }
      );
    }

    if (device.status === "REVOKED") {
      return NextResponse.json(
        { success: false, error: "Terminal is revoked by bakery management." },
        { status: 403 }
      );
    }

    if (!device.allowOffline) {
      return NextResponse.json(
        { success: false, error: "Offline mode is disabled for this terminal." },
        { status: 403 }
      );
    }

    // Active staff credentials for secure offline verification
    const activeStaff = await db.staff.findMany({
      where: { active: true },
      select: {
        id: true,
        name: true,
        role: true,
        pinHash: true,
        maxOfflineHours: true,
      },
    });

    return NextResponse.json({
      success: true,
      timestamp: new Date().toISOString(),
      device: {
        id: device.id,
        deviceCode: device.deviceCode,
        name: device.name,
        branch: device.branch,
        allowOffline: device.allowOffline,
      },
      staff: activeStaff,
    });
  } catch (error) {
    console.error("Offline pack error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to generate offline credentials package." },
      { status: 500 }
    );
  }
}
