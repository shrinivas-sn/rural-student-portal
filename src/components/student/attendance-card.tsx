/**
 * AttendanceCard — pure presentational component.
 *
 * Accepts pre-computed AttendanceCardData and renders a styled,
 * screenshot-friendly attendance summary card.
 *
 * No hooks. No Firestore. No side effects.
 * Reusable for: student portal share modal, future PDF export, admin dashboard.
 */
import type { AttendanceCardData } from "@/lib/attendance-utils";

interface AttendanceCardProps {
  data: AttendanceCardData;
}

function getStatusInfo(pct: number): { emoji: string; label: string; color: string; bg: string; bar: string } {
  if (pct >= 85) return { emoji: "🟢", label: "Excellent", color: "#15803d", bg: "#f0fdf4", bar: "#22c55e" };
  if (pct >= 75) return { emoji: "🟡", label: "Needs Attention", color: "#a16207", bg: "#fefce8", bar: "#eab308" };
  return { emoji: "🔴", label: "Critical", color: "#b91c1c", bg: "#fef2f2", bar: "#ef4444" };
}

export function AttendanceCard({ data }: AttendanceCardProps) {
  const status = getStatusInfo(data.percentage);

  return (
    <div
      id="attendance-card"
      style={{
        background: "linear-gradient(135deg, #1e293b 0%, #0f172a 100%)",
        borderRadius: "16px",
        padding: "20px",
        fontFamily: "'Inter', 'Segoe UI', system-ui, sans-serif",
        color: "#f8fafc",
        maxWidth: "100%",
        boxSizing: "border-box",
      }}
    >
      {/* Header */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "16px" }}>
        <div>
          <div style={{ fontSize: "10px", fontWeight: 600, letterSpacing: "0.1em", color: "#94a3b8", textTransform: "uppercase", marginBottom: "2px" }}>
            GHS Kotabagi Student Portal
          </div>
          <div style={{ fontSize: "16px", fontWeight: 700, color: "#f8fafc" }}>
            Attendance Report
          </div>
        </div>
        <div style={{
          background: status.bg,
          color: status.color,
          borderRadius: "8px",
          padding: "6px 10px",
          textAlign: "center",
        }}>
          <div style={{ fontSize: "20px", lineHeight: 1 }}>{status.emoji}</div>
          <div style={{ fontSize: "9px", fontWeight: 700, marginTop: "2px", color: status.color }}>{status.label}</div>
        </div>
      </div>

      {/* Student Info */}
      <div style={{
        background: "rgba(255,255,255,0.06)",
        borderRadius: "10px",
        padding: "12px",
        marginBottom: "14px",
      }}>
        <div style={{ fontSize: "15px", fontWeight: 700, color: "#f1f5f9", marginBottom: "4px" }}>
          {data.studentName}
        </div>
        <div style={{ fontSize: "12px", color: "#94a3b8", display: "flex", gap: "12px" }}>
          <span>🏫 Class {data.studentClass}</span>
          {data.rollNumber && <span>📋 Roll {data.rollNumber}</span>}
          <span>📅 {data.monthLabel}</span>
        </div>
      </div>

      {/* Attendance % + Progress Bar */}
      <div style={{ marginBottom: "14px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: "6px" }}>
          <span style={{ fontSize: "11px", color: "#94a3b8", fontWeight: 500 }}>Attendance</span>
          <span style={{ fontSize: "24px", fontWeight: 800, color: status.bar, lineHeight: 1 }}>
            {data.percentage}%
          </span>
        </div>
        {/* Progress track */}
        <div style={{ height: "6px", borderRadius: "99px", background: "rgba(255,255,255,0.1)", overflow: "hidden" }}>
          <div style={{
            height: "100%",
            width: `${data.percentage}%`,
            borderRadius: "99px",
            background: status.bar,
            transition: "width 0.4s ease",
          }} />
        </div>
      </div>

      {/* Stats Grid */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4,1fr)", gap: "8px" }}>
        {[
          { emoji: "✅", label: "Present", value: data.presentDays, color: "#4ade80" },
          { emoji: "❌", label: "Absent", value: data.absentDays, color: "#f87171" },
          { emoji: "🎌", label: "Holidays", value: data.holidayDays, color: "#94a3b8" },
          { emoji: "📆", label: "Working", value: data.totalWorkingDays, color: "#60a5fa" },
        ].map(({ emoji, label, value, color }) => (
          <div key={label} style={{
            background: "rgba(255,255,255,0.06)",
            borderRadius: "8px",
            padding: "8px 6px",
            textAlign: "center",
          }}>
            <div style={{ fontSize: "13px", marginBottom: "3px" }}>{emoji}</div>
            <div style={{ fontSize: "16px", fontWeight: 700, color, lineHeight: 1 }}>{value}</div>
            <div style={{ fontSize: "9px", color: "#64748b", marginTop: "2px", fontWeight: 500 }}>{label}</div>
          </div>
        ))}
      </div>

      {/* Footer */}
      <div style={{ marginTop: "12px", textAlign: "center", fontSize: "9px", color: "#475569" }}>
        GHS Kotabagi · Government High School, Kotabagi
      </div>
    </div>
  );
}
