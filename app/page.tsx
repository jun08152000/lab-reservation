"use client";

import { useEffect, useMemo, useState } from "react";

type Reservation = { dow: number; slot: "morning" | "night"; user_name: string };

const DOW_LABELS: Record<number, string> = { 1: "월", 2: "화", 3: "수", 4: "목", 5: "금", 6: "토", 7: "일" };
const SLOTS = [
  { key: "morning" as const, label: "아침 (09:00~21:00)" },
  { key: "night" as const, label: "저녁 (21:00~09:00)" },
];

export default function Page() {
  const [weekKey, setWeekKey] = useState("");
  const [users, setUsers] = useState<string[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [loading, setLoading] = useState(true);

  const map = useMemo(() => {
    const m = new Map<string, string>();
    for (const r of reservations) m.set(`${r.dow}-${r.slot}`, r.user_name);
    return m;
  }, [reservations]);

  async function load() {
    setLoading(true);
    const r = await fetch("/api/reservations", { cache: "no-store" });
    const data = await r.json();
    setWeekKey(data.weekKey);
    setUsers(data.users);
    setReservations(data.reservations ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function reserve(dow: number, slot: "morning" | "night") {
    const pick = prompt(`예약자 이름 입력: ${users.join(", ")}`);
    if (!pick) return;

    const res = await fetch("/api/reservations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dow, slot, user_name: pick }),
    });

    if (res.status === 409) {
      alert("이미 예약된 슬롯이야. 새로고침 후 확인해줘.");
      return;
    }
    if (!res.ok) {
      const e = await res.json().catch(() => ({}));
      alert("예약 실패: " + (e.error ?? "unknown"));
      return;
    }
    await load();
  }

  async function cancel(dow: number, slot: "morning" | "night", who: string) {
    if (!confirm(`${DOW_LABELS[dow]} ${slot === "morning" ? "아침" : "저녁"} 예약(${who}) 취소할까?`)) return;

    const res = await fetch("/api/reservations", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dow, slot }),
    });

    if (!res.ok) {
      const e = await res.json().catch(() => ({}));
      alert("취소 실패: " + (e.error ?? "unknown"));
      return;
    }
    await load();
  }

  return (
    <main style={{ fontFamily: "system-ui, -apple-system, Arial", padding: 16, maxWidth: 900, margin: "0 auto" }}>
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 12 }}>
        <h1 style={{ margin: 0 }}>장비 예약</h1>
        <div style={{ color: "#666", fontSize: 14 }}>
          {loading ? "불러오는 중..." : `주간키(일요일 기준): ${weekKey}`}
        </div>
      </header>

      <div style={{ marginTop: 10, color: "#444", fontSize: 14 }}>
        사용자: <b>원종서</b> / <b>황준연</b> / <b>강정완</b>
        <div style={{ color: "#777", marginTop: 4 }}>※ 매주 일요일 00:00(KST)부터 새 주로 자동 전환(week_key 방식)</div>
      </div>

      <div
        style={{
          marginTop: 14,
          display: "grid",
          gridTemplateColumns: "120px 1fr 1fr",
          gap: 10,
          alignItems: "stretch",
        }}
      >
        <div></div>
        <div style={{ fontWeight: 700, padding: "10px 0" }}>아침</div>
        <div style={{ fontWeight: 700, padding: "10px 0" }}>저녁</div>

        {Array.from({ length: 7 }, (_, i) => i + 1).map((dow) => (
          <Row
            key={dow}
            dow={dow}
            map={map}
            onReserve={reserve}
            onCancel={cancel}
          />
        ))}
      </div>
    </main>
  );
}

function Row({
  dow,
  map,
  onReserve,
  onCancel,
}: {
  dow: number;
  map: Map<string, string>;
  onReserve: (dow: number, slot: "morning" | "night") => void;
  onCancel: (dow: number, slot: "morning" | "night", who: string) => void;
}) {
  return (
    <>
      <div style={{ fontWeight: 700, padding: "10px 0" }}>{DOW_LABELS[dow]}요일</div>

      {SLOTS.map((s) => {
        const key = `${dow}-${s.key}`;
        const who = map.get(key);
        const reserved = Boolean(who);

        return (
          <button
            key={s.key}
            onClick={() => (reserved ? onCancel(dow, s.key, who!) : onReserve(dow, s.key))}
            style={{
              padding: 12,
              borderRadius: 12,
              border: "1px solid #ddd",
              background: reserved ? "#f7f7f7" : "#fff",
              textAlign: "left",
              cursor: "pointer",
            }}
            title={reserved ? "클릭하면 취소" : "클릭하면 예약"}
          >
            <div style={{ fontSize: 14 }}>{s.label}</div>
            <div style={{ marginTop: 6, fontSize: 12, color: "#666" }}>
              {reserved ? `예약: ${who}` : "비어있음 (클릭해서 예약)"}
            </div>
            {reserved && <div style={{ marginTop: 4, fontSize: 12, color: "#888" }}>클릭하면 취소</div>}
          </button>
        );
      })}
    </>
  );
}