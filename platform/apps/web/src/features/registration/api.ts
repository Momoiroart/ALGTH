import { backendConfig } from '../../lib/backend-client';
import { outcomeFor, readInfo, type Outcome, type RegistrationInfo } from './model';

// No user session: only the publishable key, like the platform health check (lib/backend.ts).
const endpoint = () => {
  if (!backendConfig) throw new Error('unavailable');
  return { url: `${backendConfig.url.replace(/\/$/, '')}/functions/v1/submit-registration`, key: backendConfig.publicKey };
};

export async function getRegistrationInfo(signal?: AbortSignal): Promise<RegistrationInfo> {
  const { url, key } = endpoint();
  const response = await fetch(url, { headers: { apikey: key }, signal });
  if (!response.ok) throw new Error('unavailable');
  return readInfo(await response.json());
}

export async function submitRegistration(body: object): Promise<Outcome> {
  try {
    const { url, key } = endpoint();
    const response = await fetch(url, { method: 'POST', headers: { apikey: key, 'content-type': 'application/json' }, body: JSON.stringify(body) });
    return outcomeFor(response.status);
  } catch { return 'unavailable'; }
}
