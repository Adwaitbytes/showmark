import Link from "next/link";
import { Button } from "@/ui/Button";
import { Container } from "@/ui/Container";
import { Wordmark } from "@/ui/Wordmark";

/** The dashboard's own header: the mark, where you are, and sign out when signed in. No site navigation. */
export function AdminHeader({ signedIn }: { signedIn: boolean }) {
  return (
    <header className="border-b border-rule-soft">
      <Container width="wide" className="flex min-h-16 flex-wrap items-center justify-between gap-x-6 gap-y-2 py-3">
        <div className="flex items-center gap-4">
          <Link href="/" className="inline-flex min-h-11 items-center text-2xl" aria-label="Showmark home">
            <Wordmark />
          </Link>
          <span className="border-l border-rule-soft pl-4 text-sm text-ink-soft">Team dashboard</span>
        </div>
        {signedIn ? (
          <form action="/api/admin/logout" method="post">
            <Button type="submit" variant="quiet">
              Sign out
            </Button>
          </form>
        ) : null}
      </Container>
    </header>
  );
}
