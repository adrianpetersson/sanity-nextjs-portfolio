import IslandCanvas from "@/components/IslandCanvas";

export default function Home() {
  return (
    <main className="h-dvh w-full overflow-hidden bg-[#8cc8ea]">
      <IslandCanvas />
      <div className="pointer-events-none fixed bottom-6 left-6 text-white drop-shadow-[0_1px_8px_rgba(0,0,0,0.35)] sm:bottom-10 sm:left-10">
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
          Adrian Petersson
        </h1>
        <p className="mt-1 text-sm text-white/80">
          Frontend &amp; UX · drag to look around
        </p>
      </div>
    </main>
  );
}
