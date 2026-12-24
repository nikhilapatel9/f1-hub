// 3D car models for the 2026 grid, hosted on Sketchfab and shown through its official embed.
// All are licensed CC BY 4.0: credit is shown wherever a model or its image appears.
window.F1_CARS={
  mer:{uid:"b806f1e70aa343219e7158169549b97b",car:"W17",author:"Tyler_Dave",thumb:"https://media.sketchfab.com/models/b806f1e70aa343219e7158169549b97b/thumbnails/179137beeb2d48ea87c15ac836a6b790/0d7746275ab649e9a4ca871ab49456c4.jpeg"},
  fer:{uid:"e5ca6cecdc42449283f4bed27360f2a7",car:"SF-26",author:"Tyler_Dave",thumb:"https://media.sketchfab.com/models/e5ca6cecdc42449283f4bed27360f2a7/thumbnails/e0e8eed1bb4e4a78aa3970e3354539d1/3b4c919fcc634c0aa5ea2ca866c87ce3.jpeg"},
  rbr:{uid:"0a3d24a58e0549d591a5a48c22eec383",car:"RB22",author:"Tyler_Dave",thumb:"https://media.sketchfab.com/models/0a3d24a58e0549d591a5a48c22eec383/thumbnails/4beee314b4bb49d29963cb4cece83222/2c0ce8ba858243a8827b7e2b455ffca5.jpeg"},
  mcl:{uid:"96214ad5624f42a0861f77008f8d29e7",car:"MCL40",author:"Tyler_Dave"},
  rb:{uid:"f428adad9dcb45e48310a28ea2ce4678",car:"VCARB 03",author:"ktototam9"},
  alp:null,
  has:{uid:"1f41e03886724bc6acd16c92402989bc",car:"VF-26",author:"Tyler_Dave",thumb:"https://media.sketchfab.com/models/1f41e03886724bc6acd16c92402989bc/thumbnails/8b463080e9cd4716a6bff4ec16050113/319ae99319a149f6a886eb0a6d8918a3.jpeg"},
  aud:{uid:"32bf228264b047669b100b0f1b8769ac",car:"R26",author:"Tyler_Dave",thumb:"https://media.sketchfab.com/models/32bf228264b047669b100b0f1b8769ac/thumbnails/d9e454e2bd304ae78d38f65272540876/b632da66485244b18b296ba4f7a40b82.jpeg"},
  wil:{uid:"4efa51e6d64a4192a83418f1b715c671",car:"FW48",author:"Tyler_Dave",thumb:"https://media.sketchfab.com/models/4efa51e6d64a4192a83418f1b715c671/thumbnails/6efe62cc0cc246d1bbb98d6e0dd1ee3c/9a5d31855c764d688ed812ec6b00b1a3.jpeg"},
  ast:{uid:"a50d1c7bc086455c9412470d93fc3fc7",car:"AMR26",author:"Tyler_Dave"},
  cad:{uid:"95bcd37aa7c649779efc33b90b6c023e",car:"MAC-26",author:"Tyler_Dave",thumb:"https://media.sketchfab.com/models/95bcd37aa7c649779efc33b90b6c023e/thumbnails/fea0dc0ee9054420a58ca9813db97497/fb67333e692748dfa1c6aaa642b2736e.jpeg"},
};
// Fill in any missing thumbnail from Sketchfab's public API (largest image).
window.F1_CAR_THUMB=async id=>{
  const c=window.F1_CARS[id];if(!c)return null;if(c.thumb)return c.thumb;
  try{const r=await fetch(`https://api.sketchfab.com/v3/models/${c.uid}`);const j=await r.json();const im=(j.thumbnails?.images||[]).sort((a,b)=>b.width-a.width)[0];c.thumb=im?.url||null;c.name=j.name}catch(e){}
  return c.thumb;
};
window.F1_CAR_CREDIT=id=>{const c=window.F1_CARS[id];return c?`3D model by <a href="https://sketchfab.com/${c.author}" target="_blank" rel="noopener">${c.author}</a> on <a href="https://sketchfab.com/3d-models/${c.uid}" target="_blank" rel="noopener">Sketchfab</a>, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>`:""};
