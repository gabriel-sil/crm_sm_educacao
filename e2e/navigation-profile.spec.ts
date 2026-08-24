import { expect, test } from "@playwright/test";

test("menu lateral usa os rótulos, ordem e destinos atualizados", async ({ page }) => {
  await page.goto("/oportunidades");

  const links = page.locator(".app-sidebar nav a");
  await expect(links).toHaveText(["Prospecção", "Base", "Contas / Escolas", "Consultores"]);
  await expect(links.nth(0)).toHaveAttribute("href", "/prospeccao-leads");
  await expect(links.nth(1)).toHaveAttribute("href", "/oportunidades");
  await expect(links.nth(1)).toHaveClass(/nav-active/);
});

test("Prospecção usa Leads como título da tela", async ({ page }) => {
  await page.goto("/prospeccao-leads");
  await expect(page.getByRole("heading", { name: "Leads", exact: true })).toBeVisible();
});

test("escolas usam somente a relação direta com redes de ensino", async ({ page }) => {
  await page.goto("/contas-escolas");

  await expect(page.getByRole("tablist").getByRole("button")).toHaveText(["Escolas", "Redes", "Territórios"]);
  await expect(page.locator(".schools-table .account-row-header")).toContainText("Rede");

  await page.getByRole("button", { name: "Editar escola" }).first().click();
  await page.getByRole("button", { name: "Próximo" }).click();
  const dialog = page.getByRole("dialog", { name: "Editar escola" });
  await expect(dialog.getByRole("radio", { name: "Sim, pertence a uma rede" })).toBeChecked();
  await expect(dialog.getByRole("combobox", { name: "Rede" })).toBeVisible();
  await expect(dialog.locator(".form-field")).toHaveCount(5);
  await expect(dialog.getByText("Dados compartilhados da rede")).toBeVisible();
});

test("cadastro da escola mostra somente campos persistidos e aceita dados opcionais", async ({ page }) => {
  await page.goto("/contas-escolas");
  await page.getByRole("button", { name: "Cadastrar escola" }).click();
  const dialog = page.getByRole("dialog", { name: "Cadastrar escola" });

  await expect(dialog.getByRole("textbox", { name: "Código da escola" })).toHaveCount(0);
  await expect(dialog.getByRole("textbox", { name: "Porte" })).toHaveCount(0);
  await expect(dialog.getByRole("combobox", { name: "Segmento" })).toHaveText(/Premium.*Intermediário.*Popular/);
  await dialog.getByRole("button", { name: "Próximo" }).click();
  await expect(dialog.getByText("Informe se a escola é NEC.")).toBeVisible();
  await expect(dialog.getByRole("radio", { name: "Sim", exact: true })).not.toBeChecked();
  await expect(dialog.getByRole("radio", { name: "Não", exact: true })).not.toBeChecked();
  await dialog.getByRole("radio", { name: "Não", exact: true }).check();
  await dialog.getByRole("button", { name: "Próximo" }).click();
  await expect(dialog.getByText("Informe se a escola pertence a uma rede.")).toBeVisible();
  await expect(dialog.getByRole("combobox", { name: "Rede" })).toHaveCount(0);
  await dialog.getByRole("radio", { name: "Não, é uma escola independente" }).check();
  await expect(dialog.getByText("Nenhuma rede será selecionada")).toBeVisible();
  await dialog.getByRole("button", { name: "Próximo" }).click();

  await expect(dialog.locator(".form-field")).toHaveCount(5);
  await expect(dialog.getByRole("combobox", { name: "Classificação" })).toHaveCount(0);
  await expect(dialog.getByText("Código do município", { exact: true })).toHaveCount(0);
  await expect(dialog.getByText("Complemento", { exact: true })).toHaveCount(0);

  await dialog.getByRole("button", { name: "Próximo" }).click();
  await dialog.getByRole("spinbutton", { name: "Educação Infantil" }).fill("10");
  await dialog.getByRole("spinbutton", { name: "Ensino Fundamental I" }).fill("20");
  await expect(dialog.getByText("30 alunos")).toBeVisible();
  await dialog.getByRole("button", { name: "Próximo" }).click();

  await expect(dialog.getByText("MO comercial", { exact: true })).toHaveCount(0);
  await expect(dialog.getByText("Território anterior", { exact: true })).toHaveCount(0);
  await expect(dialog.getByRole("spinbutton", { name: "Score comercial" })).toHaveCount(0);
  await expect(dialog.getByRole("spinbutton", { name: "Score total" })).toHaveCount(0);
  await expect(dialog.getByRole("textbox", { name: "Potencial" })).toHaveCount(0);
  await expect(dialog.getByText("Estrutura derivada")).toBeVisible();

  await dialog.getByRole("button", { name: "Próximo" }).click();
  await dialog.getByRole("button", { name: "Salvar cadastro" }).click();
  await expect(dialog).toBeHidden();
});

test("cadastro da escola mantém cargo e papel do contato separados", async ({ page }) => {
  await page.goto("/contas-escolas");
  await page.getByRole("button", { name: "Editar escola" }).first().click();
  const dialog = page.getByRole("dialog", { name: "Editar escola" });

  for (let step = 0; step < 5; step += 1) {
    await dialog.getByRole("button", { name: "Próximo" }).click();
  }

  await expect(dialog.getByRole("textbox", { name: "Nome do contato" })).toBeVisible();
  await expect(dialog.getByRole("textbox", { name: "Cargo do contato" })).toBeVisible();
  await expect(dialog.getByRole("textbox", { name: "Papel no relacionamento" })).toBeVisible();
  await expect(dialog.getByRole("textbox", { name: "Telefone" })).toBeVisible();
  await expect(dialog.getByRole("textbox", { name: "E-mail do contato" })).toBeVisible();

  await dialog.getByRole("textbox", { name: "Papel no relacionamento" }).fill("Contato principal");
  await dialog.getByRole("textbox", { name: "Telefone" }).fill("(11) 99999-0000");
  await dialog.getByRole("button", { name: "Salvar cadastro" }).click();
  await expect(dialog).toBeHidden();
});

test("aba Escolas mostra a visão operacional e não oferece inativação", async ({ page }) => {
  await page.goto("/contas-escolas");

  await expect(page.getByText("Escolas cadastradas", { exact: true }).locator("..")).toContainText("10 escolas encontradas");
  await page.getByPlaceholder("Buscar por escola ou CNPJ...").fill("Horizonte");
  await expect(page.locator(".master-account-row")).toHaveCount(1);
  await expect(page.locator(".schools-table .account-row-header")).toContainText("Rede");
  await expect(page.locator(".schools-table .account-row-header")).toContainText("Cidade / UF");
  await expect(page.locator(".schools-table .account-row-header")).toContainText("Alunos");
  await expect(page.locator(".schools-table .account-row-header")).toContainText("Território");
  await expect(page.locator(".schools-table .account-row-header")).toContainText("NEC");
  await expect(page.locator(".schools-table .account-row-header")).toContainText("Status");
  await expect(page.locator(".master-account-row .nec-status")).toHaveText(["Não"]);
  await expect(page.locator(".schools-table .account-row-header")).not.toContainText("Pipeline");
  await expect(page.getByTitle("Inativar escola")).toHaveCount(0);
});

test("aba Escolas oferece modelo e validação da importação CSV", async ({ page }) => {
  await page.goto("/contas-escolas");

  const importButton = page.getByRole("button", { name: "Importar dados" });
  await expect(importButton).toBeVisible();
  await expect(importButton).toHaveCSS("background-color", "rgb(33, 115, 70)");

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("button", { name: "Baixar modelo CSV" }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe("modelo_importacao_escolas_v1.csv");

  await importButton.click();
  const dialog = page.getByRole("dialog", { name: "Importar escolas" });
  await expect(dialog.getByText("Até 5 MB e 500 escolas")).toBeVisible();
  await dialog.locator('input[type="file"]').setInputFiles({
    name: "escolas.csv",
    mimeType: "text/csv",
    buffer: Buffer.from("nome_escola;cnpj\nEscola sem modelo;11222333000181", "utf8"),
  });
  await expect(dialog.getByText("Corrija o arquivo")).toBeVisible();
  await expect(dialog.getByText("Cabeçalho obrigatório ausente.").first()).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Importar", exact: true })).toBeDisabled();
});

test("edição e detalhe da escola exibem a identificação NEC persistida", async ({ page }) => {
  await page.goto("/contas-escolas");
  await page.getByRole("button", { name: "Editar escola" }).first().click();
  const dialog = page.getByRole("dialog", { name: "Editar escola" });
  await expect(dialog.getByRole("radio", { name: "Não", exact: true })).toBeChecked();
  await dialog.getByRole("button", { name: "Fechar" }).click();

  await page.locator(".master-account-row .account-row").first().click();
  await expect(page.getByText("NEC", { exact: true })).toBeVisible();
  await expect(page.getByText("Não", { exact: true }).first()).toBeVisible();
});

test("territórios usam formulário integrado para cadastro e edição", async ({ page }) => {
  await page.goto("/contas-escolas");
  await page.getByRole("button", { name: "Territórios", exact: true }).click();

  await expect(page.getByRole("button", { name: "Cadastrar território" })).toBeVisible();
  await expect(page.getByTitle("Inativar")).toHaveCount(0);
  await expect(page.locator(".territory-table-header")).toContainText("Região comercial");
  await expect(page.locator(".territory-table-header")).toContainText("Última atualização");
  await page.getByPlaceholder("Buscar por código, território, região ou vertical...").fill("CAM1");
  await expect(page.locator(".territory-table-row")).toHaveCount(2);

  await page.getByRole("button", { name: "Cadastrar território" }).click();

  const createDialog = page.getByRole("dialog", { name: "Cadastrar território" });
  await expect(createDialog.locator(".form-field")).toHaveCount(4);
  await expect(createDialog.getByRole("combobox", { name: "Região comercial" })).toHaveValue("");
  await expect(createDialog.getByRole("combobox", { name: "Vertical de negócio" })).toHaveValue("");
  await createDialog.getByRole("textbox", { name: "Código" }).fill("TST1");
  await createDialog.getByRole("textbox", { name: "Nome" }).fill("Território de teste");
  await createDialog.getByRole("combobox", { name: "Região comercial" }).selectOption({ index: 1 });
  await createDialog.getByRole("combobox", { name: "Vertical de negócio" }).selectOption({ index: 1 });
  await createDialog.getByRole("button", { name: "Salvar cadastro" }).click();
  await expect(createDialog).toBeHidden();

  await page.getByPlaceholder("Buscar por código, território, região ou vertical...").fill("TST1");
  const territoryRow = page.locator(".territory-table-row").filter({ hasText: "Território de teste" });
  await expect(territoryRow).toBeVisible();
  await territoryRow.getByRole("button", { name: "Editar território" }).click();
  const editDialog = page.getByRole("dialog", { name: "Editar território" });
  await expect(editDialog.getByText("Informações do registro", { exact: true })).toBeVisible();
  await editDialog.getByRole("textbox", { name: "Nome" }).fill("Território atualizado");
  await editDialog.getByRole("button", { name: "Salvar cadastro" }).click();
  await expect(editDialog).toBeHidden();
  await expect(page.getByText("Território atualizado", { exact: true })).toBeVisible();
});

test("perfil exibe os dados mock, fecha com Escape e sai para o login", async ({ page }) => {
  await page.goto("/oportunidades");

  const profile = page.getByRole("button", { name: "Abrir menu do perfil de Matheus Silva" });
  await profile.click();
  const menu = page.getByRole("menu", { name: "Menu do perfil" });
  await expect(menu).toContainText("Matheus Silva");
  await expect(menu).toContainText("matheus.silva@crm.edu.br");

  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();

  await profile.click();
  await page.getByRole("heading", { name: "Oportunidades", exact: true }).click();
  await expect(menu).toBeHidden();

  await profile.click();
  await menu.getByRole("button", { name: "Sair" }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("heading", { name: "Boas-vindas de volta" })).toBeVisible();
});

test("painel de perfil abre por cima do conteúdo quando a barra está compacta", async ({ page }) => {
  await page.setViewportSize({ width: 800, height: 900 });
  await page.goto("/oportunidades");

  await page.getByRole("button", { name: "Abrir menu do perfil de Matheus Silva" }).click();
  const sidebarBox = await page.locator(".app-sidebar").boundingBox();
  const popoverBox = await page.getByRole("menu", { name: "Menu do perfil" }).boundingBox();

  expect(sidebarBox).not.toBeNull();
  expect(popoverBox).not.toBeNull();
  if (!sidebarBox || !popoverBox) throw new Error("O painel de perfil não foi renderizado.");
  expect(popoverBox.x).toBeGreaterThanOrEqual(sidebarBox.x);
  expect(popoverBox.x + popoverBox.width).toBeGreaterThan(sidebarBox.x + sidebarBox.width);
  expect(popoverBox.x + popoverBox.width).toBeLessThanOrEqual(800);
});

test("login simulado retorna para a Base", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("E-mail").fill("matheus.silva@crm.edu.br");
  await page.getByLabel("Senha").fill("qualquer-senha");
  await page.getByRole("button", { name: "Entrar" }).click();

  await expect(page).toHaveURL(/\/oportunidades$/);
});
