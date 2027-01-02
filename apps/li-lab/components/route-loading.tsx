export function RouteLoading({ title }: { title: string }) {
  return (
    <main className="page narrow route-loading" aria-busy="true">
      <div className="meta" role="status">Opening {title}…</div>
      <div className="route-lines" aria-hidden="true" />
    </main>
  );
}
