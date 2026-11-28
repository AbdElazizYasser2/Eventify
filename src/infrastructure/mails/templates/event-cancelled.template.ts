import { escapeHtml } from '../../../common/utils/html.util';

interface EventCancelledData {
  name: string;
  eventTitle: string;
  reason: string | null;
  refund: boolean;
}

export const eventCancelledTemplate = (data: EventCancelledData) => `
  <div style="font-family: Arial, sans-serif">
    <h2>Event cancelled</h2>
    <p>Hello ${escapeHtml(data.name)},</p>
    <p>We're sorry to let you know that <b>${escapeHtml(data.eventTitle)}</b> has been cancelled.</p>
    ${data.reason ? `<p><b>Reason:</b> ${escapeHtml(data.reason)}</p>` : ''}
    ${
      data.refund
        ? '<p>Your payment will be refunded to your original payment method. It may take a few days to appear in your account.</p>'
        : ''
    }
  </div>
`;
