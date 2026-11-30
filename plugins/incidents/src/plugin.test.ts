import { incidentsPlugin } from './plugin';

describe('incidents', () => {
  it('should export plugin', () => {
    expect(incidentsPlugin).toBeDefined();
  });
});
