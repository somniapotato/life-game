Component({
  options: { styleIsolation: 'apply-shared' },
  properties: {
    stats: {
      type: Array,
      value: [] as Array<{ key: string; label: string; value: number; color: string }>,
    },
  },
});
