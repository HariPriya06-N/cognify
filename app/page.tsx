import type { Metadata } from "next";
import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";

export const metadata: Metadata = {
  title: "Keep your learning in one place",
};

const steps = [
  {
    title: "Add",
    text: "Upload PDFs, save article and YouTube links, and write your own notes.",
  },
  {
    title: "Process",
    text: "Cognify reads your PDFs, articles and notes and gets them ready to search.",
  },
  {
    title: "Ask",
    text: "Ask a question and get an answer from your own material, with the sources shown.",
  },
  {
    title: "Track",
    text: "Mark what you finished. Continue takes you back to where you left off.",
  },
];

const audience = [
  {
    title: "Self-taught developers",
    text: "Tutorials, PDFs and articles in one workspace per skill, like React or Operating Systems.",
  },
  {
    title: "Students",
    text: "Lecture PDFs, textbook notes and your own summaries, ready to revise.",
  },
  {
    title: "Working professionals",
    text: "Learning a new tool for work? Find what you read last week without searching again.",
  },
];

const wrap = "mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 2xl:max-w-7xl";

export default function LandingPage() {
  return (
    <>
      <SiteHeader />
      <main>
        {/* Hero */}
        <section className={`${wrap} grid items-center gap-10 py-12 sm:py-16 lg:grid-cols-2 lg:gap-14 lg:py-24`}>
          <div>
            <p className="inline-block rounded-full bg-accent-soft px-3 py-1 text-sm font-semibold text-accent-ink">
              For people learning on their own
            </p>
            <h1 className="mt-4 text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
              Your learning, in one place.
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-8 text-muted">
              Keep your PDFs, links and notes together. Then ask questions and get answers
              taken only from your own material, so you stop searching and start revising.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/signup"
                className="flex min-h-11 items-center justify-center rounded-lg bg-accent px-6 text-base font-semibold text-white transition-colors duration-150 hover:bg-accent-hover"
              >
                Get started
              </Link>
              <Link
                href="/login"
                className="flex min-h-11 items-center justify-center rounded-lg border border-line-strong bg-surface px-6 text-base font-semibold text-ink transition-colors duration-150 hover:bg-sidebar"
              >
                Log in
              </Link>
            </div>
          </div>

          <div className="rounded-2xl border border-line bg-surface p-5 shadow-card-hover sm:p-6">
            <p className="text-sm font-semibold text-accent-ink">Example</p>
            <div className="mt-3 rounded-xl bg-sidebar p-3 text-sm">What is a closure?</div>
            <p className="mt-3 text-sm leading-6">
              A closure is a function that keeps access to the variables around it, even after
              the outer function has finished running.
            </p>
            <p className="mt-3 text-sm text-muted">
              Based on: JavaScript Study Guide, My closures note
            </p>
          </div>
        </section>

        {/* How it works */}
        <section className="border-y border-line bg-surface">
          <div className={`${wrap} py-12 sm:py-16`}>
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">How it works</h2>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {steps.map((step, i) => (
                <div key={step.title} className="rounded-xl border border-line bg-page p-5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-accent-soft text-sm font-semibold text-accent-ink">
                    {i + 1}
                  </div>
                  <h3 className="mt-3 text-lg font-semibold">{step.title}</h3>
                  <p className="mt-1 text-sm leading-6 text-muted">{step.text}</p>
                </div>
              ))}
            </div>
            <p className="mt-6 text-sm text-muted">
              AI answers work on PDFs, articles and notes. YouTube links are saved, but videos
              are not searchable yet.
            </p>
          </div>
        </section>

        {/* Who it is for */}
        <section className={`${wrap} py-12 sm:py-16`}>
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">Who it is for</h2>
          <div className="mt-8 grid gap-4 md:grid-cols-3">
            {audience.map((item) => (
              <div
                key={item.title}
                className="rounded-xl border border-line bg-surface p-5 shadow-card"
              >
                <h3 className="text-lg font-semibold">{item.title}</h3>
                <p className="mt-1 text-sm leading-6 text-muted">{item.text}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Privacy line + final call */}
        <section className="border-t border-line bg-surface">
          <div className={`${wrap} flex flex-col gap-6 py-12 sm:py-16 md:flex-row md:items-center md:justify-between`}>
            <div className="max-w-2xl">
              <h2 className="text-2xl font-bold tracking-tight">Be careful with private content</h2>
              <p className="mt-2 text-sm leading-6 text-muted">
                AI answers use Google&apos;s Gemini. On the free tier, Google may use the text you
                send to improve its products. Do not upload anything confidential.{" "}
                <Link href="/privacy" className="font-semibold text-accent-ink underline">
                  Read the privacy page
                </Link>
                .
              </p>
            </div>
            <Link
              href="/signup"
              className="flex min-h-11 shrink-0 items-center justify-center rounded-lg bg-accent px-6 text-base font-semibold text-white transition-colors duration-150 hover:bg-accent-hover"
            >
              Create your account
            </Link>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}




























// export default function LandingPage(){
//   return(
//     <>
//   "This is first Page after many days i wrote by myself. Happy and more to see . "
//   </>
//   );

  
// }