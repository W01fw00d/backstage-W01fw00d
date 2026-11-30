import {
  mapPropertyNamesToCamelCase,
  toCamelCase,
  toSnakeCase,
} from './caseConversion';

describe('caseConversion', () => {
  it('converts camelCase identifiers to snake_case', () => {
    expect(toSnakeCase('componentRef')).toBe('component_ref');
    expect(toSnakeCase('HTTPServerID')).toBe('http_server_id');
  });

  it('converts snake_case property names to camelCase', () => {
    expect(toCamelCase('component_ref')).toBe('componentRef');
    expect(toCamelCase('http_server_id')).toBe('httpServerId');
  });

  it('converts property names in row and row-list results', () => {
    expect(
      mapPropertyNamesToCamelCase([
        { component_ref: 'component:default/payments' },
      ]),
    ).toEqual([{ componentRef: 'component:default/payments' }]);
    expect(mapPropertyNamesToCamelCase({ created_at: 'timestamp' })).toEqual({
      createdAt: 'timestamp',
    });
  });

  it('leaves non-row results unchanged', () => {
    const date = new Date('2026-11-30T00:00:00.000Z');

    expect(mapPropertyNamesToCamelCase(date)).toBe(date);
    expect(mapPropertyNamesToCamelCase(1)).toBe(1);
  });
});
