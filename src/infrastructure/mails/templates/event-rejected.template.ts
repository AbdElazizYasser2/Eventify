import { escapeHtml } from '../../../common/utils/html.util';

export const eventRejectedTemplate = (
  name: string,
  title: string,
  reason: string,
) => `
  <div style="font-family: Arial, sans-serif">
    <h2>Hello ${escapeHtml(name)}</h2>
    <p>Your event <b>${escapeHtml(title)}</b> was not approved.</p>
    <p><b>Reason:</b> ${escapeHtml(reason)}</p>
    <p>It is back in your drafts. Update it and submit again.</p>
  </div>
`;
