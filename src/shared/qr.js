import qrcode from 'qrcode-generator';

const QUIET_ZONE = 4;

export function drawQr(canvas, text, size = 1024) {
  const qr = qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  const modules = qr.getModuleCount();
  const cell = Math.floor(size / (modules + QUIET_ZONE * 2));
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
}
