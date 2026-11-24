import Link from "next/link";

export default function Navbar() {
  return (
    <header className="border-b border-border">
      <nav aria-label="Main navigation" className="mx-auto max-w-5xl px-6 sm:px-10">
        <Link href="/" className="inline-flex min-h-12 items-center font-bold">
          Krishi Guide
        </Link>
      </nav>
    </header>
  );
}
