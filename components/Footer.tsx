export default function Footer() {
  return (
    <footer className="mx-auto max-w-[720px] px-8 pb-12 max-[720px]:px-5">
      <div className="bg-border-default mb-6 h-px" />
      <div className="flex items-center justify-between">
        <span className="text-text-footer text-[11px]">
          Adrian Petersson &middot; {new Date().getFullYear()}
        </span>
        <span className="text-text-footer text-[11px]">
          Built with Next.js + Sanity
        </span>
      </div>
    </footer>
  );
}
