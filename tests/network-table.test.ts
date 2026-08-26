import assert from "node:assert/strict";
import test from "node:test";
import type { Network } from "../lib/data.ts";
import {
  DEFAULT_NETWORK_COLUMNS, NETWORK_COLUMNS, cloneNetworkFilters, countActiveNetworkFilters,
  createEmptyNetworkFilters, matchesNetworkFilters, matchesNetworkQuery, uniqueNetworkValues,
} from "../lib/network-table.ts";

const network: Network = {
  id: "network-1", code: "RED-001", name: "Rede Educacional Exemplo", type: "Privada",
  congregation: "Congregação Exemplo", description: "Rede de educação básica", observations: "Acompanhamento anual",
  municipalityCode: "3550308", complement: "Região Sudeste", microregion: "São Paulo", mesoregion: "Metropolitana",
  status: "Ativo", archivedAt: null, createdAt: "2026-01-10T12:00:00.000Z", updatedAt: "2026-08-20T12:00:00.000Z",
  createdBy: { id: "user-1", name: "Ana Costa" }, updatedBy: { id: "user-2", name: "Matheus Silva" }, recordVersion: 4,
};

test("catálogo mantém 14 colunas padrão e três opcionais", () => {
  assert.equal(DEFAULT_NETWORK_COLUMNS.length, 14);
  assert.equal(DEFAULT_NETWORK_COLUMNS[0], "network");
  assert.equal(NETWORK_COLUMNS.length, 17);
  assert.ok(NETWORK_COLUMNS.some(column => column.key === "observations" && !column.defaultVisible));
});

test("catálogo reserva largura para exibir cabeçalhos em uma linha", () => {
  assert.ok(NETWORK_COLUMNS.every(column => column.width >= column.label.length * 6 + 16));
});

test("combina múltiplos valores com OU e categorias com E", () => {
  const filters = createEmptyNetworkFilters();
  filters.types = ["Confessional", network.type];
  filters.congregations = [network.congregation];
  assert.equal(matchesNetworkFilters(network, filters), true);
  filters.congregations = ["Outra congregação"];
  assert.equal(matchesNetworkFilters(network, filters), false);
});

test("filtra conteúdo preenchido, arquivamento, versão e datas inclusivas", () => {
  const filters = createEmptyNetworkFilters();
  filters.descriptionPresence = ["Com descrição"];
  filters.observationPresence = ["Com observações"];
  filters.archiveStates = ["Ativa"];
  filters.recordVersion = { min: "4", max: "4" };
  filters.createdAt = { from: "2026-01-10", to: "2026-01-10" };
  filters.updatedAt = { from: "2026-08-01", to: "2026-08-31" };
  assert.equal(matchesNetworkFilters(network, filters), true);

  assert.equal(matchesNetworkFilters({ ...network, description: "" }, filters), false);
  assert.equal(matchesNetworkFilters({ ...network, archivedAt: "2026-08-21T00:00:00.000Z" }, filters), false);
  filters.recordVersion.max = "3";
  assert.equal(matchesNetworkFilters(network, filters), false);
});

test("busca cobre identificação, conteúdo, localização e auditoria", () => {
  assert.equal(matchesNetworkQuery(network, network.id), true);
  assert.equal(matchesNetworkQuery(network, network.observations), true);
  assert.equal(matchesNetworkQuery(network, network.microregion), true);
  assert.equal(matchesNetworkQuery(network, network.updatedBy?.name ?? ""), true);
  assert.equal(matchesNetworkQuery(network, "rede inexistente"), false);
});

test("conta critérios e clona o rascunho sem compartilhar referências", () => {
  const filters = createEmptyNetworkFilters();
  filters.types = [network.type];
  filters.recordVersion.min = "2";
  filters.updatedAt.from = "2026-08-01";
  assert.equal(countActiveNetworkFilters(filters), 3);

  const copy = cloneNetworkFilters(filters);
  copy.types.push("Confessional");
  copy.recordVersion.min = "3";
  assert.deepEqual(filters.types, [network.type]);
  assert.equal(filters.recordVersion.min, "2");
});

test("gera opções únicas, ordenadas e ignora valores vazios", () => {
  const values = uniqueNetworkValues([
    network,
    { ...network, id: "network-2", type: "" },
    { ...network, id: "network-3", type: "Confessional" },
    { ...network, id: "network-4", type: "Privada" },
  ], item => item.type);
  assert.deepEqual(values, ["Confessional", "Privada"]);
});
