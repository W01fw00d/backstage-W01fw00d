import type { Knex } from 'knex';
import {
  mapPropertyNamesToCamelCase,
  toSnakeCase,
} from './caseConversion';

const clientsWithNameMappers = new WeakSet<Knex.Client>();

export function installNameMappers(db: Knex): void {
  const { client } = db;
  if (clientsWithNameMappers.has(client)) {
    return;
  }

  const { wrapIdentifier, postProcessResponse } = client.config;
  client.config.wrapIdentifier = (
    value: string,
    originalImpl: (value: string) => string,
    queryContext: unknown,
  ) => {
    const snakeCaseValue = toSnakeCase(value);
    return wrapIdentifier
      ? wrapIdentifier(snakeCaseValue, originalImpl, queryContext)
      : originalImpl(snakeCaseValue);
  };
  client.config.postProcessResponse = (
    result: unknown,
    queryContext: unknown,
  ) => {
    const processedResult = postProcessResponse
      ? postProcessResponse(result, queryContext)
      : result;
    return mapPropertyNamesToCamelCase(processedResult);
  };
  clientsWithNameMappers.add(client);
}
