// Canary harness (synthetic, test-only). Like a real entry it imports only the handler statically and loads
// everything else inside main, then runs one scenario: node canary-harness.ts <scenario> <marker> <folder>.
import { runMain } from '../handler.ts';

const [scenario = '', marker = '', folder = ''] = process.argv.slice(2);
await runMain(async io => {
  const { runScenario } = await import('./canary-scenarios.ts');
  await runScenario(scenario, io, marker, folder);
}, { messages: new Map([['Synthetic fixed raise text', 'db_check_violation']]) });
