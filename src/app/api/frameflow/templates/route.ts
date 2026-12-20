import { NextResponse } from "next/server";
import { createClient } from "@/utils/supabase/server";

export async function GET() {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("templates")
      .select(
        "id, slug, name, description, r2_path, thumbnail_url, preview_url, source_url, engine, aspect_ratio, duration, price, is_active, created_at, updated_at"
      )
      .eq("is_active", true)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching templates from Supabase:", error);
      return NextResponse.json({ templates: [], error: error.message }, { status: 500 });
    }

    return NextResponse.json({ templates: data || [] });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Failed to load templates";
    return NextResponse.json({ templates: [], error: message }, { status: 500 });
  }
}
