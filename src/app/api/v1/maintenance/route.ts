import { NextResponse } from "next/server";
import { maintenanceModeOn } from "@/lib/workspace-settings";

export const dynamic = "force-dynamic";

export async function GET() {
  const enabled = await maintenanceModeOn();
  return NextResponse.json(
    { enabled },
    {
      headers: {
        "Cache-Control": "no-store",
      },
    }
  );
}
