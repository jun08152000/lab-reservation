// app/api/reservations/route.ts
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabaseAdmin";
import { getWeekKeyKST } from "@/lib/weekKey";

const USERS = ["원종서", "황준연", "강정완"] as const;
type Slot = "morning" | "night";

function bad(msg: string, status = 400) {
  return NextResponse.json({ error: msg }, { status });
}

// GET: 이번 주 예약 전체
export async function GET() {
  const weekKey = getWeekKeyKST();

  const { data, error } = await supabaseAdmin
    .from("reservations")
    .select("dow,slot,user_name")
    .eq("week_key", weekKey);

  if (error) return bad(error.message, 500);

  return NextResponse.json({
    weekKey,
    users: USERS,
    reservations: data ?? [],
  });
}

// POST: 예약 생성
export async function POST(req: Request) {
  const weekKey = getWeekKeyKST();
  const body = await req.json().catch(() => ({}));

  const dow = Number(body.dow);
  const slot = body.slot as Slot;
  const userName = String(body.user_name ?? "");

  if (![1, 2, 3, 4, 5, 6, 7].includes(dow)) return bad("dow must be 1..7");
  if (slot !== "morning" && slot !== "night") return bad("slot must be morning|night");
  if (!USERS.includes(userName as any)) return bad("invalid user_name");

  const { error } = await supabaseAdmin.from("reservations").insert({
    week_key: weekKey,
    dow,
    slot,
    user_name: userName,
  });

  // unique index 충돌이면 "이미 예약됨"
  if (error) {
    const msg = error.message.toLowerCase();
    if (msg.includes("duplicate") || msg.includes("unique") || msg.includes("uniq_slot")) {
      return bad("slot already reserved", 409);
    }
    return bad(error.message, 500);
  }

  return NextResponse.json({ ok: true });
}

// DELETE: 슬롯 예약 취소
export async function DELETE(req: Request) {
  const weekKey = getWeekKeyKST();
  const body = await req.json().catch(() => ({}));

  const dow = Number(body.dow);
  const slot = body.slot as Slot;

  if (![1, 2, 3, 4, 5, 6, 7].includes(dow)) return bad("dow must be 1..7");
  if (slot !== "morning" && slot !== "night") return bad("slot must be morning|night");

  const { error, count } = await supabaseAdmin
    .from("reservations")
    .delete({ count: "exact" })
    .eq("week_key", weekKey)
    .eq("dow", dow)
    .eq("slot", slot);

  if (error) return bad(error.message, 500);

  return NextResponse.json({ ok: true, deleted: count ?? 0 });
}