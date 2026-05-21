import { createFileRoute } from "@tanstack/react-router";
import { MoodMonitor } from "@/components/mood/mood-monitor";
import { PageHeader } from "@/components/common/page-header";

export const Route = createFileRoute("/_app/mood")({
  component: MoodPage,
});

function MoodPage() {
  return (
    <div className="space-y-5">
      <PageHeader
        title="Class Mood Monitor"
        subtitle="Detect classroom emotions in real time using AI expression recognition."
      />
      <MoodMonitor />
    </div>
  );
}
