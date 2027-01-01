import { servers, site } from '../data/site';
import { watchStatus, type ServerNode, type Status } from './status-client';

type Network = keyof typeof site.websocket;
const networks = Object.keys(site.websocket) as Network[];
const sources: Record<Network, Status | null | undefined> = { minigame: undefined, survival: undefined };

const find = <T extends HTMLElement = HTMLElement>(root: ParentNode, selector: string) =>
  root.querySelector<T>(selector)!;
function write(selector: string, value: string, root: ParentNode = document) {
  root.querySelectorAll(selector).forEach((node) => {
    if (node.textContent !== value) node.textContent = value;
  });
}

function writeMetric(selector: string, value: string) {
  document.querySelectorAll(selector).forEach((node) => {
    if (node.textContent === value) return;
    const parts = value.split(/(\d+)/).map((part, index) => {
      if (index % 2 === 0) return part;
      const number = document.createElement('span');
      number.textContent = part;
      return number;
    });
    node.replaceChildren(...parts);
  });
}

function format(seconds: number) {
  if (!seconds || seconds < 0) return '0分';
  const minute = 60,
    hour = 3600,
    day = 86400,
    year = day * 365;
  if (seconds >= year) return `${Math.floor(seconds / year)}年 ${Math.floor((seconds % year) / day)}天`;
  if (seconds >= 100 * day) return `${Math.floor(seconds / day)}天`;
  if (seconds >= day) return `${Math.floor(seconds / day)}天 ${Math.floor((seconds % day) / hour)}时`;
  if (seconds >= hour) return `${Math.floor(seconds / hour)}时 ${Math.floor((seconds % hour) / minute)}分`;
  return `${Math.max(0, Math.floor(seconds / minute))}分`;
}

function reconcile<T>(
  container: HTMLElement,
  items: T[],
  key: (item: T) => string,
  render: (item: T, node: HTMLElement) => void,
) {
  const previous = new Map([...container.children].map((child) => [(child as HTMLElement).dataset.key, child]));
  items.forEach((item, index) => {
    const id = key(item);
    const [template] = id.split(':');
    let node = previous.get(id) as HTMLElement | undefined;
    if (!node) {
      node = find<HTMLTemplateElement>(document, '#' + template).content.firstElementChild!.cloneNode(
        true,
      ) as HTMLElement;
      node.dataset.key = id;
    }
    previous.delete(id);
    if (node !== container.children[index]) container.insertBefore(node, container.children[index] ?? null);
    render(item, node);
  });
  previous.forEach((node) => node.remove());
}

function renderTree(container: HTMLElement, tree: ServerNode[], status: Status) {
  const stats = { online: 0, total: 0, players: 0 };
  reconcile(
    container,
    tree,
    (node) => (node.type === 'CATEGORY' ? 'server-group:' : 'server-card:') + node.id,
    (node, card) => {
      write('[data-name]', node.friendlyName || node.id, card.firstElementChild!);
      if (node.type === 'CATEGORY') {
        const summary = find(card, 'summary');
        const children = renderTree(find(card, '[data-group-panel]'), node.children ?? [], status);
        write('[data-online]', `${children.online}/${children.total} 服务器在线`, summary);
        write('[data-count]', `子服共 ${children.players} 人`, summary);
        stats.online += children.online;
        stats.total += children.total;
        stats.players += children.players;
        return;
      }

      const server = status.servers.get(node.id)!;
      const players = status.playersOn(node.id);
      const count = server.playerCount;
      stats.total++;
      if (server.online) stats.online++;
      stats.players += count;
      const implementing = node.extra?.status === 'implementing';
      const label = implementing ? '施工中' : server.online ? '在线' : '离线';
      const color = implementing ? 'bg-yellow-500' : server.online ? 'bg-green-500' : 'bg-red-500';
      find(card, '[data-dot]').className = 'size-2 justify-self-center rounded-full ' + color;
      write('[data-description]', [label, server.version?.name].filter(Boolean).join(' • '), card);
      write('[data-count]', server.online && !implementing ? `${count} 玩家` : '', card);
      const error = find(card, '[data-error]');
      error.hidden = server.online || !server.error;
      if (!error.hidden) error.textContent = server.error!;
      const toggle = find(card, '[data-toggle-players]');
      toggle.hidden = !server.online || !players.length;
      write(
        '[data-player-heading]',
        players.length === count ? '在线玩家' : `通过当前代理连接的玩家（${players.length}）`,
        card,
      );
      find(card, '[data-player-panel]').hidden = toggle.hidden || toggle.ariaExpanded !== 'true';
      reconcile(
        find(card, '[data-players]'),
        players,
        (player) => 'player-card:' + player.uuid,
        (player, row) => {
          write('[data-name]', player.name, row);
          const image = find<HTMLImageElement>(row, 'img');
          if (!image.hasAttribute('src')) {
            image.onerror = () => {
              image.hidden = true;
            };
            image.src = 'https://minotar.net/avatar/' + encodeURIComponent(player.uuid);
            find(row, '[title]').hidden = player.uuid.split('-')[2]?.[0] !== '4';
          }
        },
      );
    },
  );
  return stats;
}

document.querySelector('[data-server-groups]')?.addEventListener('click', (event) => {
  const button = (event.target as Element).closest<HTMLElement>('[data-toggle-players]');
  if (!button) return;
  const open = button.ariaExpanded === 'true';
  button.ariaExpanded = String(!open);
  write('[data-toggle-label]', open ? '查看列表' : '隐藏列表', button);
  find(button.closest('article')!, '[data-player-panel]').hidden = open;
});

const colors = {
  unknown: { text: 'text-gray-400', dot: 'bg-gray-400' },
  warning: { text: 'text-yellow-400', dot: 'bg-yellow-500' },
  online: { text: 'text-green-400', dot: 'bg-green-500' },
  offline: { text: 'text-red-400', dot: 'bg-red-500' },
};
const statusTextColors = Object.values(colors).map(({ text }) => text);

function renderNetwork(id: Network, status: Status | null | undefined) {
  const online = status && status.onlineServers > 0;
  let color = colors.unknown;
  if (status) color = status.maintenance ? colors.warning : online ? colors.online : colors.offline;
  document.querySelectorAll<HTMLElement>(`[data-status="${id}"], [data-network-status="${id}"]`).forEach((node) => {
    const detailed = node.hasAttribute('data-network-status');
    if (!status) node.textContent = status === undefined ? '连接中...' : '重连中...';
    else if (status.maintenance) node.textContent = detailed ? `维护中 · 代理在线 ${status.totalPlayers} 人` : '维护中';
    else if (detailed) {
      const label = online ? `代理在线 ${status.totalPlayers} 人` : '离线';
      node.textContent = status.maintenance === null ? label + ' · 维护状态未知' : label;
    } else node.textContent = online ? `${status.totalPlayers} 人在线` : '离线';
    node.classList.remove(...statusTextColors);
    node.classList.add(color.text);
  });
  document.querySelectorAll<HTMLElement>(`[data-status-dot="${id}"]`).forEach((node) => {
    node.className = 'size-2 shrink-0 rounded-full ' + color.dot;
    if (online || status?.maintenance) node.classList.add('animate-pulse');
  });
  writeMetric(`[data-current-uptime="${id}"]`, status ? format(status.runtime.current_running_time) : '—');
  write(`[data-total-uptime="${id}"]`, status ? format(status.runtime.total_running_time) : '—');
  const container = document.querySelector<HTMLElement>(`[data-tree="${id}"]`);
  if (container) {
    const notice = find(document, `[data-tree-notice="${id}"]`);
    container.hidden = !status?.tree.length;
    notice.hidden = !container.hidden;
    if (status?.tree.length) renderTree(container, status.tree, status);
    else notice.textContent = status === undefined ? '获取中...' : status === null ? '连接中断，正在重连' : '暂无子服';
  }
}

function renderTotals() {
  const connected = Object.values(sources).filter((s): s is Status => Boolean(s));
  const complete = connected.length === networks.length;
  const loading = Object.values(sources).includes(undefined);
  const text = complete ? '已连接' : loading ? '连接中...' : connected.length ? '部分连接中断，正在重连' : '重连中...';
  const dot = complete ? 'bg-green-400' : 'bg-gray-400';
  write('[data-connection-text]', text);
  const indicator = document.querySelector('[data-connection-dot]');
  if (indicator) indicator.className = 'h-2 w-2 rounded-full ' + dot;
  const players = connected.reduce((n, s) => n + s.totalPlayers, 0);
  const online = connected.reduce((n, s) => n + s.onlineServers, 0);
  const total = connected.reduce((n, s) => n + s.servers.size, 0);
  write('[data-footer-players]', complete ? String(players) : '—');
  writeMetric('[data-stat-total-players]', connected.length ? String(players) : '—');
  writeMetric('[data-total-players]', connected.length ? `${players}人` : '—');
  const partial = !complete && servers.find(({ id }) => sources[id]);
  write('[data-stat-scope]', complete ? '小游戏与生存服合计' : partial ? `仅统计${partial.name}服` : '获取中...');
  writeMetric('[data-stat-online-servers]', connected.length ? `${online}/${total}` : '—');

  const maintenance = servers.filter(({ id }) => sources[id]?.maintenance);
  const allOnline = complete && connected.every((s) => s.onlineServers > 0);
  let summary = text;
  let color = colors.unknown;
  if (maintenance.length) {
    summary = maintenance.map(({ name }) => name + '服').join('、') + '维护中';
    if (!complete) summary += ' · ' + text;
    color = colors.warning;
  } else if (allOnline) {
    const healthy = connected.every((s) => s.maintenance === false);
    summary = healthy ? '正常运行' : '在线 · 维护状态未知';
    color = healthy ? colors.online : colors.warning;
  } else if (complete) {
    summary = online ? '部分离线' : '离线';
    color = online ? colors.warning : colors.offline;
  }
  find(document, '[data-footer-dot]').className = 'size-2 shrink-0 rounded-full ' + color.dot;
  const footer = find(document, '[data-footer-status]');
  footer.className = 'text-sm font-medium ' + color.text;
  footer.textContent = '服务器状态: ' + summary;
}

function start(anchor: Element | null = null) {
  if (anchor) {
    const cancel = () => (anchor = null);
    for (const event of ['wheel', 'pointerdown', 'keydown', 'touchstart']) {
      window.addEventListener(event, cancel, { once: true, passive: true });
    }
  }
  const stop = networks.map((id) =>
    watchStatus(site.websocket[id], (status) => {
      sources[id] = status;
      renderNetwork(id, status);
      renderTotals();
      if (status) {
        const now = new Date();
        write('[data-footer-updated]', now.toLocaleString('zh-CN'));
        write('[data-status-updated]', now.toLocaleTimeString('zh-CN'));
      }
      if (anchor && !Object.values(sources).includes(undefined)) {
        if (location.hash === '#' + anchor.id) anchor.scrollIntoView({ behavior: 'instant' });
        anchor = null;
      }
    }),
  );
  window.addEventListener('pagehide', () => stop.forEach((close) => close()), { once: true });
}

const target = document.getElementById(location.hash.slice(1));
start(target?.parentElement?.hasAttribute('data-server-groups') ? target : null);
window.addEventListener('pageshow', (event) => {
  if (!event.persisted) return;
  for (const id of networks) {
    sources[id] = undefined;
    renderNetwork(id, undefined);
  }
  renderTotals();
  start();
});
