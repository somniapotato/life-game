"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const canvas_1 = require("../../utils/canvas");
const draw_1 = require("../../utils/draw");
Component({
    properties: {
        dots: {
            type: Array,
            value: [],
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
            if (this.bundle)
                this.startAnimation();
        },
    },
    methods: {
        async init() {
            try {
                const bundle = await (0, canvas_1.queryCanvas)(this, '#globe');
                this.bundle = bundle;
                this.tick = 0;
                this.render();
                this.startAnimation();
            }
            catch (_a) {
                // Canvas 初始化失败时保持空白，不影响页面其他内容。
            }
        },
        render() {
            var _a;
            const bundle = this.bundle;
            if (!bundle)
                return;
            (0, draw_1.drawGlobe)(bundle.ctx, bundle.width, bundle.height, this.properties.dots, (_a = this.tick) !== null && _a !== void 0 ? _a : 0);
        },
        startAnimation() {
            this.stop();
            if (!this.properties.animate)
                return;
            this.timer = setInterval(() => {
                this.tick += 0.35;
                this.render();
            }, 90);
        },
        stop() {
            const timer = this.timer;
            if (timer)
                clearInterval(timer);
            this.timer = null;
        },
    },
});
