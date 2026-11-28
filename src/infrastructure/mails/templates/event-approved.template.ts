import { escapeHtml } from '../../../common/utils/html.util';

export const eventApprovedTemplate = (name: string, title: string) => `
  <div style="font-family: Arial, sans-serif">
    <h2>Good news ${escapeHtml(name)}</h2>
    <p>Your event <b>${escapeHtml(title)}</b> has been approved and is now live on Eventify.</p>
  </div>
`;
