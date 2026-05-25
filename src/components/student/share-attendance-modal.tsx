/**
 * ShareAttendanceModal — WhatsApp Attendance Shareable Card (F8).
 *
 * Used on the STAFF side (student detail page) so the teacher can share
 * a student's attendance card with the parent on WhatsApp.
 *
 * Opens a Dialog showing the AttendanceCard and two action buttons:
 *  1. "Send to Parent on WhatsApp" — opens wa.me deep link
 *  2. "Copy Summary Text" — copies the text to clipboard with inline feedback
 *
 * Uses the staff hook useAttendanceForMonth (demo-aware via useAuth) so it
 * works correctly in both Demo Mode and Live Mode.
 * Does NOT import useStudentAttendanceForMonth.
 */
import { useState } from "react";
import { format } from "date-fns";
import { Share2, MessageCircle, Copy, Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { AttendanceCard } from "@/components/student/attendance-card";
import { buildAttendanceCardData, buildWhatsAppText } from "@/lib/attendance-utils";
import { useAttendanceForMonth } from "@/hooks/use-students";
import { useSchoolCalendar } from "@/hooks/use-school-calendar";

interface ShareAttendanceModalProps {
  studentId: string;
  studentName: string;
  studentClass: string;
  rollNumber?: string;
  /** Parent's WhatsApp number (digits only, e.g. "9876543210") */
  parentPhone?: string;
}

export function ShareAttendanceModal({
  studentId,
  studentName,
  studentClass,
  rollNumber,
  parentPhone,
}: ShareAttendanceModalProps) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  // Always use current month
  const month = format(new Date(), "yyyy-MM");

  // Staff-side hooks — useAttendanceForMonth is demo-aware (uses useAuth internally)
  const { data: allRecords = [], isLoading: recordsLoading } = useAttendanceForMonth(
    studentClass,
    month,
  );
  const { data: calendarEntries = [], isLoading: calLoading } = useSchoolCalendar(month);

  const isLoading = recordsLoading || calLoading;

  // Filter to just this student's records
  const records = (allRecords as Array<{ studentId?: string; date: string; status?: string }>)
    .filter((r) => r.studentId === studentId);

  const cardData = isLoading
    ? null
    : buildAttendanceCardData(
        studentName,
        studentClass,
        rollNumber,
        month,
        records,
        calendarEntries,
      );

  const handleWhatsApp = () => {
    if (!cardData) return;
    const text = buildWhatsAppText(cardData);
    // If parent phone is stored, open their chat directly; otherwise open share picker
    const number = parentPhone?.replace(/\D/g, "");
    const url = number
      ? `https://wa.me/91${number}?text=${encodeURIComponent(text)}`
      : `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleCopy = async () => {
    if (!cardData) return;
    const text = buildWhatsAppText(cardData);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback for devices that block clipboard API
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          id="share-attendance-btn"
          variant="outline"
          className="w-full rounded-xl gap-2"
        >
          <Share2 className="h-4 w-4" />
          Share Attendance Card
        </Button>
      </DialogTrigger>

      <DialogContent className="max-w-sm p-4 gap-4">
        <DialogHeader>
          <DialogTitle className="text-base">Share Attendance Card</DialogTitle>
        </DialogHeader>

        {/* Card preview */}
        {isLoading ? (
          <div className="flex items-center justify-center py-10 text-muted-foreground gap-2">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span className="text-sm">Loading attendance…</span>
          </div>
        ) : cardData ? (
          <>
            <AttendanceCard data={cardData} />

            {/* Action buttons */}
            <div className="flex flex-col gap-2 pt-1">
              <Button
                id="whatsapp-share-btn"
                className="gap-2 bg-[#25D366] hover:bg-[#1ebe5d] text-white font-semibold"
                onClick={handleWhatsApp}
              >
                <MessageCircle className="h-4 w-4" />
                {parentPhone ? `Send to Parent (${parentPhone})` : "Send via WhatsApp"}
              </Button>
              <Button
                id="copy-summary-btn"
                variant="outline"
                className="gap-2"
                onClick={handleCopy}
              >
                {copied ? (
                  <>
                    <Check className="h-4 w-4 text-green-600" />
                    <span className="text-green-700 dark:text-green-400">Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    Copy Summary Text
                  </>
                )}
              </Button>
            </div>

            {/* Hint */}
            <p className="text-[10px] text-muted-foreground text-center leading-relaxed">
              Take a screenshot of the card above to share as an image,
              or use the buttons to send text directly via WhatsApp.
            </p>
          </>
        ) : (
          <p className="text-sm text-muted-foreground text-center py-6">
            No attendance data found for this month.
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
}
