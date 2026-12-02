import path from 'path';
import fs from 'fs';
import YAML from 'yamljs';

export function loadOpenApiSpec(): Record<string, unknown> {
  const candidates = [
    path.resolve(__dirname, '../../../docs/openapi.yaml'),
    path.resolve(process.cwd(), '../docs/openapi.yaml'),
  ];

  for (const filePath of candidates) {
    if (fs.existsSync(filePath)) {
      return YAML.load(filePath) as Record<string, unknown>;
    }
  }

  return {
    openapi: '3.0.3',
    info: { title: 'FurniHome API', version: '1.0.0' },
    paths: {},
  };
}
