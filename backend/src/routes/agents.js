import { getAgentsWithStatus } from '../lib/gateway.js';

const PROFILE_NAMES = ['ti', 'comercial', 'marketing', 'gestor', 'faturamento', 'financeiro', 'estoque', 'dev'];

export default async function agentsRoutes(fastify) {
  fastify.get('/api/agents', async (request, reply) => {
    const agents = getAgentsWithStatus(PROFILE_NAMES);
    return { agents };
  });
}
