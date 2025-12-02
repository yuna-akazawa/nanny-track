interface Props {
  params: Promise<{
    shareId: string;
  }>;
}

export default async function NannyViewPage({ params }: Props) {
  const { shareId } = await params;

  return (
    <div>
      <h1>Nanny View - {shareId}</h1>
    </div>
  );
}