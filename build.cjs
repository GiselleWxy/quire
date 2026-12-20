'use strict';
const {readFileSync, writeFileSync} = require('node:fs');
const read = name => readFileSync(require('node:path').join(__dirname,name),'utf8');
const html = read('index.html')
  .replace('<link rel="stylesheet" href="press.css">',()=>'<style>'+read('press.css')+'</style>')
  .replace(/<script src="(fold|table).js"><\/script>/g,(_,name)=>'<script>'+read(name+'.js')+'</script>');
writeFileSync(require('node:path').join(__dirname,'Quire.html'), html);
