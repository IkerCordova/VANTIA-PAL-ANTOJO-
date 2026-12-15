import { Badge } from './fields';
import { BOOKING_STATUS_LABEL, DEPOSIT_STATUS_LABEL, QUOTE_STATUS_LABEL } from '@/lib/labels';
import type { BookingStatus, DepositStatus, QuoteStatus } from '@/lib/types';

export function BookingBadge({ status }: { status: BookingStatus }) {
  const tone = status === 'confirmed' || status === 'rescheduled' ? 'solid' : status === 'cancelled' || status === 'completed' ? 'dashed' : 'line';
  return <Badge tone={tone}>{BOOKING_STATUS_LABEL[status]}</Badge>;
}

export function QuoteBadge({ status }: { status: QuoteStatus }) {
  return <Badge tone={status === 'new' ? 'solid' : status === 'archived' || status === 'declined' ? 'dashed' : 'line'}>{QUOTE_STATUS_LABEL[status]}</Badge>;
}

export function DepositBadge({ status }: { status: DepositStatus }) {
  if (status === 'not_required') return null;
  return <Badge tone={status === 'paid' ? 'line' : 'dashed'}>Depósito: {DEPOSIT_STATUS_LABEL[status].toLowerCase()}</Badge>;
}
