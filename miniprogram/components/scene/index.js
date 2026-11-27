"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const canvas_1 = require("../../utils/canvas");
const draw_1 = require("../../utils/draw");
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
                this.bundle = await (0, canvas_1.queryCanvas)(this, '#scene');
                this.render();
            }
            catch (_a) {
                // ignore
            }
        },
        render() {
            const bundle = this.bundle;
            if (!bundle)
                return;
            const props = this.properties;
            (0, draw_1.drawScene)(bundle.ctx, bundle.width, bundle.height, {
                age: Number(props.age) || 0,
                urban: Boolean(props.urban),
                weather: props.weather || 'sun',
                quintile: Number(props.quintile) || 1,
                family: props.family || [],
            });
        },
    },
});
