// debug_geometry_check.ts
import fs from 'fs';
import readline from 'readline';

async function checkEdgeGeometries() {
  const fileStream = fs.createReadStream('./sample-data/road_edges_cleaned.geojson');
  const rl = readline.createInterface({ input: fileStream, crlfDelay: Infinity });

  let featureCount = 0;
  let validLineStringCount = 0;
  let invalidGeometryCount = 0;
  let buffer = '';
  let braceCount = 0;
  let inFeaturesArray = false;

  console.log('Starting geometry check for all edges...');

  for await (const line of rl) {
    if (!inFeaturesArray) {
      if (line.trim().startsWith('"features"')) {
        inFeaturesArray = true;
      }
      continue;
    }
    
    const trimmedLine = line.trim();
    if (trimmedLine.startsWith('{')) {
        buffer = '';
        braceCount = 0;
    }

    if (inFeaturesArray) {
        buffer += line;
        for (const char of line) {
            if (char === '{') braceCount++;
            else if (char === '}') braceCount--;
        }
    }
    
    if (inFeaturesArray && braceCount === 0 && buffer.trim()) {
        featureCount++;
        try {
            const featureJson = buffer.trim().endsWith(',') ? buffer.trim().slice(0, -1) : buffer.trim();
            const feature = JSON.parse(featureJson);
            
            if (feature.geometry && feature.geometry.type === 'LineString' && feature.geometry.coordinates.length >= 2) {
                validLineStringCount++;
            } else {
                invalidGeometryCount++;
            }
        } catch (e) {
            invalidGeometryCount++;
        }
        buffer = '';
        braceCount = 0;
    }

    if (featureCount % 10000 === 0 && featureCount > 0) {
        process.stdout.write(`Processed ${featureCount} features...`);
    }
  }
  
  console.log('
--- Geometry Check Complete ---');
  console.log(`Total features parsed: ${featureCount}`);
  console.log(`Valid LineStrings (>= 2 coords): ${validLineStringCount}`);
  console.log(`Invalid or missing geometries: ${invalidGeometryCount}`);
  console.log('-------------------------------');

  rl.close();
}

checkEdgeGeometries().catch(console.error);
