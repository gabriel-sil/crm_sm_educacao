"use client";

import Link from "next/link";
import { FileText, Printer } from "lucide-react";
import { formatCurrency } from "../lib/data";
import { useOpportunities } from "./opportunities-app";

export function PublicProposal({ proposalId }: { proposalId: string }) {
  const { generatedProposals } = useOpportunities(); const proposal = generatedProposals.find(item => item.id === proposalId);
  if (!proposal) return <main className="proposal-public proposal-not-found"><FileText size={28} /><h1>Proposta não encontrada</h1><p>Ela pode não estar disponível neste navegador ou ter sido removida localmente.</p><Link className="secondary-button" href="/oportunidades">Voltar ao CRM</Link></main>;
  const content = proposal.publicContent;
  return <main className="proposal-public"><header><div><span>PROPOSTA COMERCIAL</span><h1>{content.schoolName}</h1><p>Versão {proposal.version} · {proposal.status}</p></div><button className="dark-button print-hidden" onClick={() => window.print()}><Printer size={15} /> Exportar PDF</button></header><section><h2>Condições comerciais</h2><div className="proposal-public-metrics"><article><small>Valor negociado</small><b>{formatCurrency(content.negotiatedValue)}</b></article><article><small>Prazo</small><b>{content.years} ano(s)</b></article><article><small>Parcelamento</small><b>{content.installments === 1 ? "À vista" : `${content.installments} parcelas`}</b></article></div></section><section><h2>Produtos e séries</h2><table><thead><tr><th>Produto</th><th>Série</th><th>Quantidade</th><th>Valor</th></tr></thead><tbody>{content.products.map(item => <tr key={`${item.name}:${item.segment}`}><td>{item.name}</td><td>{item.segment}</td><td>{item.quantity}</td><td>{formatCurrency(item.value)}</td></tr>)}</tbody></table></section>{content.observations && <section><h2>Observações</h2><p>{content.observations}</p></section>}<footer><small>Proposta gerada em {new Date(content.generatedAt).toLocaleDateString("pt-BR")}. Documento comercial confidencial.</small></footer></main>;
}
