import { code128 } from './codes';

describe('code128', () => {
  it('builds start, data, check and stop symbols with quiet zones', () => {
    const { bars, width } = code128('LPT-00000001');
    // 1 start + 12 chars + 1 check = 14 symbols * 11 modules + stop 13 + 2 quiet zones of 10.
    expect(width).toBe(14 * 11 + 13 + 20);
    // Each symbol has 3 bars, stop has 4.
    expect(bars.length).toBe(14 * 3 + 4);
  });

  it('ignores characters a scanner cannot type', () => {
    expect(code128('AB\u0007C').width).toBe(code128('ABC').width);
  });
});
