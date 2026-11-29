import { DtPipe } from './dt.pipe';

describe('DtPipe', () => {
  const pipe = new DtPipe();

  it('formats amounts in dinars with French grouping', () => {
    expect(pipe.transform(1250).replace(/\s/g, ' ')).toBe('1 250 DT');
    expect(pipe.transform(35)).toBe('35 DT');
  });

  it('treats missing values as zero', () => {
    expect(pipe.transform(null)).toBe('0 DT');
    expect(pipe.transform(undefined)).toBe('0 DT');
  });
});
