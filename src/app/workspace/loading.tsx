export default function WorkspaceLoading() {
  return (
    <div className="mx-auto max-w-5xl animate-pulse" role="status" aria-label="Loading">
      <div className="h-14 w-2/3 max-w-md rounded-2xl bg-white/10" />
      <div className="mt-6 h-64 rounded-[2rem] bg-white/7" />
      <div className="mt-4 h-32 rounded-[2rem] bg-white/5" />
    </div>
  );
}
