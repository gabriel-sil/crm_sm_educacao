import { PublicProposal } from "../../../components/public-proposal";

export default async function ProposalPage({ params }: { params: Promise<{ id: string }> }) { const { id } = await params; return <PublicProposal proposalId={id} />; }
