export const site = {
  name: 'Voidix',
  title: 'Voidix Minecraft 公益服务器 | 生存与小游戏',
  description:
    'Voidix 是永久免费的《我的世界》公益服务器，提供纯净生存、起床战争等玩法，支持 Java 版与基岩版互通。在这里查看服务器地址、兼容版本和连接步骤。',
  minigameVersions: '26.1-26.3',
  qqGroupUrl:
    'https://qm.qq.com/cgi-bin/qm/qr?k=aMRoacVuxcGVSzEwfjb49oN4CWCv6yHj&jump_from=webapi&authKey=hw0EhRKGDGN1vmHD4AfK2yJCzPzSA+AXGJOEcugZpsA7KfK9GhNXpe9GNWCjCcmr',
  websocket: {
    minigame: 'wss://api.voidix.net:10203',
    survival: 'wss://svapi.voidix.net:10203',
  },
};

export type Meta = {
  path: string;
  title: string;
  description: string;
  type?: 'website' | 'article';
  noindex?: boolean;
  publishedTime?: string;
  updatedTime?: string;
};

export const metadata = {
  home: {
    path: '/',
    title: site.title,
    description: site.description,
    publishedTime: '2025-07-01T00:00:00+08:00',
    updatedTime: '2027-01-02T00:00:00+08:00',
  },
  status: {
    path: '/status/',
    title: '服务器状态与在线人数 | Voidix',
    description:
      '查看 Voidix 小游戏服和生存服是否在线、是否正在维护，以及各子服的在线人数和玩家列表。玩家变动实时推送，维护状态每分钟更新一次。',
  },
  faq: {
    path: '/faq/',
    title: '加入服务器与版本兼容常见问题 | Voidix',
    description:
      '如何加入 Voidix？小游戏服和生存服分别支持哪些 Minecraft 版本？了解基岩版连接方式、服务器是否收费，以及如何反馈问题。',
  },
  bugReport: {
    path: '/bug-report/',
    title: '游戏 Bug 反馈与建议 | Voidix',
    description:
      '通过 QQ 群或邮件联系 Voidix 管理团队。反馈游戏 Bug 时，请附上所在服务器、发生时间和复现步骤，方便我们定位问题。',
  },
  privacy: {
    path: '/privacy/',
    title: '隐私政策 | Voidix',
    updatedTime: '2027-01-02T00:00:00+08:00',
    description:
      '了解 Voidix 官网如何处理访问记录、在线玩家信息和反馈，以及安全 Cookie 和分析 Cookie 的用途。您可以在此管理或撤回同意。',
    type: 'article',
  },
} satisfies Record<string, Meta>;

export const servers = [
  {
    id: 'minigame',
    name: '小游戏',
    address: 'minigame.voidix.net',
    bedrockPort: 10205,
    version: site.minigameVersions,
    icon: 'trophy',
    description: '我们有起床战争等玩法，更多玩法正在持续更新中！',
    features: [`支持 ${site.minigameVersions}`, '尽最大努力的优化', '多种玩法可选择'],
  },
  {
    id: 'survival',
    name: '生存',
    address: 'survival.voidix.net',
    bedrockPort: 13401,
    version: '1.7.2-最新',
    icon: 'mountain',
    description: '没有花里胡哨的特效，没有乱糟糟的界面，只有最纯净的生存',
    features: ['极致的性能', '超纯净生存', '装有回档保护'],
  },
] as const;

export const navigation = [
  { href: metadata.status.path, label: '状态页' },
  { href: metadata.faq.path, label: '常见问题' },
  { href: metadata.bugReport.path, label: 'Bug 反馈' },
];

export const faq = [
  [
    '如何加入 Voidix 服务器？',
    [
      '请参考我们首页的',
      { label: 'Java 版和基岩版连接指南', href: '/#versions' },
      '。Java 版只需填写服务器地址。基岩版请分别填写地址和端口：',
      servers.map(({ name, address, bedrockPort }) => `${name}服 ${address}（端口 ${bedrockPort}）`).join('，'),
      '。',
    ],
  ],
  [
    '服务器是免费的吗？有付费项目吗？',
    ['是的，Voidix 是一个纯公益服务器，完全免费。我们没有任何付费项目或道具，致力于提供一个公平的游戏环境。'],
  ],
  [
    '服务器支持哪些 Minecraft 版本？',
    [
      `小游戏服务器支持 Java 版 ${site.minigameVersions}（信息更新可能滞后），生存服务器则使用最新的 Java 版，但也支持 1.7.2 至最新版。同时，通过 GeyserMC 技术，基岩版玩家也可以连接到我们的服务器，基岩版一般支持最新版，过旧的基岩版可能不会被支持。`,
    ],
  ],
  [
    '如果我遇到了 Bug 或者有建议，应该怎么办？',
    ['请在', { label: 'Bug 反馈页面', href: metadata.bugReport.path }, '查看联系方式，通过 QQ 群或邮件向我们反馈。'],
  ],
  [
    '我可以申请成为管理团队的一员吗？',
    [
      '我们欣赏您的这份热情！我们的“开放”理念，意味着我们乐见任何为社群做出卓越贡献、并展现出责任心的成员成为我们的一员。管理团队的加入并非通过简单申请，而是基于您在社群中的长期贡献、专业能力以及与社群理念的契合度。如果您确信自己符合要求，欢迎您通过',
      { label: '电子邮件', href: 'mailto:support@voidix.net' },
      '或现管理成员提交一份正式的申请，阐述您的动机、构想和能为社群带来的价值。我们将认真评估每一份用心的申请。',
    ],
  ],
] as const;

export const timeline = [
  [
    '2022年7月16日',
    'VBPIXEL成立',
    'VBPIXEL开始运营，在之后的两年里保持稳定运行，积累了110+名入群玩家。但由于初期架构原因，技术债逐渐积累，仅Neko一人已难以处理所有服务器问题。',
  ],
  [
    '2025年5月4日',
    '新服务器的构想',
    'Neko在EternalStar中与cyh2讨论是否需要搭建新服务器的问题，开始规划Voidix的雏形，最终正式确定将Voidix设为服务器名称。',
  ],
  ['2025年5月10日', 'Voidix开始搭建', '基于全新的技术架构，Voidix项目正式启动开发，采用现代化技术栈解决历史遗留问题。'],
  [
    '2025年5月11日',
    '新老交替',
    'Voidix正式替换VBPIXEL，后者完成历史使命。Voidix同时继承了EternalStar和VBPIXEL的核心理念：公益、免费、和谐的游戏环境。',
    'Voidix将带着这些理念，继续走下去。',
  ],
  ['2025年5月13日', '官网建设', 'Voidix官网开始搭建，采用现代化设计语言，展示服务器理念和技术特点。'],
  ['2025年7月1日', 'Voidix正式启航', 'Voidix正式启航，开启全新的Minecraft服务器篇章。'],
] as const;

export const privacySections = [
  [
    '我们收集的信息',
    '• 访问记录：IP 地址、访问时间、浏览器和设备信息、请求日志及错误信息。\n• 服务器状态：浏览器通过 WebSocket 获取小游戏服和生存服的运行时间、维护状态、在线人数和在线玩家列表。列表包括玩家名、UUID 和所在子服。\n• 联系信息：您主动通过邮件或 QQ 群提供的内容。请勿发送密码、身份证号或支付信息。\n• 访问统计：仅在您同意后，统计服务才会处理页面浏览、访问来源、设备信息和点击等使用情况。',
  ],
  [
    '信息的使用',
    '我们使用访问记录维护网站安全和排查故障，使用服务器数据展示实时状态和在线玩家。您提供的反馈用于定位游戏问题和回复您的请求。经您同意后，我们还会根据访问统计改进网站的内容和体验。',
  ],
  [
    'Cookie 和浏览器本地存储',
    '• 安全 Cookie：阿里云 ESA 可能设置 acw_tc 和 cdn_sec_tc，用于区分访问会话、识别和防范攻击。这些 Cookie 通常在 1 小时后过期，即使您拒绝访问统计也可能设置。\n• 分析 Cookie：仅在您同意后，网站才会加载统计脚本。这些脚本可能写入分析 Cookie 或读取设备信息。\n• 我们将您的选择保存在当前浏览器的本地存储（localStorage）中。重置选择或清除网站数据后，网站会再次询问。\n• 您可以随时在本页撤回同意。网站会停止加载统计和搜索收录脚本，并尝试清除本站可访问的分析 Cookie。我们无法直接删除第三方域名下的 Cookie 或第三方已收集的数据。',
  ],
  [
    '数据共享与第三方服务',
    '• 网站托管、网络加速和服务器状态服务在处理请求时可能收到您的 IP 地址、设备和请求信息。\n• 状态页使用玩家 UUID 向 Minotar 请求头像。请求头像时，Minotar 会收到该 UUID 和访问者的 IP 地址。\n• 您同意访问统计后，Google Analytics、Microsoft Clarity 和百度统计会依据各自的隐私政策处理数据。\n• 经您同意，网站会向字节跳动旗下的头条搜索提交当前页面的网址，以便收录。\n• 您同意访问统计后，网站仅在首页加载阿里云 ESA 网页监测脚本。该脚本会发送首页的完整网址、浏览器信息和页面性能指标，用于分析加载速度和交互体验。\n• 在法律要求、有效法律程序或处理安全事件时，我们可能披露必要信息。我们不出售个人信息。',
  ],
  [
    '数据保留与您的权利',
    '• 访问日志、反馈记录和统计数据的保留期限取决于服务器配置、处理反馈的需要和相应服务商的设置。\n• 您可以请求了解、更正或删除我们控制范围内的个人信息，也可以撤回对访问统计的同意。部分信息可能因安全、法律或争议处理需要依法保留。\n• 您可以向所在地的数据保护监管机构投诉。由于不同地区的法律要求不同，具体权利和适用范围以当地法律为准。',
  ],
  [
    '数据安全',
    '我们采取合理的安全措施，包括HTTPS传输、访问控制、权限管理、输入校验和异常监控。互联网传输和电子存储无法保证绝对安全；如发生可能影响您的安全事件，我们会依据适用法律采取通知和补救措施。',
  ],
  [
    '联系我们',
    '如有隐私相关问题、访问或删除请求，请联系：\n• 邮箱：support@voidix.net\n• QQ群：186438621\n请在请求中说明您的需求和可用于核验的信息。我们会在合理期限内回复，并可能在处理前进行必要的身份核验。',
  ],
] as const;

export type TeamMember = {
  name: string;
  role: string;
  description: string;
  avatar: string;
  aka?: readonly string[];
  contributions: readonly string[];
};

export const team: readonly TeamMember[] = [
  {
    name: 'NekoSora',
    role: '核心开发者',
    description: '项目创始人，主导服务器架构设计和核心插件开发',
    avatar: 'neko110923',
    aka: ['Neko*'],
    contributions: [
      '2025-至今: Voidix项目创始人',
      '成立VBPIXEL的服主，在运营两年VBPIXEL后认为VBPIXEL问题过多，于是带上CYsonHab开启了Voidix的旅途',
      '立志于搭建一个环境友好、无需付费、大家都能玩得开心的服务器',
      '负责网站后端服务搭建与主要编程开发',
    ],
  },
  {
    name: 'CYAN-HEX',
    role: '核心开发者',
    description: '项目联合创始人，主导插件开发与服务器维护等，也参与部分服务器架构搭建',
    avatar: 'cyh2',
    aka: ['cyh', 'CYsonHab'],
    contributions: ['2025-至今: Voidix联合创始人', '现任EternalStar服主', '负责次要编程开发'],
  },
  {
    name: 'ASKLL',
    role: '服务器管理员',
    description: '网站设计，负责Voidix官网的视觉设计和用户体验',
    avatar: 'ASKLL',
    contributions: ['2025-至今: 网站设计与开发', '负责Voidix网站功能设计', '提升用户界面友好度和交互体验'],
  },
  {
    name: 'Momoi123',
    role: '测试组成员',
    description: '测试Voidix的各项新功能以确保正确',
    avatar: 'Momoi123',
    aka: ['才羽桃井'],
    contributions: ['2026-至今: 功能与玩法测试', '负责Voidix新功能的测试与反馈', '提升用户界面友好度与确保功能正确'],
  },
] as const;
