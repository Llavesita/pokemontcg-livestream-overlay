const https = require('https');

function check(url) {
  https.get(url, (res) => {
    console.log(url, res.statusCode);
  });
}

check('https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/TWM/TWM_143_R_EN.png');
check('https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/TWM/TWM_143_R_EN_B.png');
check('https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/DRI/DRI_019_R_EN_B.png');
check('https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/DRI/DRI_19_R_EN_B.png');
check('https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/DRI/DRI_081_R_EN_B.png');
check('https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/DRI/DRI_087_R_EN_B.png');
check('https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/DRI/DRI_019_R_EN.png');
check('https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/DRI/DRI_19_R_EN.png');
