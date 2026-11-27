/**
 * 小程序静态检查：
 *  - JSON 可解析
 *  - app.json 页面文件齐全
 *  - usingComponents 路径可解析
 *  - WXML 标签成对
 *  - 主包体积
 */
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const MP = resolve(ROOT, 'miniprogram');
const requireJs = process.env.REQUIRE_JS === '1';
const errors: string[] = [];
const warnings: string[] = [];

function walk(dir: string, ext: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walk(full, ext, out);
    else if (entry.name.endsWith(ext)) out.push(full);
  }
  return out;
}

for (const file of walk(MP, '.json')) {
  try {
    JSON.parse(readFileSync(file, 'utf8'));
  } catch (err) {
    errors.push(`JSON 解析失败: ${file} (${(err as Error).message})`);
  }
}

const app = JSON.parse(readFileSync(resolve(MP, 'app.json'), 'utf8')) as { pages: string[] };
for (const page of app.pages) {
  for (const ext of ['.ts', '.wxml', '.wxss', '.json']) {
    const file = resolve(MP, `${page}${ext}`);
    if (!existsSync(file)) errors.push(`缺少页面文件: ${file}`);
  }
  if (requireJs && !existsSync(resolve(MP, `${page}.js`))) {
    errors.push(`缺少编译后的页面 JS，请先运行 npm run build:mp: ${page}.js`);
  }
  const jsonPath = resolve(MP, `${page}.json`);
  if (existsSync(jsonPath)) {
    const json = JSON.parse(readFileSync(jsonPath, 'utf8')) as { usingComponents?: Record<string, string> };
    for (const [name, path] of Object.entries(json.usingComponents ?? {})) {
      const base = path.startsWith('/') ? resolve(MP, path.slice(1)) : resolve(dirname(jsonPath), path);
      for (const ext of ['.ts', '.wxml', '.wxss', '.json']) {
        if (!existsSync(`${base}${ext}`)) errors.push(`组件 ${name} 缺少 ${base}${ext}`);
      }
      if (requireJs && !existsSync(`${base}.js`)) {
        errors.push(`组件 ${name} 缺少编译后的 JS，请先运行 npm run build:mp: ${base}.js`);
      }
    }
  }
}

const SELF_CLOSING = new Set(['input', 'image']);
for (const file of walk(MP, '.wxml')) {
  const text = readFileSync(file, 'utf8').replace(/<!--[\s\S]*?-->/g, '');
  const stack: string[] = [];
  const re = /<\/?([a-zA-Z][\w-]*)((?:"[^"]*"|'[^']*'|[^>"'])*?)(\/?)>/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(text))) {
    const raw = match[0]!;
    const tag = match[1]!;
    const selfClosing = match[3] === '/' || SELF_CLOSING.has(tag);
    if (raw.startsWith('</')) {
      const last = stack.pop();
      if (last !== tag) {
        errors.push(`WXML 标签不匹配: ${file} 期望 </${last ?? '?'}> 实际 </${tag}>`);
        break;
      }
    } else if (!selfClosing) {
      stack.push(tag);
    }
  }
  if (stack.length > 0) {
    errors.push(`WXML 未闭合标签: ${file} -> ${stack.join(', ')}`);
  }
  const attrRe = /\s([a-zA-Z][\w:-]*)\s*=/g;
  let attr: RegExpExecArray | null;
  while ((attr = attrRe.exec(text))) {
    const name = attr[1]!;
    if (/[A-Z]/.test(name)) {
      errors.push(`WXML 属性名含大写，微信可能不识别: ${file} -> ${name}`);
    }
  }
}

function walkAll(dir: string, out: string[] = []): string[] {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) walkAll(full, out);
    else out.push(full);
  }
  return out;
}

const size = walkAll(MP)
  .filter((file) => !file.endsWith('.ts') && !file.endsWith('.map'))
  .reduce((sum, file) => sum + statSync(file).size, 0);
if (size > 2 * 1024 * 1024) warnings.push(`主包 ${(size / 1024).toFixed(0)}KB，接近/超过 2MB`);
else warnings.push(`主包约 ${(size / 1024).toFixed(0)}KB`);

if (errors.length) {
  console.error('✗ 静态检查失败');
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}
console.log('✓ 静态检查通过');
for (const warning of warnings) console.log(`  · ${warning}`);
