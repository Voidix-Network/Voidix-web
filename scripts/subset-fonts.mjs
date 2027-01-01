import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import subsetFont from 'subset-font';

const require = createRequire(import.meta.url);
// 玩家名、服务器状态和首页的随机字母不一定出现在静态 HTML 中。
const ascii = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)).join('');
const characters = ascii + '\u00a0©·–—‘’“”•…';

export async function buildFonts() {
  const dir = new URL('../.astro/fonts/', import.meta.url);
  await mkdir(dir, { recursive: true });
  for (const [name, wght] of Object.entries({ geist: { min: 400, max: 600 }, 'geist-mono': 400 })) {
    const source = require.resolve(`@fontsource-variable/${name}/files/${name}-latin-wght-normal.woff2`);
    const font = await subsetFont(await readFile(source), characters, {
      targetFormat: 'woff2',
      variationAxes: { wght },
      preserveNameIds: [0, 13, 14],
    });
    await writeFile(new URL(`${name}.woff2`, dir), font);
  }
}
