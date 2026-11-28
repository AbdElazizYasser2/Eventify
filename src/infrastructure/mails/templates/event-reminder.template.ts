import { formatInTimeZone } from '../../../common/utils/format-date.util';
import { escapeHtml } from '../../../common/utils/html.util';

interface EventReminderData {
  name: string;
  eventTitle: string;
  startDate: Date;
  timezone: string;
}

export const eventReminderTemplate = (data: EventReminderData) => `
  <div style="font-family: Arial, sans-serif">
    <h2>Your event is coming up</h2>
    <p>Hello ${escapeHtml(data.name)},</p>
    <p><b>${escapeHtml(data.eventTitle)}</b> starts on
       <b>${escapeHtml(formatInTimeZone(data.startDate, data.timezone))}</b>.</p>
    <p>Open your tickets in the app and have the QR code ready at the entrance.</p>
  </div>
`;
