import { escapeHtml } from '../../../common/utils/html.util';

interface BookingConfirmedData {
  name: string;
  eventTitle: string;
  bookingNumber: string;
  startDate: Date;
  timezone: string;
  items: { name: string; quantity: number }[];
  total: number;
  currency: string;
}

function formatDate(date: Date, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat('en-GB', {
      dateStyle: 'full',
      timeStyle: 'short',
      timeZone,
    }).format(date);
  } catch {
    return date.toISOString();
  }
}

export const bookingConfirmedTemplate = (data: BookingConfirmedData) => `
  <div style="font-family: Arial, sans-serif">
    <h2>Your booking is confirmed</h2>
    <p>Hello ${escapeHtml(data.name)},</p>
    <p>Your booking <b>${escapeHtml(data.bookingNumber)}</b> for <b>${escapeHtml(data.eventTitle)}</b> is confirmed.</p>
    <p><b>When:</b> ${escapeHtml(formatDate(data.startDate, data.timezone))}</p>
    <ul>
      ${data.items
        .map((item) => `<li>${item.quantity} × ${escapeHtml(item.name)}</li>`)
        .join('')}
    </ul>
    <p><b>Total:</b> ${
      data.total === 0
        ? 'Free'
        : `${data.total.toFixed(2)} ${escapeHtml(data.currency)}`
    }</p>
  </div>
`;
