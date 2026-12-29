const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
// Portable and Store must use the exact transparent 512px official mark from
// main:docs/assets/questrotation-icon-512.png (Beta18 media kit).
// When a future brand revision is intentional, update the canonical SVG and PNG,
// this hash and the mirrored native self-test together. The square Windows tile
// is intentionally separate and uses the same geometry on a dark background.
const root=path.join(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
const mark=fs.readFileSync(path.join(root,'web/brand-mark.png'));
assert.equal(crypto.createHash('sha256').update(mark).digest('hex'),'71730c23e40fe73d56722ecdfeb01f88cac714d4c54c7928f3b9adbad0e7ccf0');
assert.match(read('web/index.html'),/<img class="logo" src="brand-mark\.png" alt="">/);
assert.match(read('QuestRotation.csproj'),/web\\brand-mark\.png/);
assert.match(read('QuestRotation.cs'),/\{"\/brand-mark\.png","brand-mark\.png"\}/);
assert.match(read('Features23.cs'),/GetManifestResourceStream\("brand-mark\.png"\)/);
assert.match(read('web/app.js'),/querySelector\?\.\('\.brand \.logo'\)/);
assert.match(read('web/app.js'),/ctx\.drawImage\(logo,/);
console.log('PASS: canonical transparent brand asset shared by sidebar, result PNG and OBS; bundled offline route intact.');
