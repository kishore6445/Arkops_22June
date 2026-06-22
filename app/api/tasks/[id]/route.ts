import { NextResponse } from "next/server"
import { createSupabaseServerClient } from "@/lib/supabase/server"

type UpdateTaskPayload = {
  status?: "pending" | "done"
  title?: string
  dueDate?: string
  ownerName?: string | null
  priority?: "low" | "medium" | "high"
}

export async function PATCH(request: Request,   context: { params: Promise<{ id: string }> }) {
  try {
      const { id: taskId } = await context.params
    if (!taskId) {
      return NextResponse.json({ error: "Task id is required." }, { status: 400 })
    }

    const payload = (await request.json()) as UpdateTaskPayload
    const updates: any = {}

    if (payload.status) {
      const normalizedStatus = payload.status === "done" ? "completed" : payload.status
      updates.status = normalizedStatus
      updates.completed_at = normalizedStatus === "completed" ? new Date().toISOString() : null
    }

    if (payload.title !== undefined) updates.title = payload.title
    if (payload.dueDate !== undefined) updates.due_date = payload.dueDate
    if (payload.ownerName !== undefined) updates.owner_name = payload.ownerName
    if (payload.priority !== undefined) updates.priority = payload.priority

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ error: "No update fields provided." }, { status: 400 })
    }

    const supabase = createSupabaseServerClient() || null
    if (!supabase) {
      return NextResponse.json({ error: "Supabase not configured on server." }, { status: 500 })
    }

    const { data, error } = await supabase
      .from("tasks")
      .update(updates)
      .eq("id", taskId)
      .select("*")
      .single()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    return NextResponse.json({ task: data }, { status: 200 })
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unexpected error"
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
