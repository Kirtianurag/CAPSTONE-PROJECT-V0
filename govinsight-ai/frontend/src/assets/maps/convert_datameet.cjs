const shapefile = require('shapefile');
const fs = require('fs');
const path = require('path');

const shpPath = path.join(__dirname, 'datameet_repo', 'States', 'Admin2.shp');
const dbfPath = path.join(__dirname, 'datameet_repo', 'States', 'Admin2.dbf');
const outGeoJsonPath = path.join(__dirname, 'india-states.geojson');
const outJsonPath = path.join(__dirname, 'india-states.json');

async function convert() {
  console.log('Reading DataMeet shapefile:', shpPath);
  try {
    const geojson = await shapefile.read(shpPath, dbfPath);
    console.log('Converted GeoJSON. Type:', geojson.type);
    console.log('Total Features:', geojson.features ? geojson.features.length : 0);

    if (geojson.features) {
      const stateNames = geojson.features.map(f => {
        const p = f.properties || {};
        return p.ST_NM || p.st_nm || p.NAME_1 || p.state || p.name || p.ST_NAME || p.STATE || JSON.stringify(p);
      });
      console.log('All State/UT Names extracted:');
      console.log(stateNames);

      const hasJK = stateNames.some(n => String(n).toLowerCase().includes('jammu'));
      const hasLadakh = stateNames.some(n => String(n).toLowerCase().includes('ladakh'));
      console.log('Has Jammu & Kashmir?', hasJK);
      console.log('Has Ladakh?', hasLadakh);
    }

    fs.writeFileSync(outGeoJsonPath, JSON.stringify(geojson, null, 2));
    fs.writeFileSync(outJsonPath, JSON.stringify(geojson, null, 2));
    console.log('Successfully saved DataMeet GeoJSON to:', outGeoJsonPath, 'and', outJsonPath);
  } catch (err) {
    console.error('Error during conversion:', err);
  }
}

convert();
