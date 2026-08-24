import { expect, test, type Page } from "@playwright/test";

type Scenario = { stage: string; hasCore?: boolean; hasSimulation?: boolean; funnel?: "prospeccao" | "base" };

const column = (page: Page, name: string) => page.locator(".kanban-column").filter({ has: page.getByText(name, { exact: true }) });

async function prepareOpportunity(page: Page, scenario: Scenario) {
  await page.goto("/prospeccao-leads");
  await page.waitForFunction(() => Boolean(window.localStorage.getItem("crm-sm-educacao:app:v8")) && Boolean(window.localStorage.getItem("crm-sm-educacao:simulations:v3")));
  await page.evaluate(({ stage, hasCore, hasSimulation, funnel }) => {
    const opportunityId = "obras-cia";
    const appKey = "crm-sm-educacao:app:v8";
    const appState = JSON.parse(window.localStorage.getItem(appKey)!);
    const opportunity = appState.opportunities.find((item: { id: string }) => item.id === opportunityId);
    opportunity.stage = stage;
    opportunity.funnel = funnel ?? "prospeccao";
    opportunity.coreMatrix = {
      rows: hasCore ? [{ id: "series-0", segment: "Educação Infantil", grade: "2 anos", students: 10, coreProductId: "educamos", disciplines: 1, discounts: Array.from({ length: 10 }, () => 0) }] : [],
      updatedAt: "2026-08-20T00:00:00.000Z",
      source: "products",
    };
    window.localStorage.setItem(appKey, JSON.stringify(appState));

    const simulationKey = "crm-sm-educacao:simulations:v3";
    const simulations = hasSimulation ? { [opportunityId]: [{ id: "simulation-1", opportunityId, status: "Rascunho" }] } : {};
    window.localStorage.setItem(simulationKey, JSON.stringify(simulations));
  }, scenario);
}

test("cadastro bloqueia Diagnóstico sem Matriz de Core", async ({ page }) => {
  await prepareOpportunity(page, { stage: "proposta" });
  await page.goto("/prospeccao-leads/obras-cia");
  await page.getByRole("button", { name: "Diagnóstico (MQL)", exact: true }).click();

  const error = page.locator(".notification-toast.error");
  await expect(error).toHaveAttribute("role", "alert");
  await expect(error).toHaveAttribute("aria-live", "assertive");
  await expect(error).toContainText("Configure a Matriz de Core");
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await error.getByRole("button", { name: "Fechar notificação" }).click();
  await expect(error).toBeHidden();
  await page.getByRole("button", { name: "Diagnóstico (MQL)", exact: true }).click();
  await page.waitForTimeout(3000);
  await page.getByRole("button", { name: "Diagnóstico (MQL)", exact: true }).click();
  await page.waitForTimeout(2500);
  await expect(error).toBeVisible();
  await expect(error).toBeHidden({ timeout: 4000 });
});

test("cadastro abre Mapa e Obstáculo quando a Matriz existe", async ({ page }) => {
  await prepareOpportunity(page, { stage: "proposta", hasCore: true });
  await page.goto("/prospeccao-leads/obras-cia");
  await page.getByRole("button", { name: "Diagnóstico (MQL)", exact: true }).click();

  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("heading", { name: "Mapa + Obstáculo" })).toBeVisible();
  await expect(dialog.getByRole("button", { name: /^Mapa/ })).toHaveAttribute("aria-expanded", "true");
  await expect(dialog.getByRole("button", { name: /^Obstáculo/ })).toHaveAttribute("aria-expanded", "false");
  await expect(page.getByRole("heading", { name: "Confirmar mudança de fase" })).toHaveCount(0);
});

test("cadastro bloqueia Validação sem simulador e abre MOVER quando existe rascunho", async ({ page }) => {
  await prepareOpportunity(page, { stage: "negociacao" });
  await page.goto("/prospeccao-leads/obras-cia");
  await page.getByRole("button", { name: "Validação Pedagógica (SQL)", exact: true }).click();
  await expect(page.locator(".notification-toast.error")).toContainText("Crie um simulador");
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await prepareOpportunity(page, { stage: "negociacao", hasSimulation: true });
  await page.goto("/prospeccao-leads/obras-cia");
  await page.getByRole("button", { name: "Validação Pedagógica (SQL)", exact: true }).click();
  await expect(page.getByRole("dialog").getByRole("heading", { name: "Validação" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Confirmar mudança de fase" })).toHaveCount(0);
});

test("Kanban mostra erro de pré-requisito sem abrir modal", async ({ page }) => {
  await prepareOpportunity(page, { stage: "proposta" });
  await page.goto("/prospeccao-leads");
  const card = column(page, "Não iniciada").locator(".op-card").filter({ hasText: "Colégio São José" });
  await card.dragTo(column(page, "Diagnóstico (MQL)"));

  await expect(page.locator(".notification-toast.error")).toContainText("Configure a Matriz de Core");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("Kanban usa o mesmo MOVER e preserva respostas entre os acordeões", async ({ page }) => {
  await prepareOpportunity(page, { stage: "proposta", hasCore: true });
  await page.goto("/prospeccao-leads");
  const card = column(page, "Não iniciada").locator(".op-card").filter({ hasText: "Colégio São José" });
  await card.dragTo(column(page, "Diagnóstico (MQL)"));

  const dialog = page.getByRole("dialog");
  const mapa = dialog.getByRole("button", { name: /^Mapa/ });
  const obstaculo = dialog.getByRole("button", { name: /^Obstáculo/ });
  await expect(mapa).toHaveAttribute("aria-expanded", "true");
  await dialog.locator("#mover-transition-section-0 textarea").first().fill("Resposta do mapa");
  await expect(dialog.getByRole("button", { name: "Confirmar e avançar" })).toBeDisabled();

  await obstaculo.click();
  await expect(mapa).toHaveAttribute("aria-expanded", "false");
  await expect(obstaculo).toHaveAttribute("aria-expanded", "true");
  await mapa.click();
  await expect(dialog.locator("#mover-transition-section-0 textarea").first()).toHaveValue("Resposta do mapa");
  await expect(page.getByRole("heading", { name: "Confirmar mudança de fase" })).toHaveCount(0);
});

test("Prospecção impede saltos e mantém Reconfirmar Evento", async ({ page }) => {
  await prepareOpportunity(page, { stage: "proposta", hasCore: true });
  await page.goto("/prospeccao-leads/obras-cia");
  await page.getByRole("button", { name: "Validação Pedagógica (SQL)", exact: true }).click();
  await expect(page.locator(".notification-toast.error")).toContainText("Avance pela próxima fase");
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await prepareOpportunity(page, { stage: "ganho" });
  await page.goto("/prospeccao-leads/obras-cia");
  await page.getByRole("button", { name: "Negociação (SAL)", exact: true }).click();
  await expect(page.getByRole("dialog").getByRole("heading", { name: "Reconfirmar Evento" })).toBeVisible();
});

test("Base de Oportunidades mantém a confirmação comum", async ({ page }) => {
  await prepareOpportunity(page, { stage: "proposta", funnel: "base" });
  await page.goto("/oportunidades/obras-cia");
  await page.getByRole("button", { name: "Diagnóstico (MQL)", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Confirmar mudança de fase" })).toBeVisible();
});

test("Prospecção habilita a transformação em BASE apenas após o contrato assinado", async ({ page }) => {
  await prepareOpportunity(page, { stage: "proposta" });
  await page.goto("/prospeccao-leads/obras-cia");
  const button = page.getByRole("button", { name: "Transformar em 'Oportunidade BASE'" });
  await expect(button).toBeEnabled();
  await button.click();
  await expect(page.locator(".notification-toast.error")).toHaveAttribute("role", "alert");
  await expect(page.locator(".notification-toast.error")).toContainText("Contrato Assinado (WON)");
  await expect(page.getByRole("dialog")).toHaveCount(0);

  await prepareOpportunity(page, { stage: "contrato_assinado" });
  await page.goto("/prospeccao-leads/obras-cia");
  await expect(button).toBeEnabled();
  await button.click();
  await expect(page.getByRole("heading", { name: "Transformar em Oportunidade BASE" })).toBeVisible();
  await page.getByRole("button", { name: "Confirmar" }).click();
  await expect(page).toHaveURL(/\/oportunidades\/oportunidade-base-/);
  await expect(page.getByRole("button", { name: "Não iniciada", exact: true })).toHaveClass(/current/);

  await page.goto("/prospeccao-leads/obras-cia");
  await expect(page.getByRole("button", { name: "Contrato Assinado (WON)", exact: true })).toHaveClass(/current/);
});
