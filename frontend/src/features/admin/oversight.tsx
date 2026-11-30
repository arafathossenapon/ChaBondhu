import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router";
import { useSession } from "../auth/session-context";
import { validId, type Listing } from "../marketplace/contracts";
import { day, kg, LoadingCards, MarketError, Status } from "../marketplace/ui";
import { useAdminQuery } from "./data";
import { Decision } from "./decision";
import { Lookup, useLookup } from "./lookup";

export function OrderOversight() {
  const lookup = useLookup();
  return (
    <>
      <header className="grower-heading">
        <h1>Order oversight</h1>
        <p>View an order, pickup, and settlement by order ID.</p>
      </header>
      <section className="grower-section" aria-label="Order lookup">
        <Lookup label="Order ID" {...lookup} />
        {validId(lookup.id) && (
          <Link
            className="button button-outline self-start"
            to={`/admin/orders/${lookup.id}`}
          >
            Open order #{lookup.id}
          </Link>
        )}
      </section>
    </>
  );
}

export function ListingOversight() {
  const lookup = useLookup();
  return (
    <>
      <header className="grower-heading">
        <h1>Listing oversight</h1>
        <p>
          Look up a harvest listing by ID or browse active listings by tea grade
          and district.
        </p>
        <Link
          className="button button-outline self-start"
          to="/marketplace/listings"
        >
          Browse active listings
        </Link>
      </header>
      <section className="grower-section" aria-label="Listing lookup">
        <Lookup label="Listing ID" {...lookup} />
        {validId(lookup.id) && <ListingReview key={lookup.id} id={lookup.id} />}
      </section>
    </>
  );
}

function ListingReview({ id }: { id: string }) {
  const path = "/listings/" + id;
  const listing = useAdminQuery<Listing>(path);
  const { request, session } = useSession();
  const client = useQueryClient();
  const [notice, setNotice] = useState("");
  if (listing.isPending) return <LoadingCards />;
  if (listing.isError)
    return (
      <MarketError error={listing.error} retry={() => void listing.refetch()} />
    );
  const row = listing.data;
  return (
    <article className="market-card space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2>
          Listing #{row.id} · {row.teaGrade}
        </h2>
        <Status status={row.status} />
      </div>
      {!row.isActive && <p>Deactivated</p>}
      {notice && <p role="status">{notice}</p>}
      <dl className="market-facts">
        {row.farmerProfile && (
          <div>
            <dt>Grower</dt>
            <dd>
              {row.farmerProfile.gardenName} · {row.farmerProfile.district}
            </dd>
          </div>
        )}
        <div>
          <dt>Estimated harvest</dt>
          <dd>{kg(row.estimatedQuantityKg)}</dd>
        </div>
        <div>
          <dt>Expected harvest</dt>
          <dd>{day(row.expectedHarvestDate)}</dd>
        </div>
        <div>
          <dt>Collection location</dt>
          <dd>{row.collectionLocation}</dd>
        </div>
      </dl>
      {row.isActive && !notice && (
        <Decision
          title="Deactivate listing"
          description={`Deactivate listing #${row.id} and close its pending order requests?`}
          save={async () => {
            const result = await request<{ message: string }>(path, {
              method: "DELETE",
            });
            setNotice(result.message);
            await Promise.all([
              listing.refetch(),
              client.invalidateQueries({
                queryKey: ["marketplace", session?.account.id],
              }),
            ]);
          }}
        />
      )}
    </article>
  );
}
