/* Colouring: original vector scenes, big taps, no score and no timer.
   Every fillable shape carries class "rg"; tapping it paints the chosen colour. */
window.COLOUR = (function(){
  var C = ["#F2544B","#3E8BE8","#F7C531","#38B36A","#F08A24","#9B5DE5","#F27AA8","#8B5E3C"];

  var ART = [
    { id:"duck", title:"بطة", w:400, h:400, svg:
      '<path class="rg" d="M20 200 C46 196 76 206 104 220 C96 168 126 126 190 112 C214 108 232 104 246 92 C238 62 262 40 296 40 C332 40 358 66 358 102 C358 138 334 162 300 162 C288 162 280 158 274 152 C268 176 268 196 274 214 C286 244 268 270 232 276 C190 282 140 262 104 236 C78 218 48 206 20 200 Z"/>' +
      '<path class="rg" d="M354 92 C394 90 400 104 400 112 C400 124 388 134 352 132 Z"/>' +
      '<path class="rg" d="M150 178 C186 152 236 154 258 176 C232 210 182 214 150 178 Z"/>' +
      '<circle cx="308" cy="86" r="11" fill="#22324a"/>' +
      '<path d="M164 262 L164 316 M220 258 L220 316" stroke="#F08A24" stroke-width="16" stroke-linecap="round"/>' +
      '<path class="rg" d="M128 316 C144 304 168 304 180 316 C180 334 156 346 138 334 Z"/>' +
      '<path class="rg" d="M192 316 C208 304 232 304 244 316 C244 334 220 346 202 334 Z"/>' },
    { id:"apple", title:"تفاحة", w:400, h:400, svg:
      '<path class="rg" d="M200 108 C150 78 82 96 62 156 C40 220 78 300 132 328 C166 346 186 332 200 332 C214 332 234 346 268 328 C322 300 360 220 338 156 C318 96 250 78 200 108 Z"/>' +
      '<path class="rg" d="M198 110 C190 82 196 52 214 34 C226 58 220 92 198 110 Z"/>' +
      '<path class="rg" d="M216 74 C242 44 292 40 316 60 C296 92 246 100 216 74 Z"/>' +
      '<circle cx="150" cy="196" r="12" fill="#22324a"/>' +
      '<circle cx="250" cy="196" r="12" fill="#22324a"/>' +
      '<path d="M176 236 Q200 262 224 236" stroke="#22324a" stroke-width="9" fill="none" stroke-linecap="round"/>' },
    { id:"house", title:"بيت", w:400, h:400, svg:
      '<circle class="rg" cx="330" cy="74" r="34"/>' +
      '<path class="rg" d="M96 196 L200 96 L304 196 Z"/>' +
      '<path class="rg" d="M92 196 L308 196 L308 330 C308 340 300 348 290 348 L110 348 C100 348 92 340 92 330 Z"/>' +
      '<path class="rg" d="M168 348 L168 268 C168 258 176 250 186 250 L214 250 C224 250 232 258 232 268 L232 348 Z"/>' +
      '<rect class="rg" x="118" y="222" width="46" height="46" rx="8"/>' +
      '<rect class="rg" x="236" y="222" width="46" height="46" rx="8"/>' +
      '<path d="M141 222 v46 M118 245 h46" stroke="#22324a" stroke-width="5" opacity=".45"/>' +
      '<path d="M259 222 v46 M236 245 h46" stroke="#22324a" stroke-width="5" opacity=".45"/>' +
      '<circle cx="214" cy="300" r="7" fill="#22324a"/>' },
    { id:"fish", title:"سمكة", w:400, h:400, svg:
      '<path class="rg" d="M110 200 C110 148 160 112 216 112 C286 112 336 152 352 200 C336 248 286 288 216 288 C160 288 110 252 110 200 Z"/>' +
      '<path class="rg" d="M108 200 C78 176 50 150 38 128 C36 172 36 228 38 272 C50 250 78 224 108 200 Z"/>' +
      '<path class="rg" d="M200 116 C214 78 240 60 262 62 C256 92 236 112 214 120 Z"/>' +
      '<path class="rg" d="M196 284 C210 316 236 330 258 326 C250 300 232 286 210 282 Z"/>' +
      '<circle cx="300" cy="176" r="12" fill="#22324a"/>' +
      '<circle class="rg" cx="76" cy="96" r="16"/>' +
      '<circle class="rg" cx="44" cy="60" r="10"/>' },
    { id:"car", title:"عربية", w:400, h:400, svg:
      '<path class="rg" d="M56 250 C40 250 28 240 28 224 L28 206 C28 190 40 180 56 180 L96 180 L128 118 C134 106 146 98 160 98 L240 98 C254 98 266 106 272 118 L304 180 L344 180 C360 180 372 190 372 206 L372 224 C372 240 360 250 344 250 Z"/>' +
      '<path class="rg" d="M146 176 L170 126 C172 122 176 120 180 120 L200 120 L200 176 Z"/>' +
      '<path class="rg" d="M216 120 L236 120 C240 120 244 122 246 126 L270 176 L216 176 Z"/>' +
      '<circle class="rg" cx="118" cy="262" r="44"/>' +
      '<circle class="rg" cx="286" cy="262" r="44"/>' +
      '<circle cx="118" cy="262" r="18" fill="#fff" stroke="#22324a" stroke-width="5"/>' +
      '<circle cx="286" cy="262" r="18" fill="#fff" stroke="#22324a" stroke-width="5"/>' +
      '<circle cx="352" cy="206" r="10" fill="#F7C531"/>' },
  ];

  return {palette:C, art:ART};
})();
