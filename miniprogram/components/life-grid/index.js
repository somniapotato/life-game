"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const canvas_1 = require("../../utils/canvas");
const draw_1 = require("../../utils/draw");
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
                this.bundle = await (0, canvas_1.queryCanvas)(this, '#grid');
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
            const records = this.properties.records || [];
            (0, draw_1.drawLifeGrid)(bundle.ctx, bundle.width, bundle.height, Number(this.properties.deathAge) || 0, records);
        },
    },
});
