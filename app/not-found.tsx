import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-[#0F0F0E] text-[#F4F3EF] px-6 text-center">
      <p className="font-mono text-xs text-[#6BC2C5]">404</p>
      <h1 className="text-2xl sm:text-3xl font-semibold tracking-[-0.02em]">
        This page drifted off the 2027 roadmap.
      </h1>
      <p className="max-w-md text-sm text-[#B9B7B0]">
        The page you are looking for does not exist. Head back to the member dashboard or the
        community landing page.
      </p>
      <div className="flex items-center gap-4 pt-2">
        <Link
          href="/dashboard"
          className="tactile-btn inline-flex min-h-[44px] items-center rounded-full bg-[#F4F3EF] px-5 py-2.5 text-sm font-medium text-[#0F0F0E] hover:bg-white"
        >
          Dashboard
        </Link>
        <Link
          href="/"
          className="link-sweep text-sm font-medium text-[#B9B7B0] hover:text-[#F4F3EF] transition-colors"
        >
          Landing page
        </Link>
      </div>
    </div>
  );
}
