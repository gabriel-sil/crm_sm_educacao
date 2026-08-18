import { ConsultantDetail } from "../../../components/consultants-app";

export default async function ConsultantPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ConsultantDetail id={id} />;
}
