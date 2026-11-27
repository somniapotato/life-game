import { queryCanvas, type CanvasBundle } from '../../utils/canvas';
import { drawLifeGrid } from '../../utils/draw';

Component({
  properties: {
    deathAge: { type: Number, value: 0 },
    records: { type: Array, value: [] },
  },
  data: {},
  observers: {
    'deathAge,records': function () {
      this.render();
    },
  },
  lifetimes: {
    ready() {
      void this.init();
    },
  },
  methods: {
    async init() {
      try {
        (this as any).bundle = await queryCanvas(this, '#grid');
        this.render();
      } catch {
        // ignore
      }
    },
    render() {
      const bundle = (this as any).bundle as CanvasBundle | undefined;
      if (!bundle) return;
      const records = (this.properties.records as Array<{ age: number; kind: string }>) || [];
      drawLifeGrid(bundle.ctx, bundle.width, bundle.height, Number(this.properties.deathAge) || 0, records);
    },
  },
});
