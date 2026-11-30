import { Link, useParams, useSearchParams } from "react-router";
import type { Page } from "../factory/data";
import { pageNumber, validId } from "../marketplace/contracts";
import {
  day,
  LoadingCards,
  MarketError,
  Pagination,
  Status,
} from "../marketplace/ui";
import {
  exactBdt,
  methodLabels,
  paymentPath,
  paymentTimestamp,
  type Attempt,
} from "../payments/data";
import type { Order } from "../orders/history";
import { useAdminPayments, useAdminQuery, type SettlementRecord } from "./data";

export function AdminPayments() {
  const [params] = useSearchParams();
  const page = Math.min(pageNumber(params.get("page")), 1000000);
  const list = useAdminPayments(page);
  return (
    <>
      <header className="grower-heading">
        <h1>Payment oversight</h1>
        <p>Read-only settlement records and receipt decisions.</p>
      </header>
      <section className="grower-section" aria-label="Settlements">
        {list.isPending ? (
          <LoadingCards />
        ) : list.isError ? (
          <MarketError error={list.error} retry={() => void list.refetch()} />
        ) : (
          <>
            {!list.data.data.length && (
              <p className="market-card">No settlements on this page.</p>
            )}
            {!!list.data.data.length && (
              <div
                className="market-card overflow-x-auto"
                tabIndex={0}
                role="region"
                aria-label="Settlement table"
              >
                <table className="w-full text-left">
                  <thead>
                    <tr>
                      {["Payment", "Order", "Amount", "Status", "Created"].map(
                        (label) => (
                          <th
                            className="p-3 whitespace-nowrap"
                            scope="col"
                            key={label}
                          >
                            {label}
                          </th>
                        ),
                      )}
                    </tr>
                  </thead>
                  <tbody>
                    {list.data.data.map((row) => (
                      <tr key={row.id} className="border-t border-tea/20">
                        <td className="p-3 whitespace-nowrap">
                          <Link
                            className="underline"
                            to={`/admin/payments/${row.orderId}`}
                          >
                            Payment #{row.id}
                          </Link>
                        </td>
                        <td className="p-3 whitespace-nowrap">
                          #{row.orderId}
                        </td>
                        <td className="p-3 whitespace-nowrap tabular-nums">
                          {exactBdt(row.amountBdt)}
                        </td>
                        <td className="p-3">
                          <Status status={row.paymentStatus} />
                        </td>
                        <td className="p-3 whitespace-nowrap">
                          {paymentTimestamp.format(new Date(row.createdAt))}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <Pagination
              page={list.data.page}
              totalPages={list.data.totalPages}
              to={(next) => `?page=${next}`}
            />
          </>
        )}
      </section>
    </>
  );
}

export function AdminPaymentDetails() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const page = Math.min(pageNumber(params.get("page")), 1000000);
  const valid = validId(id);
  const path = paymentPath(Number(id));
  const details = useAdminQuery<SettlementRecord>(path, undefined, valid);
  const order = useAdminQuery<Order>(
    "/orders/" + id,
    undefined,
    valid && details.isSuccess,
  );
  const history = useAdminQuery<Page<Attempt>>(
    path + "/history",
    { page },
    valid && details.isSuccess,
  );

  return (
    <>
      <header className="grower-heading">
        <h1>Settlement for order #{id}</h1>
        <p>Settlement and receipt history are read-only.</p>
      </header>
      <section className="grower-section" aria-label="Settlement details">
        <Link className="button button-outline self-start" to="/admin/payments">
          Back to settlements
        </Link>
        {!valid ? (
          <p>Invalid order reference.</p>
        ) : details.isPending ? (
          <LoadingCards />
        ) : details.isError ? (
          <MarketError
            error={details.error}
            retry={() => void details.refetch()}
          />
        ) : (
          <>
            <article className="market-card space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2>Payment #{details.data.id}</h2>
                <Status status={details.data.paymentStatus} />
              </div>
              <p className="font-semibold tabular-nums">
                {exactBdt(details.data.amountBdt)}
              </p>
              <p>
                Settlement created{" "}
                {paymentTimestamp.format(new Date(details.data.createdAt))}
              </p>
              {order.isPending ? (
                <p role="status">Loading order participants…</p>
              ) : order.isError ? (
                <MarketError
                  error={order.error}
                  retry={() => void order.refetch()}
                />
              ) : (
                <p>
                  {order.data.factoryProfile.factoryName} ·{" "}
                  {order.data.farmerProfile.gardenName}
                </p>
              )}
            </article>
            <Link
              className="button button-outline self-start"
              to={"/admin/orders/" + id}
            >
              View order #{id}
            </Link>
            <h2>Payment attempts</h2>
            {history.isPending ? (
              <LoadingCards />
            ) : history.isError ? (
              <MarketError
                error={history.error}
                retry={() => void history.refetch()}
              />
            ) : (
              <>
                {!history.data.data.length && (
                  <p className="market-card">No attempts on this page.</p>
                )}
                {history.data.data.map((attempt) => (
                  <article key={attempt.id} className="market-card space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3>Attempt #{attempt.id}</h3>
                      <Status status={attempt.decision ?? "SUBMITTED"} />
                    </div>
                    <dl className="market-facts">
                      <div>
                        <dt>Method</dt>
                        <dd>
                          {methodLabels[attempt.method]}
                          {attempt.provider && " · " + attempt.provider}
                        </dd>
                      </div>
                      {attempt.reference && (
                        <div>
                          <dt>Reference</dt>
                          <dd className="wrap-break-word">
                            {attempt.reference}
                          </dd>
                        </div>
                      )}
                      <div>
                        <dt>Payment date</dt>
                        <dd>{day(attempt.paymentDate)}</dd>
                      </div>
                      <div>
                        <dt>Submitted (Bangladesh time)</dt>
                        <dd>
                          {paymentTimestamp.format(new Date(attempt.createdAt))}
                        </dd>
                      </div>
                      {attempt.decidedAt && (
                        <div>
                          <dt>Decided (Bangladesh time)</dt>
                          <dd>
                            {paymentTimestamp.format(
                              new Date(attempt.decidedAt),
                            )}
                          </dd>
                        </div>
                      )}
                      {attempt.rejectionReason && (
                        <div>
                          <dt>Rejection reason</dt>
                          <dd className="wrap-break-word whitespace-pre-wrap">
                            {attempt.rejectionReason}
                          </dd>
                        </div>
                      )}
                    </dl>
                  </article>
                ))}
                <Pagination
                  page={history.data.page}
                  totalPages={history.data.totalPages}
                  to={(next) => `?page=${next}`}
                />
              </>
            )}
          </>
        )}
      </section>
    </>
  );
}
