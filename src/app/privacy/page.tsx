import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/Header";
import { Sign } from "@/components/Sign";

export const metadata: Metadata = {
  title: "Privacy - PrepPilot",
  description: "What PrepPilot saves, who else gets it, and how to have it deleted.",
};

const CONTACT = "arunabal19166@gmail.com";

function Part({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="py-7 lg:flex lg:gap-6">
      <h2 className="shrink-0 text-xl font-bold lg:w-60">{title}</h2>
      <div className="mt-2 max-w-[65ch] space-y-3 text-lg lg:mt-0">{children}</div>
    </section>
  );
}

const List = ({ children }: { children: React.ReactNode }) => <ul className="list-disc space-y-2 pl-5">{children}</ul>;

/**
 * Public: src/proxy.ts lets signed-out visitors open this page. Google needs its address before it will publish the sign-in.
 * Everything here has to stay true, so change it when the app starts to save or send something new.
 */
export default function PrivacyPage() {
  return (
    <>
      <Header />
      <main className="flex-1">
        <Sign className="py-8 sm:py-12">
          <h1 className="headline text-6xl sm:text-7xl">Privacy</h1>
          <p className="mt-2 max-w-[46ch] text-lg sm:text-xl">What PrepPilot saves, who else gets it, and how to have it deleted.</p>
        </Sign>

        <div className="mx-auto w-full max-w-6xl px-5 pt-6 pb-14">
          <p className="text-muted">Last changed on 29 December 2026</p>
          <div className="mt-2 divide-y divide-rule">
            <Part title="What we save">
              <List>
                <li>Your email address. If you sign in with Google, also your name and a link to your profile photo.</li>
                <li>Each job description, and the brief made from it. A brief can quote short lines from your resume.</li>
                <li>Your interview dates, the questions you tick, and how each interview went, if you fill that in.</li>
                <li>A log of what was used and when, which AI answered, and any errors. It keeps people within the hourly limits and helps us fix problems.</li>
              </List>
            </Part>

            <Part title="What we don't save">
              <List>
                <li>Your resume file. We read it to make the brief, and then it&apos;s gone.</li>
                <li>Recordings of your voice.</li>
                <li>Your practice answers and scorecards.</li>
              </List>
              <p>There are no ads here, and nothing that follows you around the web.</p>
            </Part>

            <Part title="Signing in with Google">
              <p>
                Google tells us your name, your email address and where your profile photo is. We use them only to sign you
                in. We can&apos;t see your Gmail, contacts or files, and we never ask to.
              </p>
            </Part>

            <Part title="Who else gets it">
              <p>PrepPilot uses other companies to do its work. Each one gets only what it needs.</p>
              <List>
                <li>
                  <b>Google&apos;s AI, Gemini,</b> gets the job, the text of your resume, your practice answers and your
                  recordings. We use its free plan, so Google may use them to improve its products, and people there may
                  read them. Leave out anything private.
                </li>
                <li><b>Groq,</b> another AI service, may get the same text when Google&apos;s is busy. It never gets recordings.</li>
                <li><b>Tavily</b> gets the company name, and sometimes the role, to search the web.</li>
                <li>
                  <b>Logo.dev</b> gets a company&apos;s website address when your browser shows its logo. Your browser asks
                  it directly, so it also sees your IP address, and that you&apos;re on PrepPilot. It doesn&apos;t get your
                  name, your email or your brief. <a href="https://logo.dev" target="_blank" rel="noreferrer" className="text-link">Logos provided by Logo.dev</a>
                </li>
                <li><b>Supabase</b> keeps the accounts and briefs, on servers in Mumbai.</li>
                <li><b>Vercel</b> runs this website, so it handles everything you send here. It also sees details like your IP address.</li>
              </List>
              <p>We don&apos;t sell your data, or give it to anyone else.</p>
            </Part>

            <Part title="Who can read your briefs">
              <p>
                You can. Other people who use PrepPilot can&apos;t, because the database only shows each person their own.
                Whoever runs PrepPilot can open the database, to fix problems and delete accounts.
              </p>
            </Part>

            <Part title="In your browser">
              <p>
                Cookies keep you signed in. Your browser also remembers whether you chose light or dark, whether the
                interviewer is muted, and questions you&apos;ve ticked until they&apos;re saved.
              </p>
            </Part>

            <Part title="Getting it deleted">
              <p>
                We keep your briefs until you ask us to delete them. Email{" "}
                <a href={`mailto:${CONTACT}`} className="text-link wrap-anywhere font-semibold">{CONTACT}</a>{" "}
                from the address you sign in with, and we&apos;ll delete your account and everything saved with it. You can
                also ask what we have about you, or anything else about this page.
              </p>
            </Part>

            <Part title="If this changes">
              <p>We&apos;ll change this page, and the date at the top.</p>
            </Part>
          </div>
          <p className="mt-6">
            <Link href="/" className="text-link inline-block py-2 text-lg font-semibold">Back to PrepPilot</Link>
          </p>
        </div>
      </main>
    </>
  );
}
