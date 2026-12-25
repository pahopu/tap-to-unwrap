import qrcode from 'qrcode-generator';

const QUIET_ZONE = 4;

function encode(text, correction) {
  const qr = qrcode(0, correction);
  qr.addData(text);
  qr.make();
  return qr;
}

// Returns the number of modules across, a measure of how hard the code is to scan.
export function drawQr(canvas, text, size = 1024) {
  let qr;
  try {
    qr = encode(text, 'M');
  } catch {
    // The very longest links only fit with less error correction.
    qr = encode(text, 'L');
  }
  const modules = qr.getModuleCount();
  // Dense codes get a larger picture rather than tiny cells.
  const cell = Math.max(6, Math.floor(size / (modules + QUIET_ZONE * 2)));
  canvas.width = canvas.height = cell * (modules + QUIET_ZONE * 2);
  const context = canvas.getContext('2d');
  context.fillStyle = '#fff';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = '#000';
  for (let row = 0; row < modules; row++) {
    for (let column = 0; column < modules; column++) {
      if (qr.isDark(row, column)) {
        context.fillRect((column + QUIET_ZONE) * cell, (row + QUIET_ZONE) * cell, cell, cell);
      }
    }
  }
  return modules;
}
