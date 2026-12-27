import type { Metadata } from "next";
import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import StoryStage from "@/components/landing/StoryStage";
import styles from "@/components/landing/landing.module.css";

export const metadata: Metadata = {
  title: "Keep your learning in one place",
};

export default function LandingPage() {
  return (
    <>
      <div className={styles.top}>
        <SiteHeader />
      </div>
      <main>
        <StoryStage />

        <section className={styles.end}>
          <h2 className={styles.h2}>Make your learning easier to return to.</h2>
          <p className={styles.text}>Start with one topic and one file.</p>
          <div className={styles.row}>
            <Link href="/signup" className={styles.btn}>Get started</Link>
          </div>
          <p className={styles.small}>
            Your content is processed by a third-party AI service that may use it to improve its products.
            Please don&apos;t add sensitive information. <Link href="/privacy" className="underline">Read the privacy page</Link>.
          </p>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}