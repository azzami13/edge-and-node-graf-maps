// debug_crs.ts
import fs from 'fs';
import readline from 'readline';
import proj4 from 'proj4';
import type { LatLng, UtmCoord } from './src/types/graph';

// Logic from coordinate.ts
const SOURCE_PROJ = '+proj=utm +zone=48 +south +datum=WGS84 +units=m +no_defs +type=crs';
const TARGET_PROJ = 'WGS84';
const transformer = proj4(SOURCE_PROJ, TARGET_PROJ);

function utmToLatLng(coord: UtmCoord): LatLng {
  const [lng, lat] = transformer.forward([coord[0], coord[1]]);
  return [lat, lng];
}

// Streaming parser
async function findAndProcessEdge(edgeId: number) {
  const fileStream = fs.createReadStream('./sample-data/road_edges_cleaned.geojson');
  const rl = readline.createInterface({ input: fileStream, crlfDelay: Infinity });

  let buffer = '';
  let braceCount = 0;
  let featureFound = false;
  let inFeaturesArray = false;

  console.log(`Starting search for edge_id: ${edgeId}...`);

  for await (const line of rl) {
    if (!inFeaturesArray) {
      if (line.trim().startsWith('"features"')) {
        inFeaturesArray = true;
      }
      continue;
    }

    if (!featureFound && line.includes(`"edge_id": ${edgeId}`)) {
      featureFound = true;
    }

    if (featureFound) {
      buffer += line;
      for (const char of line) {
        if (char === '{') braceCount++;
        else if (char === '}') braceCount--;
      }
      
      if (braceCount === 0 && buffer.trim()) {
        try {
          const featureJson = buffer.trim().endsWith(',') ? buffer.trim().slice(0, -1) : buffer.trim();
          const feature = JSON.parse(featureJson);
          
          console.log('---');
          console.log(`Found Feature for edge_id: ${edgeId}`);
          console.log('---');

          const geometry = feature.geometry;
          if (geometry && geometry.type === 'LineString') {
            const geometryUtm = geometry.coordinates;
            console.log('Original geometryUtm (first 5):', JSON.stringify(geometryUtm.slice(0, 5)));

            if (geometryUtm.length > 0) {
              const firstCoordUtm = geometryUtm[0];
              const firstCoordLatLng = utmToLatLng([firstCoordUtm[0], firstCoordUtm[1]]);

              console.log('---');
              console.log('Transformation Check');
              console.log('---');
              console.log('UTM Input:', JSON.stringify(firstCoordUtm));
              console.log('LatLng Output:', JSON.stringify(firstCoordLatLng));
              console.log('---');
            } else {
              console.log('Edge has no coordinates.');
            }
          } else {
            console.log('Feature is not a LineString or has no geometry.');
          }
        } catch (e) {
          console.error('Failed to parse feature JSON:', e);
        }
        break; 
      }
    }
  }
  
  if (!featureFound) {
    console.log(`Edge with edge_id: ${edgeId} not found.`);
  }

  rl.close();
}

findAndProcessEdge(2).catch(console.error);
