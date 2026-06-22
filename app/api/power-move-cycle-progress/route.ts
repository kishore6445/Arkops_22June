import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

function getAdminClient() {
  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error("Missing Supabase service role credentials")
  }

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

function toDateString(date: Date) {
  const year = date.getUTCFullYear()
  const month = String(date.getUTCMonth() + 1).padStart(2, "0")
  const day = String(date.getUTCDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const powerMoveIds = searchParams.get("powerMoveIds")

    if (!powerMoveIds) {
      return NextResponse.json(
        { error: "Missing powerMoveIds." },
        { status: 400 },
      )
    }

    const ids = powerMoveIds
      .split(",")
      .map((id) => id.trim())
      .filter(Boolean)

    if (ids.length === 0) {
      return NextResponse.json({ progress: [] })
    }

    const supabase = getAdminClient()

    const today = new Date()
    const endDate = toDateString(today)

    const startDate = new Date()
    startDate.setUTCDate(startDate.getUTCDate() - 90)
    const startDateStr = toDateString(startDate)

    const { data, error } = await supabase
      .from("power_move_tracking")
      .select("power_move_id, period_date, is_completed, actual")
      .in("power_move_id", ids)
      .gte("period_date", startDateStr)
      .lte("period_date", endDate)

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    const progressMap = new Map<string, number>()

    for (const row of data ?? []) {
      const isCompleted =
        row.is_completed === true || Number(row.actual ?? 0) > 0

      if (!isCompleted) continue

      progressMap.set(
        row.power_move_id,
        (progressMap.get(row.power_move_id) ?? 0) + 1,
      )
    }

    const progress = ids.map((id) => ({
      power_move_id: id,
      actual: progressMap.get(id) ?? 0,
    }))

    return NextResponse.json({ progress })
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unable to load cycle progress.",
      },
      { status: 500 },
    )
  }
}