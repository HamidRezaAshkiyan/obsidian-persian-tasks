export default {
  resolve: {
    alias: {
      obsidian: new URL("./tests/obsidian.ts", import.meta.url).pathname,
    },
  },
};
