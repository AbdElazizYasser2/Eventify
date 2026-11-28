import { escapeHtml } from '../../../common/utils/html.util';

export const organizerRejectedTemplate = (
  name: string,
  company: string,
  reason: string,
) => `
  <div style="font-family: Arial, sans-serif">
    <h2>Hello ${escapeHtml(name)}</h2>
    <p>Unfortunately, your organizer application for <b>${escapeHtml(company)}</b> was not approved.</p>
    <p><b>Reason:</b> ${escapeHtml(reason)}</p>
    <p>You can update your details and apply again.</p>
  </div>
`;
