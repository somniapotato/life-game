export interface CanvasBundle {
  canvas: any;
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  dpr: number;
}

export function queryCanvas(scope: any, selector: string, dprOverride?: number): Promise<CanvasBundle> {
  return new Promise((resolve, reject) => {
    const query = scope ? wx.createSelectorQuery().in(scope) : wx.createSelectorQuery();
    query
      .select(selector)
      .fields({ node: true, size: true })
      .exec((res) => {
        const item = res?.[0] as { node?: any; width?: number; height?: number } | undefined;
        if (!item?.node) {
          reject(new Error(`Canvas not found: ${selector}`));
          return;
        }
        const canvas = item.node;
        const width = Math.max(1, Math.round(item.width ?? 300));
        const height = Math.max(1, Math.round(item.height ?? 150));
        const dpr = dprOverride ?? getPixelRatio();
        canvas.width = width * dpr;
        canvas.height = height * dpr;
        const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
        ctx.scale(dpr, dpr);
        resolve({ canvas, ctx, width, height, dpr });
      });
  });
}

export function getPixelRatio(): number {
  try {
    const info = (wx as any).getWindowInfo?.();
    if (info?.pixelRatio) return info.pixelRatio;
  } catch {
    // fall through
  }
  try {
    return wx.getSystemInfoSync().pixelRatio || 2;
  } catch {
    return 2;
  }
}

export function offscreenCanvas(width: number, height: number): CanvasBundle | null {
  if (!wx.createOffscreenCanvas) return null;
  const canvas = wx.createOffscreenCanvas({ type: '2d', width, height }) as any;
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
  return { canvas, ctx, width, height, dpr: 1 };
}

export function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function fitText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let value = text;
  while (value.length > 1 && ctx.measureText(`${value}…`).width > maxWidth) {
    value = value.slice(0, -1);
  }
  return `${value}…`;
}
