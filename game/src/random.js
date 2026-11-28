export function createRandom(seed = 1) {
  let value = (Number(seed) >>> 0) || 1;

  const next = () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };

  return {
    next,
    float(min = 0, max = 1) {
      return min + (max - min) * next();
    },
    int(min, max) {
      return Math.floor(min + next() * (max - min + 1));
    },
    pick(items) {
      return items[Math.floor(next() * items.length)];
    },
    get seed() {
      return value;
    }
  };
}

export default createRandom;
