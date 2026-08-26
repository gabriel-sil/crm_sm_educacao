import assert from "node:assert/strict";
import test from "node:test";
import { appendPipelinePageItems, normalizePipelinePageLimit, pipelinePageKey } from "../lib/pipeline-pagination.ts";

test("normaliza o tamanho dos blocos da pipeline", () => {
  assert.equal(normalizePipelinePageLimit(10, 50), 10);
  assert.equal(normalizePipelinePageLimit(0, 50), 50);
  assert.equal(normalizePipelinePageLimit(999, 50), 100);
});

test("a chave de cache muda com funil, etapa, busca e filtros", () => {
  const base = { funnel: "base" as const, stage: "proposta" as const, query: "  Colégio Árvore ", consultantId: "consultor-a", territoryId: "territorio-a" };
  assert.equal(pipelinePageKey(base), pipelinePageKey({ ...base, query: "colégio árvore" }));
  assert.notEqual(pipelinePageKey(base), pipelinePageKey({ ...base, stage: "negociacao" }));
  assert.notEqual(pipelinePageKey(base), pipelinePageKey({ ...base, funnel: "prospeccao" }));
});

test("anexar páginas não repete oportunidades na transição de cursor", () => {
  const merged = appendPipelinePageItems([{ id: "a" }, { id: "b" }], [{ id: "b" }, { id: "c" }]);
  assert.deepEqual(merged.map(item => item.id), ["a", "b", "c"]);
});
