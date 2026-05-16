import { createFileRoute } from "@tanstack/react-router";
import { MoodMonitor } from "@/components/mood/mood-monitor";

export const Route = createFileRoute("/_app/mood")({
  component: MoodPage,
});

function MoodPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Class Mood Monitor</h1>
        <p className="text-sm text-muted-foreground">
          Detect classroom emotions in real time using AI expression recognition.
        </p>
      </div>
      <MoodMonitor />
    </div>
  );
}
