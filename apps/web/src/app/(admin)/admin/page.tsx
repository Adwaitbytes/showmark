import { Suspense } from "react";
import { AdminHeader } from "./_components/AdminHeader";
import { Dashboard, DashboardSkeleton } from "./_components/Dashboard";

export default function AdminPage({ searchParams }: PageProps<"/admin">) {
  return (
    <Suspense
      fallback={
        <>
          <AdminHeader signedIn={false} />
          <main id="main" tabIndex={-1} className="flex-1 focus:outline-none">
            <DashboardSkeleton />
          </main>
        </>
      }
    >
      <Dashboard searchParams={searchParams} />
    </Suspense>
  );
}
