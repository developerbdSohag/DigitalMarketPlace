export default function GlobalLoading() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-canvas">
      <div className="h-9 w-9 animate-spin rounded-full border-3 border-line border-t-accent" />
      <p className="text-sm font-medium text-ink-muted">Loading PixelMart...</p>
    </div>
  );
}
