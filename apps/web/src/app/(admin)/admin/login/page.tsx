import type { Metadata } from "next";
import { Suspense } from "react";
import { Button } from "@/ui/Button";
import { Container } from "@/ui/Container";
import { Eyebrow } from "@/ui/Eyebrow";
import { TextField } from "@/ui/Field";
import { Notice } from "@/ui/Notice";
import { Sheet, SheetSection } from "@/ui/Sheet";
import { AdminHeader } from "../_components/AdminHeader";

export const metadata: Metadata = { title: "Sign in" };

type Params = Record<string, string | string[] | undefined>;

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/** What the last attempt amounted to, from the redirect /api/admin/login sent back. */
async function LoginNotice({ searchParams }: { searchParams: Promise<Params> }) {
  const params = await searchParams;
  const error = first(params.error);
  if (error === "wrong") {
    return (
      <Notice tone="danger" title="That password did not match">
        Check it and try again. After five tries in ten minutes the form locks for a while.
      </Notice>
    );
  }
  if (error === "limited") {
    const wait = Number(first(params.wait));
    const minutes = Number.isInteger(wait) && wait > 0 && wait <= 10 ? wait : 10;
    return (
      <Notice tone="danger" title="Too many attempts from this network">
        {`Wait ${minutes} ${minutes === 1 ? "minute" : "minutes"}, then try again.`}
      </Notice>
    );
  }
  if (error === "origin") {
    return (
      <Notice tone="warning" title="That sign in came from another site">
        It was refused. Open this page directly and sign in here.
      </Notice>
    );
  }
  if (first(params.signed_out) === "1") return <Notice tone="success">You are signed out.</Notice>;
  return null;
}

export default function AdminLoginPage({ searchParams }: PageProps<"/admin/login">) {
  return (
    <>
      <AdminHeader signedIn={false} />
      <main id="main" tabIndex={-1} className="flex-1 focus:outline-none">
        <Container width="prose" className="py-12 sm:py-20">
          <Sheet className="mx-auto max-w-md">
            <SheetSection className="flex flex-col gap-6">
              <div className="flex flex-col gap-2">
                <Eyebrow>Showmark team</Eyebrow>
                <h1 className="font-display text-3xl text-ink">Team dashboard</h1>
                <p className="text-base text-ink-soft">Visits, check-ins and the chain in one place. Only the team has the password.</p>
              </div>
              <Suspense fallback={null}>
                <LoginNotice searchParams={searchParams} />
              </Suspense>
              <form action="/api/admin/login" method="post" className="flex flex-col gap-5">
                <TextField id="password" name="password" type="password" label="Team password" autoComplete="current-password" required minLength={1} maxLength={200} />
                <Button type="submit" variant="primary" block>
                  Sign in
                </Button>
              </form>
            </SheetSection>
          </Sheet>
        </Container>
      </main>
    </>
  );
}
