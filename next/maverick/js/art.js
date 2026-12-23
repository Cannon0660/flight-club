// Painted art from the creative director. Each slot loads a file with an exact name from paper/art/.
// Until a file arrives, the game draws its own placeholder scene, so nothing is ever blank.
//   art/valley_backdrop.png   2048x1024  painted sky and mountains behind Rainbow Valley
//   art/our_fleet_hangar.png  1920x1080  the Our Fleet hangar
//   art/rainbow_valley_card.png 1600x1000 Rainbow Valley card art, shown behind the division's home screen
function slot(file) {
  const a = { file, ok: false, img: null };
  if (typeof Image === 'undefined') return a;
  a.img = new Image();
  a.img.onload = () => { a.ok = a.img.naturalWidth > 0; };
  a.img.onerror = () => { a.ok = false; };
  a.img.src = 'art/' + file;
  return a;
}
export const ART = { valley: slot('valley_backdrop.png'), hangar: slot('our_fleet_hangar.png'), card: slot('rainbow_valley_card.png') };
// Fill the screen with a picture, keeping its shape. pan is 0..1 across whatever does not fit.
export function cover(ctx, a, W, H, pan = 0.5, zoom = 1) {
  const im = a.img, k = Math.max(W / im.naturalWidth, H / im.naturalHeight) * zoom;
  const w = im.naturalWidth * k, h = im.naturalHeight * k;
  ctx.drawImage(im, -(w - W) * Math.max(0, Math.min(1, pan)), -(h - H) * 0.5, w, h);
}
