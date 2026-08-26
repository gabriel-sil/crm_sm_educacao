import type { OpportunityFunnel, Stage } from "./data";

export type PipelinePageRequest = {
  funnel: OpportunityFunnel;
  stage?: Stage;
  query?: string;
  consultantId?: string;
  territoryId?: string;
  cursor?: { createdAt: string; id: string };
  limit: number;
};

export type PipelinePage<T> = {
  items: T[];
  total: number;
  hasMore: boolean;
  nextCursor?: { createdAt: string; id: string };
};

export const pipelinePageKey = (request: Omit<PipelinePageRequest, "cursor" | "limit">) =>
  [request.funnel, request.stage ?? "all", request.query?.trim().toLocaleLowerCase("pt-BR") ?? "", request.consultantId ?? "", request.territoryId ?? ""].join("|");

export const normalizePipelinePageLimit = (value: number, fallback: number) => Math.max(1, Math.min(Math.round(value || fallback), 100));

/** Mantém o cache da tela estável mesmo se uma página for recebida duas vezes. */
export const appendPipelinePageItems = <T extends { id: string }>(current: T[], incoming: T[]) => {
  const known = new Set(current.map(item => item.id));
  return [...current, ...incoming.filter(item => !known.has(item.id))];
};
