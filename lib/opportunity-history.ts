import type { Opportunity, OpportunityFunnel } from "./data";

export type OpportunityHistoryChange = {
  campo: string;
  rotulo: string;
  antes: unknown;
  depois: unknown;
};

export type OpportunityHistoryEvent = {
  id: string;
  opportunityId: string;
  category: string;
  actionType: string;
  authorId: string | null;
  authorName: string;
  occurredAt: string;
  actionName: string;
  description: string;
  changes: OpportunityHistoryChange[];
};

export type OpportunityHistoryPage = {
  items: OpportunityHistoryEvent[];
  total: number;
  hasMore: boolean;
  nextCursor?: { occurredAt: string; id: string };
};

export type OpportunityNote = {
  id: string;
  content: string;
  createdAt: string;
  authorId: string | null;
  authorName: string;
};

export type OpportunityFormInput = {
  funnel: OpportunityFunnel;
  accountId: string;
  territoryId: string;
  consultantId: string;
  type: Opportunity["type"];
  title: string;
  description: string;
  value: number;
  nextMeetingAt: string;
  expectedCloseAt: string;
};
