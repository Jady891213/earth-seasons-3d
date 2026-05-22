import fs from 'fs';
import https from 'https';

https.get('https://geo.datav.aliyun.com/areas_v3/bound/100000.json', (res) => {
  let data = '';
  res.on('data', chunk => data += chunk);
  res.on('end', () => {
    fs.writeFileSync('src/china.json', data);
    console.log('done');
  });
}).on('error', (e) => {
  console.error(e);
});
