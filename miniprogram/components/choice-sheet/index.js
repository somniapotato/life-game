"use strict";
Component({
    options: { styleIsolation: 'apply-shared' },
    properties: {
        visible: { type: Boolean, value: false },
        event: { type: Object, value: {} },
    },
    methods: {
        onChoose(e) {
            const index = Number(e.currentTarget.dataset.index);
            if (!Number.isFinite(index))
                return;
            this.triggerEvent('choose', { index });
        },
        onToggleAuto() {
            this.triggerEvent('toggleauto', {});
        },
    },
});
