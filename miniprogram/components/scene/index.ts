import { queryCanvas, type CanvasBundle } from '../../utils/canvas';
import { drawScene, type SceneOptions } from '../../utils/draw';

Component({
  properties: {
    age: { type: Number, value: 0 },
    urban: { type: Boolean, value: false },
    weather: { type: String, value: 'sun' },
    quintile: { type: Number, value: 1 },
    family: { type: Array, value: [] },
  },
  data: {},
  observers: {
    'age,urban,weather,quintile,family': function () {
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
        (this as any).bundle = await queryCanvas(this, '#scene');
        this.render();
      } catch {
        // ignore
      }
    },
    render() {
      const bundle = (this as any).bundle as CanvasBundle | undefined;
      if (!bundle) return;
      const props = this.properties as unknown as SceneOptions;
      drawScene(bundle.ctx, bundle.width, bundle.height, {
        age: Number(props.age) || 0,
        urban: Boolean(props.urban),
        weather: (props.weather as SceneOptions['weather']) || 'sun',
        quintile: Number(props.quintile) || 1,
        family: (props.family as SceneOptions['family']) || [],
      });
    },
  },
});
