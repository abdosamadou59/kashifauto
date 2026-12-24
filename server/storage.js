const apiBase = () => String(process.env.MANUS_API_URL || '').replace(/\/$/, '');
const apiHeaders = () => ({ Authorization: `Bearer ${process.env.MANUS_API_KEY || ''}` });

function requireStorage() {
  if (!process.env.MANUS_API_URL || !process.env.MANUS_API_KEY) {
    throw new Error('Private file storage is not configured.');
  }
}

async function presign(path, method) {
  requireStorage();
  const endpoint = new URL(`${apiBase()}/v1/storage/presign/${method}`);
  endpoint.searchParams.set('path', path);
  if (method === 'get') endpoint.searchParams.set('expires', '300');
  const response = await fetch(endpoint, { headers: apiHeaders() });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || !data.url) {
    throw new Error(`Private storage could not issue a ${method} address (status ${response.status}).`);
  }
  return data.url;
}

export async function putPrivateObject({ path, buffer, contentType }) {
  if (!path.startsWith('private/')) throw new Error('Private objects must use the private storage namespace.');
  const url = await presign(path, 'put');
  const response = await fetch(url, {
    method: 'PUT',
    headers: { 'Content-Type': contentType },
    body: buffer
  });
  if (!response.ok) throw new Error(`Private storage upload failed (status ${response.status}).`);
  return path;
}

export async function getPrivateObjectUrl(path) {
  if (!path?.startsWith('private/')) throw new Error('Invalid private object key.');
  return presign(path, 'get');
}
