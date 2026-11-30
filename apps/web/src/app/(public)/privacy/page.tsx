import type { Metadata } from "next";
import { Container } from "@/ui/Container";
import { PageShell } from "@/ui/PageShell";
import { Prose } from "@/ui/Prose";

export const metadata: Metadata = {
  title: "Privacy",
  description: "What Showmark counts about visits to this site, what it never collects, and how long it keeps it.",
};

export default function PrivacyPage() {
  return (
    <PageShell>
      <Container width="prose" className="pt-12 pb-8 sm:pt-16">
        <Prose>
          <h1>Privacy</h1>
          <p className="lead">
            We count visits to this site so we know whether Showmark works for the people using it. We do it ourselves,
            with no cookies and no outside trackers, and only the Showmark team can see the numbers.
          </p>

          <h2>What we count</h2>
          <ul>
            <li>Which pages you open, how long the tab is in front of you, and how far you scroll.</li>
            <li>Which links and buttons you press, by their visible label.</li>
            <li>
              Steps of a check-in, such as started, stamped or failed with an error code, and how long the stamp took.
            </li>
            <li>The site that sent you here and any utm tags on the link.</li>
            <li>
              Your rough location (country, region and city), device type, operating system, browser, screen size,
              language and time zone.
            </li>
            <li>Page errors and loading speed, so we can fix what is slow or broken.</li>
            <li>The public address of a wallet you connect, which anyone can already see on chain.</li>
          </ul>

          <h2>What we never collect</h2>
          <ul>
            <li>
              No cookies for counting. Your browser keeps a random visitor number in its own storage, and you can clear it
              at any time.
            </li>
            <li>
              No IP addresses are stored. We keep only a one-way scrambled form that changes every day, and use the
              address itself just to stop abuse.
            </li>
            <li>Nothing you type into a form, no pass keys, no signatures, and never the secret part of a door link.</li>
          </ul>

          <h2>If you prefer not to be counted</h2>
          <p>
            Turn on Do Not Track or Global Privacy Control in your browser. When either is on, nothing about your visit is
            counted at all.
          </p>

          <h2>How long we keep it</h2>
          <p>
            Visit records are deleted after 180 days. Check-ins themselves live on QIE, a public blockchain, and are not
            part of this.
          </p>

          <h2>Who can see it</h2>
          <p>
            Only the Showmark team, through a password protected dashboard. We do not sell it, share it or use it for
            advertising.
          </p>
        </Prose>
      </Container>
    </PageShell>
  );
}
