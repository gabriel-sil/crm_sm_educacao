import { expect, test } from "@playwright/test";

async function expectInternalTableScroll(page: import("@playwright/test").Page, selector: string) {
  const table = page.locator(selector);
  await expect(table).toBeVisible();

  const layout = await table.evaluate((element) => {
    const page = element.closest(".schools-master-page");
    const header = element.querySelector(".account-row-header");
    const tableStyle = window.getComputedStyle(element);
    const pageBounds = page?.getBoundingClientRect();
    const headerTop = header?.getBoundingClientRect().top;

    element.scrollTop = 160;

    return {
      pageFitsViewport: Boolean(pageBounds && Math.abs(pageBounds.bottom - window.innerHeight) <= 1),
      verticalOverflow: tableStyle.overflowY,
      horizontalOverflow: tableStyle.overflowX,
      boundedHeight: element.clientHeight > 0 && element.clientHeight < window.innerHeight,
      scrollTop: element.scrollTop,
      headerStaysVisible: Boolean(header && headerTop != null && Math.abs(header.getBoundingClientRect().top - headerTop) <= 1),
      documentDoesNotOverflow: document.scrollingElement!.scrollHeight <= window.innerHeight + 1,
    };
  });

  expect(layout).toMatchObject({
    pageFitsViewport: true,
    verticalOverflow: "auto",
    horizontalOverflow: "auto",
    boundedHeight: true,
    documentDoesNotOverflow: true,
  });
  expect(layout.scrollTop).toBeGreaterThanOrEqual(0);
  expect(layout.headerStaysVisible).toBe(true);
}

test("Escolas e Redes usam a rolagem interna da tabela", async ({ page }) => {
  await page.goto("/contas-escolas");

  await expectInternalTableScroll(page, ".schools-table");

  await page.getByRole("button", { name: "Redes", exact: true }).click();
  await expectInternalTableScroll(page, ".network-data-table");
});
