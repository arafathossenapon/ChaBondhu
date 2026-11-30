import { useState } from "react";
import { useSession } from "../auth/session-context";
import { ApiError } from "../../shared/api/api-error";
import { validId } from "../marketplace/contracts";
import { LoadingCards, MarketError, Status } from "../marketplace/ui";
import { paymentTimestamp } from "../payments/data";
import { useAdminQuery } from "./data";
import { Decision } from "./decision";
import { Lookup, useLookup } from "./lookup";

type Review = {
  factoryProfile: {
    id: number;
    userId: number;
    factoryName: string;
    representativeName: string;
    district: string;
    upazila: string;
    address: string | null;
    verificationStatus: "PENDING" | "VERIFIED" | "REJECTED";
    verifiedAt: string | null;
  };
  reviews: {
    id: number;
    decision: "VERIFIED" | "REJECTED";
    reason: string | null;
    reviewedByAdminId: number;
    createdAt: string;
  }[];
};

export function FactoryVerification() {
  const lookup = useLookup();
  return (
    <>
      <header className="grower-heading">
        <h1>Factory verification</h1>
        <p>
          Find a factory by its user account ID to review its profile and
          decisions.
        </p>
      </header>
      <section className="grower-section" aria-label="Factory review">
        <Lookup label="Factory account ID" {...lookup} />
        {validId(lookup.id) ? (
          <FactoryReview key={lookup.id} id={lookup.id} />
        ) : (
          <p>Enter a valid factory account ID to begin.</p>
        )}
      </section>
    </>
  );
}

function FactoryReview({ id }: { id: string }) {
  const path = "/admin/users/" + id;
  const review = useAdminQuery<Review>(path + "/factory-verification");
  const { request } = useSession();
  const [notice, setNotice] = useState("");
  const [conflict, setConflict] = useState("");

  async function decide(
    action: "verify" | "reject-verification",
    reason?: string,
  ) {
    setConflict("");
    try {
      const result = await request<{ message: string }>(path + "/" + action, {
        method: "PATCH",
        body: reason ? { reason } : undefined,
      });
      setNotice(result.message);
      await review.refetch();
    } catch (error) {
      if (error instanceof ApiError && [404, 409].includes(error.status ?? 0)) {
        setConflict(error.message);
        await review.refetch();
      }
      throw error;
    }
  }

  return (
    <>
      {notice && <p role="status">{notice}</p>}
      {conflict &&
        review.data?.factoryProfile.verificationStatus !== "PENDING" && (
          <p role="alert">{conflict}</p>
        )}
      {review.isPending ? (
        <LoadingCards />
      ) : review.isError ? (
        <MarketError error={review.error} retry={() => void review.refetch()} />
      ) : (
        <>
          <article className="market-card space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2>{review.data.factoryProfile.factoryName}</h2>
              <Status status={review.data.factoryProfile.verificationStatus} />
            </div>
            <dl className="market-facts">
              <div>
                <dt>Account ID</dt>
                <dd>#{review.data.factoryProfile.userId}</dd>
              </div>
              <div>
                <dt>Profile ID</dt>
                <dd>#{review.data.factoryProfile.id}</dd>
              </div>
              <div>
                <dt>Representative</dt>
                <dd>{review.data.factoryProfile.representativeName}</dd>
              </div>
              <div>
                <dt>Location</dt>
                <dd>
                  {review.data.factoryProfile.upazila},{" "}
                  {review.data.factoryProfile.district}
                </dd>
              </div>
              {review.data.factoryProfile.address && (
                <div>
                  <dt>Address</dt>
                  <dd>{review.data.factoryProfile.address}</dd>
                </div>
              )}
              {review.data.factoryProfile.verifiedAt && (
                <div>
                  <dt>Verified (Bangladesh time)</dt>
                  <dd>
                    {paymentTimestamp.format(
                      new Date(review.data.factoryProfile.verifiedAt),
                    )}
                  </dd>
                </div>
              )}
            </dl>
            {review.data.factoryProfile.verificationStatus === "PENDING" && (
              <>
                {review.data.reviews[0]?.decision === "REJECTED" && (
                  <p>
                    A previously rejected application is pending again after
                    resubmission.
                  </p>
                )}
                <div className="flex flex-wrap gap-2">
                  <Decision
                    title="Approve factory"
                    description={`Approve verification for account #${id}?`}
                    save={() => decide("verify")}
                  />
                  <Decision
                    title="Reject factory"
                    description={`Account #${id} will see the rejection reason and can resubmit.`}
                    needsReason
                    save={(reason) => decide("reject-verification", reason)}
                  />
                </div>
              </>
            )}
          </article>
          <article className="market-card space-y-3">
            <h2>Verification history</h2>
            {!review.data.reviews.length && <p>No decisions recorded.</p>}
            <ol className="space-y-3">
              {review.data.reviews.map((item) => (
                <li
                  className="border-t border-tea/20 pt-3 space-y-1"
                  key={item.id}
                >
                  <Status status={item.decision} />
                  <p>
                    {paymentTimestamp.format(new Date(item.createdAt))} · Admin
                    #{item.reviewedByAdminId}
                  </p>
                  {item.reason && (
                    <p className="wrap-break-word whitespace-pre-wrap">
                      {item.reason}
                    </p>
                  )}
                </li>
              ))}
            </ol>
          </article>
        </>
      )}
    </>
  );
}
