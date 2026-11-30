import { Link, NavLink, Outlet } from "react-router";
import { MarketError } from "../marketplace/ui";
import { useAdminPayments } from "./data";

export function AdminWorkspace() {
  return (
    <div className="site-width grower-workspace">
      <nav className="grower-nav" aria-label="Admin workspace">
        <NavLink end to="/admin">
          Overview
        </NavLink>
        <NavLink to="/admin/verification">Factory verification</NavLink>
        <NavLink to="/admin/payments">Payment oversight</NavLink>
        <NavLink to="/admin/orders">Order oversight</NavLink>
        <NavLink to="/admin/listings">Listing oversight</NavLink>
      </nav>
      <div className="min-w-0">
        <Outlet />
      </div>
    </div>
  );
}

export function AdminOverview() {
  const settlements = useAdminPayments(1, 1);
  return (
    <>
      <header className="grower-heading">
        <h1>Admin dashboard</h1>
        <p>Review factory applications and monitor marketplace settlements.</p>
      </header>
      <section className="grower-section" aria-label="Administrative overview">
        <div className="market-grid">
          <article className="market-card space-y-3">
            <h2>Factory verification</h2>
            <p>
              Look up an application by factory account ID and review its
              decision history.
            </p>
            <Link className="button button-outline" to="/admin/verification">
              Review factory
            </Link>
          </article>
          <article className="market-card space-y-3">
            <h2>Payment settlements</h2>
            {settlements.isPending ? (
              <p role="status">Loading settlement total…</p>
            ) : settlements.isError ? (
              <MarketError
                error={settlements.error}
                retry={() => void settlements.refetch()}
              />
            ) : (
              <p className="text-2xl font-semibold tabular-nums">
                {settlements.data.total.toLocaleString("en-BD")} settlements
              </p>
            )}
            <Link className="button button-outline" to="/admin/payments">
              View settlements
            </Link>
          </article>
        </div>
      </section>
    </>
  );
}
