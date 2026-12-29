import type { Metadata } from "next";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";

export const metadata: Metadata = {
  title: "Privacy",
};

const sections = [
  {
    title: "What Cognify stores",
    text: "Your email address, your display name and a scrambled (hashed) version of your password. Your workspaces, notes, links and uploaded PDF, Word and TXT files. The text of your material, cut into pieces with number codes so it can be searched. Your saved AI chats.",
  },
  {
    title: "What is sent to Google",
    text: "To answer a question, make a summary or prepare your material for search, Cognify sends your question and the relevant parts of your own material to Google's Gemini service. On Gemini's free tier, Google may use this content to improve its products, and people at Google may read it. Please do not upload confidential, personal or work-secret material.",
  },
  {
    title: "Emails we send",
    text: "Cognify emails you a 6-digit code when you sign up or reset your password. An outside email service delivers it, so that service handles your email address and the message.",
  },
  {
    title: "Who can see your content",
    text: "Other Cognify users cannot see your workspaces, notes, files or chats. Cognify is a personal project, and the person who runs it can technically reach the database.",
  },
  {
    title: "Cookies",
    text: "One cookie that keeps you logged in for 7 days. There is no advertising and no tracking.",
  },
  {
    title: "Deleting your content",
    text: "Deleting a workspace removes its notes, resources, uploaded files and AI chats. You can also delete your whole account from the Account page. This removes your login details, workspaces, notes, files and chats.",
  },
  {
    title: "Age",
    text: "Cognify is not meant for people under 18.",
  },
];

export default function PrivacyPage() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
        <h1 className="font-display text-3xl font-extrabold text-accent sm:text-4xl">Privacy</h1>
        <p className="mt-3 text-base leading-7 text-muted">
          Short and plain: what Cognify keeps, and what leaves it.
        </p>
        <div className="mt-8 space-y-8">
          {sections.map((section) => (
            <section key={section.title}>
              <h2 className="text-xl font-semibold">{section.title}</h2>
              <p className="mt-2 text-base leading-7 text-muted">{section.text}</p>
            </section>
          ))}
        </div>
      </main>
      <SiteFooter />
    </>
  );
}