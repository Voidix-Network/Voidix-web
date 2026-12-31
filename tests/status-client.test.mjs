import assert from 'node:assert/strict';
import test from 'node:test';
import { createStatus, watchStatus } from '../src/scripts/status-client.ts';

const player = { uuid: 'u1', name: 'Alex' };
const snapshot = {
  'server.tree': [
    { type: 'SERVER', id: 'login' },
    { type: 'CATEGORY', id: 'games', children: [{ type: 'SERVER', id: 'game' }] },
  ],
  'proxy.running_times': { current_running_time: 60, total_running_time: 120 },
  'player.list': { online: 0, players: [] },
  'server.status_all': { login: { online: true }, game: { online: true } },
};

const counts = {
  login: { online: true, players: { online: 64, via_proxy_online: 32 } },
  game: { online: true, players: { online: 12, via_proxy_online: 5 } },
};

test('代理总数不累加子服的其他连接，未分配子服的玩家也计入代理', () => {
  const players = Array.from({ length: 42 }, (_, i) => ({
    uuid: `id-${i}`,
    name: `Player${i}`,
    server: i < 5 ? 'game' : i < 37 ? 'login' : null,
  }));
  const status = createStatus({
    ...snapshot,
    'player.list': { online: 42, players },
    'server.status_all': counts,
  });
  assert.equal(status.totalPlayers, 42);
  assert.equal(status.servers.get('game').playerCount, 12);
  assert.equal(status.servers.get('login').playerCount, 64);
  assert.equal(status.playersOn('game').length, 5);
  assert.equal(status.playersOn('login').length, 32);
});

test('名单只有部分玩家时，进服、切服、离服分别从代理和子服上报的人数增减', () => {
  const status = createStatus({
    ...snapshot,
    'player.list': {
      online: 42,
      players: [
        { ...player, server: 'login' },
        { uuid: 'u2', name: 'Sam', server: 'game' },
      ],
    },
    'server.status_all': counts,
  });
  const totals = () => [
    status.totalPlayers,
    status.servers.get('login').playerCount,
    status.servers.get('game').playerCount,
  ];
  assert.deepEqual(totals(), [42, 64, 12]);
  const guest = { uuid: 'u3', name: 'Guest' };
  status.apply({ method: 'player.join', params: { player: guest } });
  status.apply({ method: 'player.join', params: { player: guest } });
  assert.deepEqual(totals(), [43, 64, 12]);
  status.apply({
    method: 'player.switch_server',
    params: { player: guest, previous_server: null, new_server: 'login' },
  });
  assert.deepEqual(totals(), [43, 65, 12]);
  for (let i = 0; i < 2; i++) {
    status.apply({
      method: 'player.switch_server',
      params: { player: guest, previous_server: 'login', new_server: 'game' },
    });
  }
  assert.deepEqual(totals(), [43, 64, 13]);
  status.apply({ method: 'player.quit', params: { player: guest } });
  status.apply({ method: 'player.quit', params: { player: guest } });
  assert.deepEqual(totals(), [42, 64, 12]);
});

test('进服、切服和离服按 UUID 去重，不影响另一条连接的同名子服', () => {
  const mg = createStatus(snapshot);
  const sv = createStatus(snapshot);
  for (const status of [mg, sv]) {
    status.apply({ method: 'player.join', params: { player } });
    assert.equal(status.totalPlayers, 1);
    status.apply({ method: 'player.switch_server', params: { player, new_server: 'login' } });
  }
  for (let i = 0; i < 2; i++) {
    mg.apply({ method: 'player.switch_server', params: { player, previous_server: 'login', new_server: 'game' } });
  }
  assert.equal(mg.totalPlayers, 1);
  assert.equal(mg.playersOn('login').length, 0);
  assert.equal(mg.playersOn('game').length, 1);
  mg.apply({ method: 'player.quit', params: { player } });
  assert.equal(mg.totalPlayers, 0);
  assert.equal(mg.playersOn('game').length, 0);
  assert.equal(sv.playersOn('login').length, 1);
});

test('校准时玩家已经离服，重放其切服和离服事件不会扣掉其他玩家', () => {
  const status = createStatus(
    { ...snapshot, 'player.list': { online: 1, players: [{ uuid: 'u2', name: 'Sam', server: 'game' }] } },
    [
      { method: 'player.switch_server', params: { player, previous_server: 'login', new_server: 'game' } },
      { method: 'player.quit', params: { player } },
    ],
  );
  assert.equal(status.totalPlayers, 1);
  assert.equal(status.servers.get('game').playerCount, 1);
});

function mockSockets(t) {
  t.mock.timers.enable({ apis: ['setTimeout', 'setInterval'] });
  const sockets = [];
  globalThis.window = globalThis;
  globalThis.document = new EventTarget();
  globalThis.WebSocket = class {
    static OPEN = 1;
    readyState = 1;
    onclose = null;
    requests = [];
    constructor() {
      sockets.push(this);
    }
    send(data) {
      this.requests.push(JSON.parse(data));
    }
    receive(message) {
      this.onmessage({ data: JSON.stringify(message) });
    }
    respond(data = snapshot) {
      for (const { id, method, params } of this.requests.splice(0)) {
        this.receive({ id, result: method === 'subscribe' ? { subscribed: params.event } : data[method] });
      }
    }
    close() {
      this.onclose?.();
    }
  };
  return sockets;
}

test('无请求 ID 的推送立即生效，校准中的旧快照不能覆盖推送，断线后重新订阅', (t) => {
  const sockets = mockSockets(t);
  let current;
  const stop = watchStatus('wss://example.test', (status) => (current = status));
  const socket = sockets[0];
  socket.onopen();
  socket.respond();
  assert.equal(current.onlineServers, 2);
  t.mock.timers.tick(30000);
  assert.equal(socket.requests.length, 4);
  socket.receive({ method: 'player.join', params: { player } });
  assert.equal(current.totalPlayers, 1);
  socket.receive({ method: 'player.switch_server', params: { player, new_server: 'game' } });
  socket.respond({
    ...snapshot,
    'server.status_all': {
      login: { online: true },
      game: { online: true, players: { online: 8, via_proxy_online: 1 } },
    },
  });
  assert.equal(current.playersOn('game').length, 1);
  assert.equal(current.servers.get('game').playerCount, 8);
  socket.receive({ method: 'player.quit', params: { player } });
  assert.equal(current.totalPlayers, 0);
  assert.equal(current.servers.get('game').playerCount, 7);
  socket.close();
  assert.equal(current, null);
  t.mock.timers.tick(3000);
  sockets[1].onopen();
  assert.deepEqual(
    sockets[1].requests.filter((r) => r.method === 'subscribe').map((r) => r.params.event),
    ['player.join', 'player.quit', 'player.switch_server'],
  );
  sockets[1].respond();
  assert.equal(current.onlineServers, 2);
  stop();
  t.mock.timers.tick(60000);
  assert.equal(sockets.length, 2);
});

test('维护状态每分钟独立查询，快照校准和玩家推送不会覆盖结果', (t) => {
  const sockets = mockSockets(t);
  let current;
  const stop = watchStatus('wss://example.test', (status) => (current = status));
  const [socket] = sockets;
  socket.onopen();
  const takeMaintenance = () => {
    const index = socket.requests.findIndex((r) => r.method === 'proxy.maintenance');
    assert.notEqual(index, -1);
    const [request] = socket.requests.splice(index, 1);
    assert.deepEqual(request.params, {});
    return request.id;
  };
  const id = takeMaintenance();
  socket.receive({ id, result: { is_maintenance: true } });
  socket.respond();
  assert.equal(current.maintenance, true);
  function nextMinute() {
    t.mock.timers.tick(30000);
    assert.equal(socket.requests.length, 4);
    socket.respond();
    t.mock.timers.tick(30000);
    const id = takeMaintenance();
    socket.respond();
    return id;
  }
  const next = nextMinute();
  assert.equal(current.maintenance, true);
  socket.receive({ method: 'player.join', params: { player } });
  socket.receive({ id: next, result: { is_maintenance: false } });
  assert.equal(current.totalPlayers, 1);
  assert.equal(current.maintenance, false);
  socket.receive({ id: nextMinute(), result: { is_maintenance: null } });
  assert.equal(current.maintenance, null);
  socket.receive({ id: nextMinute(), result: { is_maintenance: true } });
  socket.receive({ id: nextMinute(), error: { code: -32601 } });
  assert.equal(current.maintenance, null);
  socket.receive({ id: nextMinute(), result: { is_maintenance: true } });
  const expired = nextMinute();
  t.mock.timers.tick(10000);
  socket.receive({ id: expired, result: { is_maintenance: false } });
  assert.equal(current.maintenance, null);
  assert.equal(current.onlineServers, 2);
  assert.equal(sockets.length, 1);
  socket.close();
  t.mock.timers.tick(3000);
  sockets[1].onopen();
  sockets[1].respond({ ...snapshot, 'proxy.maintenance': { is_maintenance: false } });
  assert.equal(current.maintenance, false);
  stop();
  t.mock.timers.tick(60000);
  assert.equal(socket.requests.length + sockets[1].requests.length, 0);
});
