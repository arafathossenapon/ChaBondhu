import { useQuery } from "@tanstack/react-query";
import { useSession } from "../auth/session-context";
import type { Page } from "../factory/data";
import type { Payable } from "../payments/data";

export type SettlementRecord = Payable & { id: number; createdAt: string };

export function useAdminQuery<T>(
  path: string,
  query?: Record<string, string | number>,
  enabled = true,
) {
  const { session, request } = useSession();
  return useQuery({
    enabled,
    queryKey: ["admin", session?.account.id, path, query],
    queryFn: ({ signal }) => request<T>(path, { query, signal }),
  });
}

export function useAdminPayments(page: number, limit = 20) {
  return useAdminQuery<Page<SettlementRecord>>("/admin/payments", {
    page,
    limit,
  });
}
