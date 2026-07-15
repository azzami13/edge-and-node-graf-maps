import type {
  RawEdgeFeatureCollection,
  RawNodeFeatureCollection,
} from '../types/geojson';

export class GeoJsonParseError extends Error {
  readonly fileName: string;

  constructor(message: string, fileName: string) {
    super(message);
    this.name = 'GeoJsonParseError';
    this.fileName = fileName;
  }
}

/** Reads a File via FileReader (browser-safe, works for large files without blocking string concat). */
function readFileAsText(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error ?? new Error('File read failed'));
    reader.readAsText(file);
  });
}

function assertFeatureCollection(json: unknown, fileName: string): asserts json is {
  type: string;
  features: unknown[];
} {
  if (
    typeof json !== 'object' ||
    json === null ||
    (json as { type?: unknown }).type !== 'FeatureCollection' ||
    !Array.isArray((json as { features?: unknown }).features)
  ) {
    throw new GeoJsonParseError(
      'File bukan GeoJSON FeatureCollection yang valid.',
      fileName,
    );
  }
}

export async function parseNodeFile(file: File): Promise<RawNodeFeatureCollection> {
  const text = await readFileAsText(file);
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new GeoJsonParseError('Gagal parse JSON: format tidak valid.', file.name);
  }
  assertFeatureCollection(json, file.name);
  return json as RawNodeFeatureCollection;
}

export async function parseEdgeFile(file: File): Promise<RawEdgeFeatureCollection> {
  const text = await readFileAsText(file);
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new GeoJsonParseError('Gagal parse JSON: format tidak valid.', file.name);
  }
  assertFeatureCollection(json, file.name);
  return json as RawEdgeFeatureCollection;
}
