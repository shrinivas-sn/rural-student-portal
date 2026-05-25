/**
 * ShareAttendanceModal — WhatsApp Attendance Shareable Card (F8).
 *
 * Opens a Dialog showing the AttendanceCard and two action buttons:
 *  1. "Send to Parent on WhatsApp" — opens wa.me deep link
 *  2. "Copy Summary Text" — copies the text to clipboard with toast feedback
 *
 * Fetches its own data using existing hooks (no new Firestore collections).
 * studentPortal safe — does NOT use useAuth() or getCollectionName().
 */
import { useState } from "react";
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
import { useStudentAttendanceForMonth } from "@/hooks/use-student-data";
import { useSchoolCalendar } from "@/hooks/use-school-calendar";

interface ShareAttendanceModalProps {
  studentId: string;
  studentName: string;
  studentClass: string;
  rollNumber?: string;
  /** "yyyy-MM" — the month currently being viewed */
  month: string;
}

export function ShareAttendanceModal({
  studentId,
  studentName,
  studentClass,
  rollNumber,
  month,
}: ShareAttendanceModalProps) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const { data: records = [], isLoading: recordsLoading } = useStudentAttendanceForMonth(
    studentId,
    month,
  );
  const { data: calendarEntries = [], isLoading: calLoading } = useSchoolCalendar(month);

  const isLoading = recordsLoading || calLoading;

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
    const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleCopy = async () => {
    if (!cardData) return;
    const text = buildWhatsAppText(cardData);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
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
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          id="share-attendance-btn"
          variant="outline"
          size="sm"
          className="gap-1.5 text-xs"
        >
          <Share2 className="h-3.5 w-3.5" />
          Share Card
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
                Send to Parent on WhatsApp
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
