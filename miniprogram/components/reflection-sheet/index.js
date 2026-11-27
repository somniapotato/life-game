"use strict";
Component({
    options: { styleIsolation: 'apply-shared' },
    properties: {
        visible: { type: Boolean, value: false },
        age: { type: Number, value: 0 },
    },
    data: {
        text: '',
    },
    observers: {
        visible(visible) {
            if (visible)
                this.setData({ text: '' });
        },
    },
    methods: {
        onInput(e) {
            this.setData({ text: e.detail.value });
        },
        onSubmit() {
            this.triggerEvent('submit', { text: this.data.text });
        },
        onSkip() {
            this.triggerEvent('skip', {});
        },
    },
});
