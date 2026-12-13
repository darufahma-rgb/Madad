import { proxyToApi } from '../../cloudflare/proxy.js';

export const onRequest = proxyToApi;
