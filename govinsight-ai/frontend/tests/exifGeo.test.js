import test from 'node:test';
import assert from 'node:assert/strict';
import { extractExifGeoFromBuffer, distanceKm, formatFileSize } from '../src/utils/exifGeo.js';

function buildSyntheticGeoJpeg({ latDeg = 21, latMin = 8, latSec = 45, lngDeg = 79, lngMin = 5, lngSec = 17 } = {}) {
  // Construct a minimal JPEG (FFD8) + APP1 (FFE1) + TIFF little-endian header with IFD0 -> DateTime & GPS IFD
  const buf = new ArrayBuffer(512);
  const view = new DataView(buf);
  const bytes = new Uint8Array(buf);

  // SOI
  view.setUint16(0, 0xFFD8, false);
  // APP1
  view.setUint16(2, 0xFFE1, false);
  view.setUint16(4, 320, false); // seg length
  // "Exif\0\0"
  bytes.set([0x45, 0x78, 0x69, 0x66, 0x00, 0x00], 6);

  const tiff = 12;
  // Little-endian TIFF header ("II", 0x002A, IFD0 at offset 8)
  view.setUint16(tiff, 0x4949, false);
  view.setUint16(tiff + 2, 0x002A, true);
  view.setUint32(tiff + 4, 8, true);

  // IFD0 at tiff + 8: 2 entries (DateTime 0x0132, GPSInfoIFDPointer 0x8825)
  const ifd0 = tiff + 8;
  view.setUint16(ifd0, 2, true);
  // Entry 0: DateTime (tag 0x0132, ASCII=2, len=20, offset=44)
  view.setUint16(ifd0 + 2, 0x0132, true);
  view.setUint16(ifd0 + 4, 2, true);
  view.setUint32(ifd0 + 6, 20, true);
  view.setUint32(ifd0 + 10, 44, true);
  // Entry 1: GPS pointer (tag 0x8825, LONG=4, len=1, offset=68)
  view.setUint16(ifd0 + 14, 0x8825, true);
  view.setUint16(ifd0 + 16, 4, true);
  view.setUint32(ifd0 + 18, 1, true);
  view.setUint32(ifd0 + 22, 68, true);

  // DateTime ASCII at tiff + 44: "2026:12:01 14:25:00\0"
  const dtStr = '2026:12:01 14:25:00\0';
  for (let i = 0; i < dtStr.length; i++) bytes[tiff + 44 + i] = dtStr.charCodeAt(i);

  // GPS IFD at tiff + 68: 4 entries (LatRef, Lat, LngRef, Lng)
  const gpsIfd = tiff + 68;
  view.setUint16(gpsIfd, 4, true);
  // GPSLatitudeRef (1, ASCII, 2, inline 'N\0')
  view.setUint16(gpsIfd + 2, 1, true);
  view.setUint16(gpsIfd + 4, 2, true);
  view.setUint32(gpsIfd + 6, 2, true);
  bytes[gpsIfd + 10] = 'N'.charCodeAt(0);
  // GPSLatitude (2, RATIONAL=5, 3, offset=130)
  view.setUint16(gpsIfd + 14, 2, true);
  view.setUint16(gpsIfd + 16, 5, true);
  view.setUint32(gpsIfd + 18, 3, true);
  view.setUint32(gpsIfd + 22, 130, true);
  // GPSLongitudeRef (3, ASCII, 2, inline 'E\0')
  view.setUint16(gpsIfd + 26, 3, true);
  view.setUint16(gpsIfd + 28, 2, true);
  view.setUint32(gpsIfd + 30, 2, true);
  bytes[gpsIfd + 34] = 'E'.charCodeAt(0);
  // GPSLongitude (4, RATIONAL=5, 3, offset=154)
  view.setUint16(gpsIfd + 38, 4, true);
  view.setUint16(gpsIfd + 40, 5, true);
  view.setUint32(gpsIfd + 42, 3, true);
  view.setUint32(gpsIfd + 46, 154, true);

  // Write DMS rationals
  const writeRational = (off, num, den) => {
    view.setUint32(off, num, true);
    view.setUint32(off + 4, den, true);
  };
  writeRational(tiff + 130, latDeg, 1);
  writeRational(tiff + 138, latMin, 1);
  writeRational(tiff + 146, latSec, 1);

  writeRational(tiff + 154, lngDeg, 1);
  writeRational(tiff + 162, lngMin, 1);
  writeRational(tiff + 170, lngSec, 1);

  return buf;
}

test('extractExifGeoFromBuffer reads GPS coordinates and timestamp from JPEG EXIF', () => {
  const buf = buildSyntheticGeoJpeg();
  const res = extractExifGeoFromBuffer(buf);
  assert.equal(res.hasGeo, true);
  assert.ok(Math.abs(res.latitude - 21.145833) < 0.0001);
  assert.ok(Math.abs(res.longitude - 79.088056) < 0.0001);
  assert.ok(res.capturedAt && res.capturedAt.startsWith('2026-12-01'));
});

test('distanceKm and formatFileSize compute expected values cleanly', () => {
  assert.equal(distanceKm(21.1458, 79.0882, 21.1458, 79.0882), 0);
  const mumbaiToPune = distanceKm(19.076, 72.8777, 18.5204, 73.8567);
  assert.ok(mumbaiToPune > 110 && mumbaiToPune < 130);
  assert.equal(formatFileSize(1536), '1.5 KB');
});
