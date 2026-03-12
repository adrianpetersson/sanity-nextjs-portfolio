export default function Footer() {
  return (
    <footer className="mx-auto max-w-[720px] px-8 pb-12 max-[720px]:px-5">
      <div className="mb-6 h-px bg-border-default" />
      <div className="flex items-center justify-between">
        <span className="text-[11px] text-text-footer">
          Adrian Petersson &middot; {new Date().getFullYear()}
        </span>
        <span className="text-[11px] text-text-footer">
          Built with Next.js + Sanity
        </span>
      </div>
    </footer>
  );
}
