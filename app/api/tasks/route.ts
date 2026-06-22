import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"
import { createSupabaseServerClient } from "@/lib/supabase/server"

type CreateTaskPayload = {
  title: string
  dueDate: string
  ownerId?: string | null
  ownerName?: string | null
  priority?: "low" | "medium" | "high"
  status?: "pending" | "completed"
  linkedPowerMoveId?: string | null
  brandSlug?: string | null
  departmentSlug?: string | null
}

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as CreateTaskPayload

    if (!payload?.title || !payload?.dueDate) {
      return NextResponse.json({ error: "title and dueDate are required" }, { status: 400 })
    }

    const supabase = createSupabaseServerClient() || null
    if (!supabase) {
      return NextResponse.json({ error: "Supabase not configured on server." }, { status: 500 })
    }

    // Resolve brand id from company_brands
    let brandId: string | null = null
    if (payload.brandSlug) {
      const { data: companyBrands } = await supabase
        .from("company_brands")
        .select("id")
        .eq("brand_slug", payload.brandSlug)
        .limit(1)
      brandId = companyBrands && companyBrands[0]?.id ? companyBrands[0].id : null
    }
    if (!brandId) {
      const { data: companyBrands } = await supabase.from("company_brands").select("id").limit(1)
      brandId = companyBrands && companyBrands[0]?.id ? companyBrands[0].id : null
    }

    // Resolve department id
    let departmentId: string | null = null
    if (payload.departmentSlug) {
      const { data: depts } = await supabase.from("departments").select("id").eq("slug", payload.departmentSlug).limit(1)
      departmentId = depts && depts[0]?.id ? depts[0].id : null
    }
    if (!departmentId) {
      const { data: depts } = await supabase.from("departments").select("id").limit(1)
      departmentId = depts && depts[0]?.id ? depts[0].id : null
    }

    if (!brandId || !departmentId) {
      return NextResponse.json({ error: "No brand or department found in database. Please ensure seed data exists." }, { status: 400 })
    }

    const insertRow: any = {
      brand_id: brandId,
      department_id: departmentId,
      title: payload.title,
      due_date: payload.dueDate,
      owner_id: payload.ownerId ?? null,
      owner_name: payload.ownerName ?? null,
      priority: payload.priority ?? "medium",
      status: payload.status ?? "pending",
      linked_power_move_id: payload.linkedPowerMoveId ?? null,
    }

    const { data, error } = await supabase.from("tasks").insert(insertRow).select("*").single()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    return NextResponse.json({ task: data }, { status: 200 })
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unexpected error"
    return NextResponse.json({ error: message }, { status: 500 })
  }
}

export async function GET() {
  try {
    const supabase = createSupabaseServerClient() || null
    if (!supabase) {
      return NextResponse.json({ tasks: [] })
    }

    const { data: tasks, error } = await supabase
      .from("tasks")
      .select("id, title, owner_name, owner_id, status, priority, due_date")
      .order("created_at", { ascending: false })

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 })
    }

    return NextResponse.json({ tasks: tasks || [] }, { status: 200 })
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unexpected error"
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
