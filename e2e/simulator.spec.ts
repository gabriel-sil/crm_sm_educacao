import { expect, test } from "@playwright/test";

test("CRM abre a lista de oportunidades", async ({ page }) => { await page.goto("/oportunidades"); await expect(page.getByText("Base (oportunidades)").first()).toBeVisible(); });

test("rota de proposta não revela informações internas quando não há proposta local", async ({ page }) => { await page.goto("/propostas/inexistente"); await expect(page.getByText("Proposta não encontrada")).toBeVisible(); await expect(page.getByText(/margem|custo gráfico|política/i)).toHaveCount(0); });

test("layout mobile mantém acesso ao CRM", async ({ page }) => { await page.goto("/oportunidades"); await expect(page.getByText("Base (oportunidades)").first()).toBeVisible(); });

test("etapa Escola usa a escola da oportunidade e exibe a base definida em Produtos", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/prospeccao-leads");
  await page.locator(".op-card").first().click();
  await page.getByRole("tab", { name: "Simulador" }).click();
  await page.getByRole("button", { name: "Criar nova simulação" }).click();

  const schoolCard = page.locator(".selected-school-card");
  const studentBase = page.locator(".student-adjustment");
  await expect(schoolCard.getByText("ESCOLA SELECIONADA")).toBeVisible();
  const schoolBox = await schoolCard.boundingBox();
  const studentBox = await studentBase.boundingBox();
  expect(schoolBox).not.toBeNull();
  expect(studentBox).not.toBeNull();
  expect(Math.abs(schoolBox!.y - studentBox!.y)).toBeLessThanOrEqual(1);
  expect(schoolBox!.x + schoolBox!.width).toBeLessThanOrEqual(studentBox!.x);
  await expect(page.getByRole("heading", { name: "Escolha a escola" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Cadastrar nova/i })).toHaveCount(0);
  await expect(page.getByPlaceholder(/Nome, cidade, UF/i)).toHaveCount(0);

  await expect(studentBase).toContainText("Distribuição definida na Matriz de Core da aba Produtos.");
  await expect(studentBase.locator("input")).toHaveCount(0);
  await expect(studentBase.locator(".student-grid-readonly article")).toHaveCount(4);
});

test("body do simulador rola sem mover cabeçalho e rodapé", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 600 });
  await page.goto("/prospeccao-leads");
  await page.locator(".op-card").first().click();
  await page.getByRole("tab", { name: "Simulador" }).click();
  await page.getByRole("button", { name: "Criar nova simulação" }).click();

  const body = page.getByRole("main", { name: "Conteúdo da etapa Escola" });
  const header = page.locator(".simulator-modal-header");
  const footer = page.locator(".simulator-footer");
  const initialHeaderTop = await header.evaluate(element => element.getBoundingClientRect().top);
  const initialFooterTop = await footer.evaluate(element => element.getBoundingClientRect().top);

  await expect(body).toHaveCSS("overflow-y", "scroll");
  expect(await body.evaluate(element => element.scrollHeight > element.clientHeight)).toBe(true);
  await body.focus();
  await body.press("PageDown");
  await expect.poll(() => body.evaluate(element => element.scrollTop)).toBeGreaterThan(0);
  expect(await header.evaluate(element => element.getBoundingClientRect().top)).toBe(initialHeaderTop);
  expect(await footer.evaluate(element => element.getBoundingClientRect().top)).toBe(initialFooterTop);

  await page.getByRole("button", { name: "Avançar" }).click();
  const modelBody = page.getByRole("main", { name: "Conteúdo da etapa Modelo" });
  await expect(modelBody).toHaveCSS("overflow-y", "scroll");
  expect(await modelBody.evaluate(element => element.scrollHeight > element.clientHeight)).toBe(true);
});

test("etapa Core apresenta matriz completa no desktop e cartões no mobile", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto("/prospeccao-leads");
  await page.locator(".op-card").first().click();
  await page.getByRole("tab", { name: "Simulador" }).click();
  await page.getByRole("button", { name: "Criar nova simulação" }).click();
  await page.getByRole("button", { name: "Avançar" }).click();
  await page.getByRole("button", { name: "Avançar" }).click();

  await expect(page.getByRole("heading", { name: "Produtos core por série" })).toBeVisible();
  await expect(page.locator(".core-matrix-summary>span").nth(0)).toContainText("16");
  await expect(page.locator(".core-matrix-summary>span").nth(1)).toContainText("0");
  await expect(page.locator(".core-matrix-summary>span").nth(2)).toContainText("16");
  await expect(page.locator(".core-table tbody tr")).toHaveCount(16);
  await expect(page.locator(".core-table thead th", { hasText: /^Desconto A/ })).toHaveCount(3);
  await expect(page.locator(".core-table-wrap")).toBeVisible();
  await expect(page.locator(".core-mobile-cards")).toBeHidden();
  await expect(page.locator(".core-table input, .core-table select")).toHaveCount(0);
  expect(Number.parseFloat(await page.locator(".core-table thead th").first().evaluate(element => getComputedStyle(element).fontSize))).toBeGreaterThanOrEqual(12);
  const studentsHelp = page.getByRole("button", { name: "Ajuda sobre Alunos" }).first();
  await studentsHelp.focus();
  await expect(page.getByRole("tooltip")).toContainText("quantidade de alunos");
  await studentsHelp.press("Escape");
  await expect(page.getByRole("tooltip")).toHaveCount(0);
  await expect(page.getByText("Visualização somente leitura.")).toBeVisible();

  await page.getByRole("button", { name: "Fundamental I" }).click();
  await expect(page.locator(".core-table tbody tr")).toHaveCount(5);
  await page.getByRole("button", { name: "Todas" }).click();
  await page.setViewportSize({ width: 390, height: 700 });
  await expect(page.locator(".core-table-wrap")).toBeHidden();
  await expect(page.locator(".core-mobile-cards article")).toHaveCount(16);
  await expect(page.locator(".core-mobile-cards article").first()).toBeVisible();
  await expect(page.locator(".core-mobile-cards input, .core-mobile-cards select")).toHaveCount(0);
});

test("Produtos mantém o contexto, edita a Matriz de Core no modal e sincroniza nos dois sentidos", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 850 });
  await page.goto("/prospeccao-leads");
  await page.locator(".op-card").first().click();
  await page.getByRole("tab", { name: "Produtos" }).click();

  await expect(page.locator(".context-pane")).toBeVisible();
  await expect(page.getByRole("tablist", { name: "Contexto da oportunidade" })).toBeVisible();
  await expect(page.locator(".opportunity-workspace")).not.toHaveClass(/products-workspace/);
  await expect(page.locator(".core-product-card")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Adicionar produto", exact: true })).toBeVisible();
  await expect(page.locator(".products-content>.core-matrix-panel")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Produto Core" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Complementares e extras" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Adicionar complementar" })).toHaveCount(0);
  await expect(page.locator(".products-table")).toHaveCount(0);

  await page.getByRole("button", { name: "Adicionar produto", exact: true }).click();
  let dialog = page.getByRole("dialog", { name: "Adicionar produto Core" });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator(".core-matrix-summary>span").first()).toContainText("16");
  await expect(dialog.locator(".core-table tbody tr")).toHaveCount(16);
  const students = dialog.getByLabel("Alunos — 1º ano");
  const originalStudents = await students.inputValue();
  await students.fill("77");
  await dialog.getByRole("button", { name: "Cancelar" }).click();
  await expect(dialog).toBeHidden();

  await page.getByRole("button", { name: "Adicionar produto", exact: true }).click();
  dialog = page.getByRole("dialog", { name: "Adicionar produto Core" });
  await expect(dialog.getByLabel("Alunos — 1º ano")).toHaveValue(originalStudents);
  const editedStudents = dialog.getByLabel("Alunos — 1º ano");
  const editedCore = dialog.getByLabel("Produto Core — 1º ano");
  await editedStudents.fill("77");
  await editedCore.selectOption("educamos");
  await dialog.getByRole("button", { name: "Salvar alterações" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.locator(".core-product-card")).toContainText("Sistema Educamos");
  await expect(page.getByRole("button", { name: "Adicionar produto", exact: true })).toHaveCount(0);

  await page.getByRole("tab", { name: "Simulador" }).click();
  await page.getByRole("button", { name: "Criar nova simulação" }).click();
  await page.getByRole("button", { name: "Avançar" }).click();
  await page.getByRole("button", { name: "Avançar" }).click();
  const firstYear = page.locator(".core-table tbody tr").filter({ hasText: "1º ano" });
  await expect(firstYear).toContainText("77");
  await expect(firstYear).toContainText("Sistema Educamos");
  await expect(page.locator(".core-table input, .core-table select")).toHaveCount(0);

  await page.getByRole("button", { name: "Voltar" }).click();
  await page.getByLabel("Concorrente atual").fill("Concorrente revisado no cenário");
  await page.getByRole("button", { name: "Salvar rascunho" }).click();
  await page.getByRole("button", { name: "Fechar simulador" }).click();
  await page.getByRole("tab", { name: "Produtos" }).click();
  await page.getByRole("button", { name: "Editar" }).click();
  dialog = page.getByRole("dialog", { name: "Editar Matriz de Core" });
  await expect(dialog.getByLabel("Produto Core — 1º ano")).toHaveValue("educamos");
  await dialog.getByLabel("Produto Core — 1º ano").selectOption("livros");
  await dialog.getByRole("button", { name: "Salvar alterações" }).click();

  await page.getByRole("tab", { name: "Simulador" }).click();
  await page.getByRole("button", { name: "Criar nova simulação" }).click();
  await page.getByRole("button", { name: "Avançar" }).click();
  await page.getByRole("button", { name: "Avançar" }).click();
  await expect(page.locator(".core-table tbody tr").filter({ hasText: "1º ano" })).toContainText("Livros");
  await page.getByRole("button", { name: "Fechar simulador" }).click();
  await page.getByRole("tab", { name: "Produtos" }).click();

  await page.getByRole("button", { name: "Excluir" }).click();
  await expect(page.getByRole("dialog", { name: "Excluir Matriz de Core" })).toBeVisible();
  await page.getByRole("button", { name: "Confirmar" }).click();
  await expect(page.locator(".core-product-card")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Adicionar produto", exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Adicionar produto", exact: true }).click();
  dialog = page.getByRole("dialog", { name: "Adicionar produto Core" });
  await expect(dialog.getByRole("button", { name: "Salvar alterações" })).toBeDisabled();
  await dialog.getByLabel("Produto Core — 1º ano").selectOption("educamos");
  await dialog.getByRole("button", { name: "Salvar alterações" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.locator(".core-product-card")).toBeVisible();

  await page.setViewportSize({ width: 390, height: 700 });
  await page.getByRole("button", { name: "Editar" }).click();
  dialog = page.getByRole("dialog", { name: "Editar Matriz de Core" });
  await expect(dialog).toHaveCSS("width", "390px");
  await expect(dialog).toHaveCSS("height", "700px");
  await expect(dialog.locator(".core-table-wrap")).toBeHidden();
  await expect(dialog.locator(".core-mobile-cards article")).toHaveCount(16);
  await expect(dialog.locator(".core-matrix-modal-footer")).toBeVisible();
  await dialog.getByRole("button", { name: "Cancelar" }).click();
});
