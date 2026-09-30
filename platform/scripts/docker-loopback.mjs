import { createServer, request } from 'node:http';
import { connect } from 'node:net';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { randomUUID } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
const exec = promisify(execFile);

export function localSocket(host) {
  if (typeof host !== 'string') throw new Error('Docker requires a local socket.');
  if (host.startsWith('unix:///')) return host.slice(7);
  if (host.startsWith('npipe:////./pipe/')) return '\\\\.\\pipe\\' + host.slice(17).replaceAll('/', '\\');
  throw new Error('Only local Docker named pipes or Unix sockets are supported.');
}

export const DEMO_SUFFIX = '_algorithmics-thailand';
export function bindCreate(body, url, suffix = DEMO_SUFFIX) {
  if (!/^_[a-z0-9-]{3,40}$/.test(suffix)) throw new Error('Invalid project suffix.');
  const data = JSON.parse(body);
  const bindings = data.HostConfig?.PortBindings;
  if (bindings && Object.keys(bindings).length) {
    const name = new URL(url, 'http://docker').searchParams.get('name') || '';
    if (!name.endsWith(suffix)) throw new Error('Unexpected publishing container.');
    for (const entries of Object.values(bindings)) {
      if (!Array.isArray(entries)) throw new Error('Invalid port bindings.');
      for (const binding of entries) {
        if (!binding || typeof binding !== 'object') throw new Error('Invalid port binding.');
        binding.HostIp = '127.0.0.1';
      }
    }
  }
  if (data.HostConfig?.PublishAllPorts || data.HostConfig?.NetworkMode === 'host') throw new Error('Unbounded port publication refused.');
  return JSON.stringify(data);
}

export async function withDockerProxy(upstream, callback, suffix = DEMO_SUFFIX) {
  const directory = process.platform === 'win32' ? null : await mkdtemp(join(tmpdir(), 'algo-docker-'));
  const socket = directory ? join(directory, 'docker.sock') : `\\\\.\\pipe\\algorithmics-${randomUUID()}`;
  const host = directory ? `unix://${socket}` : `npipe:////./pipe/${socket.split('\\').at(-1)}`;
  const sockets = new Set();
  const track = socket => { sockets.add(socket); socket.on('close', () => sockets.delete(socket)); return socket; };
  const server = createServer(async (incoming, outgoing) => {
    try {
      let body;
      const creating = incoming.method === 'POST' && /^\/(?:v[\d.]+\/)?containers\/create(?:\?|$)/.test(incoming.url);
      const headers = { ...incoming.headers };
      if (creating) {
        const chunks = []; let size = 0;
        for await (const chunk of incoming) { size += chunk.length; if (size > 4 * 1024 * 1024) throw new Error(); chunks.push(chunk); }
        body = bindCreate(Buffer.concat(chunks).toString('utf8'), incoming.url, suffix);
        delete headers['transfer-encoding']; headers['content-length'] = Buffer.byteLength(body);
      }
      const req = request({ socketPath: upstream, method: incoming.method, path: incoming.url, headers }, res => {
        // Docker wait responds with headers before its body; the CLI starts the
        // container only after those headers arrive. Never buffer them here.
        outgoing.writeHead(res.statusCode, res.headers); outgoing.flushHeaders(); res.pipe(outgoing);
        res.on('error', () => outgoing.destroy());
      });
      req.on('socket', track);
      req.on('error', () => { if (!outgoing.headersSent) outgoing.writeHead(502); outgoing.end('Docker forwarding failed.'); });
      const closeRequest = () => req.destroy();
      outgoing.on('close', closeRequest);
      req.on('upgrade', (res, remote, head) => {
        outgoing.removeListener('close', closeRequest);
        const downstream = incoming.socket;
        downstream.allowHalfOpen = true; remote.allowHalfOpen = true;
        outgoing.writeHead(res.statusCode, res.headers); outgoing.flushHeaders();
        if (head.length) downstream.write(head);
        remote.pipe(downstream); downstream.pipe(remote);
        remote.on('error', () => downstream.destroy());
        downstream.on('error', () => remote.destroy());
        downstream.on('close', () => remote.destroy());
      });
      if (body !== undefined) req.end(body); else incoming.pipe(req);
    } catch {
      if (!outgoing.headersSent) outgoing.writeHead(403);
      outgoing.end('Docker request refused by project loopback boundary.');
    }
  });
  server.on('connection', track);
  server.on('upgrade', (req, downstream, head) => {
    // Only attach/exec streams may bypass HTTP body inspection.
    if (!/^\/(?:v[\d.]+\/)?(?:containers\/[^/?]+\/attach|exec\/[^/?]+\/start)(?:\?|$)/.test(req.url)) { downstream.destroy(); return; }
    downstream.allowHalfOpen = true;
    const remote = track(connect({ path: upstream, allowHalfOpen: true }));
    remote.on('connect', () => {
      const headers = req.rawHeaders.reduce((s, value, i, all) => i % 2 ? s : `${s}${value}: ${all[i + 1]}\r\n`, '');
      remote.write(`${req.method} ${req.url} HTTP/${req.httpVersion}\r\n${headers}\r\n`);
      if (head.length) remote.write(head);
      downstream.pipe(remote); remote.pipe(downstream);
    });
    remote.on('error', () => downstream.destroy()); downstream.on('error', () => remote.destroy());
    downstream.on('close', () => remote.destroy()); remote.on('close', () => downstream.destroy());
  });
  try {
    await new Promise((resolve, reject) => { server.once('error', reject); server.listen(socket, resolve); });
    return await callback(host);
  } finally {
    for (const socket of sockets) socket.destroy();
    await new Promise(resolve => server.close(resolve));
    if (directory) await rm(directory, { recursive: true, force: true });
  }
}

export async function withLoopbackDockerEnv(env, callback, suffix = DEMO_SUFFIX) {
  let host = env.DOCKER_CONTEXT ? null : env.DOCKER_HOST;
  if (!host) {
    try {
      const args = ['context', 'inspect', ...(env.DOCKER_CONTEXT ? [env.DOCKER_CONTEXT] : []), '--format', '{{.Endpoints.docker.Host}}'];
      const result = await exec('docker', args, { env, windowsHide: true }); host = result.stdout.trim();
    } catch { throw new Error('Could not resolve the local Docker context.'); }
  }
  const upstream = localSocket(host);
  return withDockerProxy(upstream, async proxyHost => {
    const childEnv = { ...env, DOCKER_HOST: proxyHost };
    delete childEnv.DOCKER_CONTEXT;
    return callback(childEnv);
  }, suffix);
}

