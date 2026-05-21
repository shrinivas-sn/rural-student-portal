import { createFileRoute } from "@tanstack/react-router";
import { MoodMonitor } from "@/components/mood/mood-monitor";

export const Route = createFileRoute("/_app/mood")({
  component: MoodPage,
});

function MoodPage() {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-foreground md:text-2xl">
          Class Mood Monitor
        </h1>
        <p className="mt-0.5 text-sm text-muted-foreground">
          Detect classroom emotions in real time using AI expression recognition.
        </p>
      </div>
      <MoodMonitor />
    </div>
  );
}
