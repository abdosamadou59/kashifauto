const apiVersion = process.env.WHATSAPP_GRAPH_API_VERSION || 'v23.0';

export function isWhatsAppConfigured() {
  return Boolean(
    process.env.WHATSAPP_ACCESS_TOKEN &&
    process.env.WHATSAPP_PHONE_NUMBER_ID &&
    process.env.PAYMENT_REVIEW_WHATSAPP &&
    process.env.WHATSAPP_TEMPLATE_NAME
  );
}

export async function sendReceiptToOwner({ buffer, contentType, paymentId, planLabel, amountDzd }) {
  if (!isWhatsAppConfigured()) return { sent: false, reason: 'not_configured' };
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(contentType)) {
    return { sent: false, reason: 'unsupported_image_type' };
  }

  const phoneNumberId = encodeURIComponent(process.env.WHATSAPP_PHONE_NUMBER_ID);
  const base = `https://graph.facebook.com/${apiVersion}/${phoneNumberId}`;
  const headers = { Authorization: `Bearer ${process.env.WHATSAPP_ACCESS_TOKEN}` };
  const uploadForm = new FormData();
  uploadForm.append('messaging_product', 'whatsapp');
  uploadForm.append('file', new Blob([buffer], { type: contentType }), `receipt-${paymentId}.${contentType.split('/')[1]}`);

  const mediaResponse = await fetch(`${base}/media`, { method: 'POST', headers, body: uploadForm });
  const media = await mediaResponse.json().catch(() => ({}));
  if (!mediaResponse.ok || !media.id) {
    console.error(`[whatsapp] Meta media upload failed (status ${mediaResponse.status}).`);
    return { sent: false, reason: 'media_upload_failed' };
  }

  const to = String(process.env.PAYMENT_REVIEW_WHATSAPP).replace(/\D/g, '');
  const body = {
    messaging_product: 'whatsapp',
    to,
    type: 'template',
    template: {
      name: process.env.WHATSAPP_TEMPLATE_NAME,
      language: { code: process.env.WHATSAPP_TEMPLATE_LANGUAGE || 'ar' },
      components: [
        { type: 'header', parameters: [{ type: 'image', image: { id: media.id } }] },
        {
          type: 'body',
          parameters: [
            { type: 'text', text: paymentId.slice(0, 8) },
            { type: 'text', text: String(amountDzd) },
            { type: 'text', text: planLabel }
          ]
        }
      ]
    }
  };

  const messageResponse = await fetch(`${base}/messages`, {
    method: 'POST',
    headers: { ...headers, 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  const messageData = await messageResponse.json().catch(() => ({}));
  if (!messageResponse.ok || !messageData.messages?.[0]?.id) {
    console.error(`[whatsapp] Meta did not accept the owner notification (status ${messageResponse.status}).`);
    return { sent: false, reason: 'message_rejected' };
  }
  return { sent: true, reason: null };
}
