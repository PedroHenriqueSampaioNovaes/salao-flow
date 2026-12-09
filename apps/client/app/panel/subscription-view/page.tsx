import { Suspense } from 'react';

import getSubscriptionAction from '@/app/actions/get-subscription';

import Subscription from './_components/Subscription';
import SubscriptionSkeleton from './_components/SubscriptionSkeleton';
import PageHeader from '../_components/PageHeader';

export default function SubscriptionViewPage() {
  return (
    <>
      <PageHeader
        title="Assinatura"
        description="Renove para manter sua agenda online e o painel ativo."
      />
      <Suspense fallback={<SubscriptionSkeleton />}>
        <SubscriptionData />
      </Suspense>
    </>
  );
}

async function SubscriptionData() {
  const { data: subscription, error } = await getSubscriptionAction();

  return <Subscription subscription={subscription} error={error} />;
}
