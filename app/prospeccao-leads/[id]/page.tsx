import { OpportunityDetail } from "../../../components/opportunities-app";

export default async function LeadDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <OpportunityDetail id={id} routeBase="/prospeccao-leads" pageTitle="Leads" />;
}
