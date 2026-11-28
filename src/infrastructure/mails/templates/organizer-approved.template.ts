import { escapeHtml } from '../../../common/utils/html.util';

export const organizerApprovedTemplate = (name: string, company: string) => `
  <div style="font-family: Arial, sans-serif">
    <h2>Congratulations ${escapeHtml(name)}</h2>
    <p>Your organizer application for <b>${escapeHtml(company)}</b> has been approved.</p>
    <p>You can now create venues and events on Eventify.</p>
  </div>
`;
