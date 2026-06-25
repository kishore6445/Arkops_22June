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
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const powerMoveIds = searchParams.get("powerMoveIds")

    if (!powerMoveIds) {
      return NextResponse.json({ error: "Missing powerMoveIds." }, { status: 400 })
    }

    const ids = powerMoveIds
      .split(",")
      .map((id) => id.trim())
      .filter(Boolean)

    if (ids.length === 0) {
      return NextResponse.json({ progress: [] })
    }

    const supabase = getAdminClient()

    const { data: powerMoves, error: powerMovesError } = await supabase
      .from("power_moves")
      .select("id, start_date, end_date")
      .in("id", ids)

    if (powerMovesError) {
      return NextResponse.json({ error: powerMovesError.message }, { status: 500 })
    }

    const powerMoveMap = new Map(
      (powerMoves ?? []).map((pm) => [
        pm.id,
        {
          startDate: pm.start_date,
          endDate: pm.end_date,
        },
      ]),
    )

    const todayStr = toDateString(new Date())

    const { data, error } = await supabase
      .from("power_move_tracking")
      .select("power_move_id, period_date, is_completed, actual, target")
      .in("power_move_id", ids)
      .lte("period_date", todayStr)

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    const progressMap = new Map<string, number>()

    for (const row of data ?? []) {
      const powerMove = powerMoveMap.get(row.power_move_id)
      if (!powerMove) continue

      if (powerMove.startDate && row.period_date < powerMove.startDate) continue
      if (powerMove.endDate && row.period_date > powerMove.endDate) continue

     // const isDailyRow = Number(row.target ?? 0) === 1
      const isCompleted = row.is_completed === true || Number(row.actual ?? 0) > 0

      if ( !isCompleted) continue

      // progressMap.set(row.power_move_id, (progressMap.get(row.power_move_id) ?? 0) + 1)
      progressMap.set(
  row.power_move_id,
  (progressMap.get(row.power_move_id) ?? 0) + Number(row.actual ?? 0),)
    }

    const progress = ids.map((id) => ({
      power_move_id: id,
      actual: progressMap.get(id) ?? 0,
    }))

    return NextResponse.json({ progress })
  } catch (error) {
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Unable to load cycle progress.",
      },
      { status: 500 },
    )
  }
}