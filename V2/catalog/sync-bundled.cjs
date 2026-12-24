const fs=require('node:fs'),path=require('node:path');
const data=JSON.parse(fs.readFileSync(path.join(__dirname,'challenges.json'),'utf8'));
fs.writeFileSync(path.join(__dirname,'../web/catalog24-data.js'),"/* Generated from V2/catalog/challenges.json; data only. */\n(function(root){const data="+JSON.stringify(data)+";if(typeof module==='object')module.exports=data;else root.QRCatalogData=data})(globalThis);\n");
