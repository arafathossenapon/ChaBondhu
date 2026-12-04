import { expect, test, type Page } from "@playwright/test";
import { login, mockSession } from "./auth-fixtures";

const payment = {
  id: 5,
  orderId: 7,
  amountBdt: "4799.81",
  currency: "BDT",
  paymentStatus: "CONFIRMED",
  createdAt: "2026-01-02",
};
const profile = {
  id: 4,
  userId: 12,
  factoryName: "Tea Works",
  representativeName: "Factory Owner",
  district: "Panchagarh",
  upazila: "Tetulia",
};
async function admin(page: Page) {
  await page.route("**/backend/admin/payments?*", (route) =>
    route.fulfill({
      json: { data: [payment], total: 21, page: 1, limit: 20, totalPages: 2 },
    }),
  );
  await mockSession(page, "ADMIN");
  await login(page);
  await expect(
    page.getByRole("heading", { name: "Admin dashboard" }),
  ).toBeVisible();
}
async function lookup(page: Page, label: string, id: string) {
  await page.getByLabel(label).fill(id);
  await page.getByRole("button", { name: "Look up" }).click();
}
test("admin rejects, sees a resubmission and approves with confirmation", async ({
  page,
}) => {
  await admin(page);
  let status = "PENDING";
  let reviews: unknown[] = [];
  await page.route("**/backend/admin/users/12/factory-verification", (route) =>
    route.fulfill({
      json: {
        factoryProfile: { ...profile, verificationStatus: status },
        reviews,
      },
    }),
  );
  await page.route("**/backend/admin/users/12/reject-verification", (route) => {
    expect(route.request().postDataJSON()).toEqual({
      reason: "Address incomplete",
    });
    status = "REJECTED";
    reviews = [
      {
        id: 1,
        decision: status,
        reason: "Address incomplete",
        reviewedByAdminId: 1,
        createdAt: "2026-01-02",
      },
    ];
    return route.fulfill({
      json: { message: "Factory verification has been rejected." },
    });
  });
  await page.route("**/backend/admin/users/12/verify", (route) => {
    expect(route.request().method()).toBe("PATCH");
    status = "VERIFIED";
    return route.fulfill({
      json: { message: "Factory account has been verified." },
    });
  });
  await page.getByRole("link", { name: "Review factory" }).click();
  await lookup(page, "Factory account ID", "12");
  await expect(page.getByRole("heading", { name: "Tea Works" })).toBeVisible();
  await page.getByRole("button", { name: "Reject factory" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Reject factory" }).click();
  await expect(dialog.getByRole("alert")).toHaveText(
    "Enter a reason of 1–1,000 characters.",
  );
  await dialog.getByLabel("Rejection reason").fill(" Address incomplete ");
  await dialog.getByRole("button", { name: "Reject factory" }).click();
  await expect(
    page.getByText("Address incomplete", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Approve factory" }),
  ).toHaveCount(0);
  status = "PENDING";
  await page.getByRole("link", { name: "Overview" }).click();
  await page.getByRole("link", { name: "Review factory" }).click();
  await lookup(page, "Factory account ID", "12");
  await expect(
    page.getByText(/pending again after resubmission/),
  ).toBeVisible();
  await page.getByRole("button", { name: "Approve factory" }).click();
  await dialog.getByRole("button", { name: "Approve factory" }).click();
  await expect(
    page.getByText("Factory account has been verified."),
  ).toBeVisible();
});

test("admin pages through settlements and reads a payment, attempts and the linked order", async ({
  page,
}) => {
  await admin(page);
  await expect(page.getByText("21 settlements")).toBeVisible();
  await page.route("**/backend/admin/payments?page=2&limit=20", (route) =>
    route.fulfill({
      json: { data: [], total: 21, page: 2, limit: 20, totalPages: 2 },
    }),
  );
  await page.route("**/backend/payments/order/7", (route) =>
    route.fulfill({ json: payment }),
  );
  await page.route("**/backend/payments/order/7/amount", (route) =>
    route.fulfill({ json: payment }),
  );
  await page.route("**/backend/payments/order/7/history?*", (route) =>
    route.fulfill({
      json: {
        data: [
          {
            id: 8,
            method: "CASH",
            reference: "DEMO-8",
            decision: "REJECTED",
            rejectionReason: "Receipt unclear",
            paymentDate: "2026-01-02",
            createdAt: "2026-01-02",
          },
        ],
        page: 1,
        totalPages: 1,
      },
    }),
  );
  await page.route("**/backend/orders/7", (route) =>
    route.fulfill({
      json: {
        id: 7,
        orderRequestId: 1,
        priceOfferId: 1,
        harvestListing: { id: 2, teaGrade: "CTC" },
        farmerProfile: { gardenName: "Tea Garden", district: "Panchagarh" },
        factoryProfile: profile,
        agreedPricePerKg: 32.5,
        estimatedQuantityKg: 150,
        actualCollectedWeightKg: 139.125,
        proposedCollectionDate: "2026-01-02",
        collectionPoint: "Tetulia",
        estimatedTransportCostBdt: null,
        orderStatus: "COLLECTED",
        paymentStatus: "CONFIRMED",
        createdAt: "2026-01-01",
      },
    }),
  );
  await page.getByRole("link", { name: "View settlements" }).click();
  await page.getByRole("link", { name: "Next page" }).click();
  await expect(page.getByText("No settlements on this page.")).toBeVisible();
  await page.getByRole("link", { name: "Previous page" }).click();
  await page.getByRole("link", { name: "Payment #5" }).click();
  await expect(page.getByText("BDT 4,799.81", { exact: true })).toBeVisible();
  await expect(
    page.getByText("Receipt unclear", { exact: true }),
  ).toBeVisible();
  await page.getByRole("link", { name: "View order #7" }).click();
  await page.getByRole("link", { name: "Back to order oversight" }).click();
  await lookup(page, "Order ID", "7");
  await expect(page).toHaveURL(/\/admin\/orders\/7$/);
  await expect(
    page.getByRole("heading", { name: "Order #7", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", {
      name: /Complete order|Confirm receipt|Submit payment|Record collection/,
    }),
  ).toHaveCount(0);
});

test("listing lookup reports missing IDs and confirms supported deactivation", async ({
  page,
}) => {
  await admin(page);
  let active = true;
  await page.route("**/backend/listings/99", (route) =>
    route.fulfill({ status: 404, json: { message: "Listing not found" } }),
  );
  await page.route("**/backend/listings/2", (route) => {
    if (route.request().method() === "DELETE") {
      active = false;
      return route.fulfill({
        json: { message: "Listing has been deactivated." },
      });
    }
    return route.fulfill({
      json: {
        id: 2,
        teaGrade: "CTC",
        estimatedQuantityKg: 150,
        expectedHarvestDate: "2026-01-02",
        collectionLocation: "Tetulia",
        status: "ACTIVE",
        isActive: active,
      },
    });
  });
  await page.getByRole("link", { name: "Listing oversight" }).click();
  await lookup(page, "Listing ID", "99");
  await expect(page.getByRole("alert")).toHaveText("Listing not found");
  await lookup(page, "Listing ID", "2");
  await page.getByRole("button", { name: "Deactivate listing" }).click();
  expect(active).toBe(true);
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "Deactivate listing" })
    .click();
  await expect(page.getByText("Deactivated", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Deactivate listing" }),
  ).toHaveCount(0);
});

for (const role of ["GROWER", "FACTORY", "guest"]) {
  test(`${role} is redirected from admin pages`, async ({ page }) => {
    if (role === "guest") {
      await page.goto("/admin/payments/7");
      await expect(page).toHaveURL(/\/login$/);
      return;
    }
    await mockSession(page, role);
    await login(page);
    const home = "/" + role.toLowerCase();
    await page.waitForURL("**" + home);
    await page.evaluate(() => {
      history.pushState(history.state, "", "/admin/payments/7");
      dispatchEvent(new PopStateEvent("popstate", { state: history.state }));
    });
    await expect(page).toHaveURL(new RegExp(home + "$"));
    await expect(
      page.getByRole("navigation", { name: "Admin workspace" }),
    ).toHaveCount(0);
  });
}
