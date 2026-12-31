export type ServerNode = {
  id: string;
  type: 'CATEGORY' | 'SERVER';
  friendlyName?: string;
  children?: ServerNode[];
  extra?: { status?: string };
};

type ServerStatus = {
  online: boolean;
  players?: { online: number; via_proxy_online?: number };
  version?: { name: string };
  error?: string;
};

type Player = { uuid: string; name: string; server?: string | null };
type PlayerEvent = {
  method: 'player.join' | 'player.quit' | 'player.switch_server';
  params: { player: Player; previous_server?: string | null; new_server?: string | null };
};
type Snapshot = {
  'server.tree': ServerNode[];
  'proxy.running_times': { current_running_time: number; total_running_time: number };
  'player.list': { players: Player[]; online?: number };
  'server.status_all': Record<string, ServerStatus>;
};

export function createStatus(snapshot: Snapshot, queued: PlayerEvent[] = [], maintenance: boolean | null = null) {
  const roster = snapshot['player.list'];
  const players = new Map(roster.players.map((player) => [player.uuid, player]));
  // 子服可能接受其他入口的连接，不能把子服人数累加到当前代理的在线人数中。
  let totalPlayers = roster.online ?? players.size;
  const servers = new Map<string, Omit<ServerStatus, 'players'> & { playerCount: number }>();

  function playersOn(id: string) {
    return [...players.values()].filter((player) => player.server === id);
  }

  function collect(nodes: ServerNode[]) {
    for (const node of nodes) {
      if (node.type === 'CATEGORY') {
        collect(node.children ?? []);
        continue;
      }
      const { players: counts, ...status } = snapshot['server.status_all'][node.id] ?? { online: false };
      servers.set(node.id, { ...status, playerCount: counts?.online ?? playersOn(node.id).length });
    }
  }

  function adjustCount(id: string | null | undefined, delta: number) {
    if (id == null) return;
    const server = servers.get(id);
    if (server) server.playerCount = Math.max(0, server.playerCount + delta);
  }

  collect(snapshot['server.tree']);
  const state = {
    tree: snapshot['server.tree'],
    runtime: snapshot['proxy.running_times'],
    maintenance,
    servers,
    onlineServers: [...servers.values()].filter((server) => server.online).length,
    get totalPlayers() {
      return totalPlayers;
    },
    playersOn,
    apply({ method, params }: PlayerEvent) {
      const player = params.player;
      const previous = players.get(player.uuid);
      if (method === 'player.quit') {
        if (!players.delete(player.uuid)) return;
        totalPlayers = Math.max(0, totalPlayers - 1);
        adjustCount(previous?.server, -1);
        return;
      }
      if (method === 'player.join') {
        if (previous) return;
        totalPlayers++;
      }
      const from = previous ? previous.server : params.previous_server;
      const to = method === 'player.switch_server' ? params.new_server : player.server;
      if (from !== to) {
        adjustCount(from, -1);
        adjustCount(to, 1);
      }
      players.set(player.uuid, { ...player, server: to ?? null });
    },
  };

  for (const event of queued) {
    if (
      event.method === 'player.switch_server' &&
      !players.has(event.params.player.uuid) &&
      players.size === totalPlayers
    )
      continue;
    state.apply(event);
  }
  // 子服 ping 可能已经计入了快照期间的推送。名单完整时，只校准当前代理贡献的人数。
  if (queued.length && players.size === totalPlayers) {
    for (const [id, server] of servers) {
      const counts = snapshot['server.status_all'][id]?.players;
      if (counts?.via_proxy_online == null) continue;
      server.playerCount = Math.max(0, counts.online - counts.via_proxy_online + playersOn(id).length);
    }
  }
  return state;
}

export type Status = ReturnType<typeof createStatus>;

const events = ['player.join', 'player.quit', 'player.switch_server'];
const methods: (keyof Snapshot)[] = ['server.tree', 'proxy.running_times', 'player.list', 'server.status_all'];

export function watchStatus(url: string, update: (status: Status | null) => void) {
  let retries = 0;
  let retryTimer: number;
  let dispose: (() => void) | undefined;

  function disconnect() {
    dispose?.();
    dispose = undefined;
    retryTimer = window.setTimeout(connect, Math.min(3000 * ++retries, 30000));
    update(null);
  }

  function connect() {
    let socket: WebSocket;
    try {
      socket = new WebSocket(url);
    } catch {
      return disconnect();
    }
    let status: Status | undefined;
    let timeout = window.setTimeout(disconnect, 30000);
    let poll: number;
    let maintenance: boolean | null = null;
    let maintenanceId: string | undefined;
    let maintenancePoll: number;
    let maintenanceTimeout: number;
    let snapshot: Partial<Snapshot> = {};
    const pending = new Map<string, keyof Snapshot | 'subscribe'>();
    const queued: PlayerEvent[] = [];
    let sequence = 0;

    function request(method: keyof Snapshot | 'subscribe', params = {}) {
      const id = `r${++sequence}`;
      pending.set(id, method);
      socket.send(JSON.stringify({ id, method, params }));
    }

    // 维护查询没有推送，超时或不支持时也不能阻塞玩家快照。
    function setMaintenance(value: unknown) {
      clearTimeout(maintenanceTimeout);
      maintenanceId = undefined;
      maintenance = typeof value === 'boolean' ? value : null;
      if (status && status.maintenance !== maintenance) {
        status.maintenance = maintenance;
        update(status);
      }
    }

    function queryMaintenance() {
      if (socket.readyState !== WebSocket.OPEN || maintenanceId) return;
      maintenanceId = `r${++sequence}`;
      socket.send(JSON.stringify({ id: maintenanceId, method: 'proxy.maintenance', params: {} }));
      maintenanceTimeout = window.setTimeout(() => setMaintenance(null), 10000);
    }

    function sync() {
      if (pending.size || socket.readyState !== WebSocket.OPEN) return;
      clearTimeout(timeout);
      timeout = window.setTimeout(disconnect, 10000);
      if (!status) events.forEach((event) => request('subscribe', { event }));
      methods.forEach((method) => request(method));
    }

    function onVisible() {
      if (document.visibilityState === 'visible') sync();
    }

    dispose = () => {
      clearTimeout(timeout);
      clearInterval(poll);
      clearTimeout(maintenanceTimeout);
      clearInterval(maintenancePoll);
      document.removeEventListener('visibilitychange', onVisible);
      socket.onopen = socket.onmessage = socket.onclose = socket.onerror = null;
      socket.close();
    };

    socket.onopen = () => {
      sync();
      queryMaintenance();
      poll = window.setInterval(sync, 30000);
      maintenancePoll = window.setInterval(queryMaintenance, 60000);
      document.addEventListener('visibilitychange', onVisible);
    };
    socket.onclose = socket.onerror = disconnect;
    socket.onmessage = ({ data }) => {
      try {
        const message = JSON.parse(data);
        if (maintenanceId && message.id === maintenanceId) {
          setMaintenance(message.error ? null : message.result?.is_maintenance);
          return;
        }
        if (events.includes(message.method) && message.params?.player?.uuid) {
          // 快照返回期间也会收到推送，按 UUID 重放可防止旧名单覆盖新事件。
          if (pending.size) queued.push(message);
          if (!status) return;
          status.apply(message);
        } else {
          const method = pending.get(message.id);
          if (!method) return;
          if (message.error || message.result == null) return disconnect();
          pending.delete(message.id);
          if (method !== 'subscribe') snapshot[method] = message.result;
          if (pending.size) return;
          clearTimeout(timeout);
          status = createStatus(snapshot as Snapshot, queued, maintenance);
          snapshot = {};
          queued.length = 0;
          retries = 0;
        }
      } catch {
        return disconnect();
      }
      update(status);
    };
  }

  connect();
  return () => {
    clearTimeout(retryTimer);
    dispose?.();
  };
}
