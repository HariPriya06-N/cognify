import Link from "next/link";
import Image from "next/image";

type Props = {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer: React.ReactNode;
  headline?: string[];
};

const points = [
  "Keep your files, links and notes in one workspace",
  "Ask questions and see which sources were used",
  "Continue where you left off",
];

function Brand() {
  return (
    <Link href="/" className="inline-flex items-center gap-2.5">
      <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-white">
        <Image src="/logo.svg" alt="" width={28} height={28} />
      </span>
      <span className="font-display text-xl font-extrabold">Cognify</span>
    </Link>
  );
}

export default function AuthLayout({ title, subtitle, children, footer, headline = ["Build knowledge", "that stays with you."] }: Props) {
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-2 lg:bg-surface">
      {/* Brand panel: laptops only */}
      <aside className="hidden bg-linear-to-br from-[#140d4a] via-accent to-[#2b2170] p-12 text-white lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col xl:px-20">
        <div>
          <Brand />
        </div>
        <div className="my-auto max-w-lg">
          <p className="font-display text-4xl font-extrabold leading-tight xl:text-5xl">
            {headline.map((line) => (
              <span key={line} className="block">{line}</span>
            ))}
          </p>
          <ul className="mt-10 space-y-5 text-lg text-white/85">
            {points.map((point) => (
              <li key={point} className="flex items-center gap-4">
                <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-sm">
                  ✓
                </span>
                {point}
              </li>
            ))}
          </ul>
        </div>
      </aside>

      {/* Form side */}
      <div className="flex min-h-screen flex-col">
        <header className="px-4 py-5 text-accent sm:px-6 lg:hidden">
          <Brand />
        </header>
        <main className="flex flex-1 items-start justify-center px-4 pb-16 pt-4 sm:items-center lg:px-8 lg:py-12">
          <div className="w-full max-w-md">
            <div className="rounded-xl border border-line bg-surface p-6 shadow-card sm:p-8 lg:border-0 lg:p-0 lg:shadow-none">
              <h1 className="font-display text-2xl font-extrabold text-accent lg:text-4xl">{title}</h1>
              <p className="mt-2 text-sm text-muted lg:text-base">{subtitle}</p>
              <div className="mt-6 lg:mt-8">{children}</div>
            </div>
            <p className="mt-5 text-center text-sm text-muted">{footer}</p>
          </div>
        </main>
      </div>
    </div>
  );
}