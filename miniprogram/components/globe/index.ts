import { queryCanvas, type CanvasBundle } from '../../utils/canvas';
import { drawGlobe, type CountryDot } from '../../utils/draw';

Component({
  properties: {
    dots: {
      type: Array,
      value: [] as CountryDot[],
    },
    animate: {
      type: Boolean,
      value: true,
    },
  },
  data: {},
  lifetimes: {
    ready() {
      void this.init();
    },
    detached() {
      this.stop();
    },
  },
  pageLifetimes: {
    hide() {
      this.stop();
    },
    show() {
      if ((this as any).bundle) this.startAnimation();
    },
  },
  methods: {
    async init() {
      try {
        const bundle: CanvasBundle = await queryCanvas(this, '#globe');
        (this as any).bundle = bundle;
        (this as any).tick = 0;
        this.render();
        this.startAnimation();
      } catch {
        // Canvas 初始化失败时保持空白，不影响页面其他内容。
      }
    },
    render() {
      const bundle = (this as any).bundle as CanvasBundle | undefined;
      if (!bundle) return;
      drawGlobe(bundle.ctx, bundle.width, bundle.height, this.properties.dots as CountryDot[], (this as any).tick ?? 0);
    },
    startAnimation() {
      this.stop();
      if (!this.properties.animate) return;
      (this as any).timer = setInterval(() => {
        (this as any).tick += 0.35;
        this.render();
      }, 90);
    },
    stop() {
      const timer = (this as any).timer;
      if (timer) clearInterval(timer);
      (this as any).timer = null;
    },
  },
});
