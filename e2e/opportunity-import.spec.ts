import { expect, test } from "@playwright/test";

for (const [path, title] of [["/prospeccao-leads", "Prospecção"], ["/oportunidades", "Oportunidades"]] as const) {
  test(`${title} oferece a importação segura de oportunidades`, async ({ page }) => {
    await page.goto(path);
    await page.getByRole("button", { name: "Importar oportunidades" }).click();
    await expect(page.getByRole("heading", { name: "Importar oportunidades" })).toBeVisible();
    await expect(page.getByText("Vínculo obrigatório:")).toBeVisible();
    await expect(page.locator('input[type="file"][accept*=".xlsx"]')).toBeAttached();
  });
}
