import { connect, createServer, type AddressInfo, type Server, type Socket } from 'node:net';

/** Intermediário TCP diante do emulador: derruba a rede de verdade, inclusive depois que o servidor já gravou. */
export interface FlakyNetwork {
  port: number;
  /** `mute`: o que o app envia chega ao servidor, mas a resposta não volta. */
  setMode: (mode: 'up' | 'mute' | 'down') => void;
  close: () => Promise<void>;
}

export async function startFlakyNetwork(host: string, port: number): Promise<FlakyNetwork> {
  let mode: 'up' | 'mute' | 'down' = 'up';
  const pairs = new Set<[Socket, Socket]>();

  const server: Server = createServer((client) => {
    if (mode === 'down') {
      client.destroy();
      return;
    }
    const upstream = connect(port, host);
    const pair: [Socket, Socket] = [client, upstream];
    pairs.add(pair);
    const drop = () => {
      client.destroy();
      upstream.destroy();
      pairs.delete(pair);
    };
    client.on('data', (chunk) => { if (mode !== 'down') upstream.write(chunk); });
    upstream.on('data', (chunk) => { if (mode === 'up') client.write(chunk); });
    for (const socket of pair) {
      socket.setNoDelay(true);
      socket.on('error', drop);
      socket.on('close', drop);
    }
  });
  await new Promise<void>((resolve) => { server.listen(0, '127.0.0.1', resolve); });

  const cut = () => pairs.forEach(([client, upstream]) => { client.destroy(); upstream.destroy(); });
  return {
    port: (server.address() as AddressInfo).port,
    setMode: (next) => {
      // Uma conexão que já perdeu dados não volta: só uma nova serve.
      if (next === 'down' || (next === 'up' && mode === 'mute')) cut();
      mode = next;
    },
    close: () => new Promise((resolve) => { cut(); server.close(() => resolve()); }),
  };
}
