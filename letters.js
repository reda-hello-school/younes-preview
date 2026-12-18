/* Renders one Arabic letter as a tracing guide: a thick body plus separate dots. */
window.letterGuide = function(size, glyph){
  var fs = Math.round(size * 0.72);
  var font = "700 " + fs + "px NaskhAr, BalooAr, sans-serif";

  function drawRaw(width){
    var cv = document.createElement("canvas");
    cv.width = size; cv.height = size;
    var c = cv.getContext("2d");
    c.font = font; c.textAlign = "center"; c.textBaseline = "middle";
    c.fillStyle = "#000"; c.strokeStyle = "#000";
    c.lineWidth = width; c.lineJoin = "round"; c.lineCap = "round";
    c.fillText(glyph, size / 2, size / 2);
    if(width > 0) c.strokeText(glyph, size / 2, size / 2);  /* heavier: widen the 700 weight for a finger */
    return cv;
  }

  /* count closed counters (holes) so a widened stroke never fills one in */
  function holes(cv){
    var d = cv.getContext("2d").getImageData(0, 0, size, size).data;
    var seen = new Uint8Array(size * size), n = 0, stack = [];
    for(var y0 = 0; y0 < size; y0++) for(var x0 = 0; x0 < size; x0++){
      var i0 = y0 * size + x0;
      if(seen[i0] || d[i0 * 4 + 3] > 110) continue;
      var touch = false; stack.length = 0; stack.push(i0); seen[i0] = 1;
      while(stack.length){
        var p = stack.pop(), px = p % size, py = (p - px) / size;
        if(px === 0 || py === 0 || px === size - 1 || py === size - 1) touch = true;
        var nb = [p - 1, p + 1, p - size, p + size];
        for(var k = 0; k < 4; k++){
          var q = nb[k];
          if(q < 0 || q >= size * size) continue;
          if(k === 0 && px === 0) continue;
          if(k === 1 && px === size - 1) continue;
          if(seen[q] || d[q * 4 + 3] > 110) continue;
          seen[q] = 1; stack.push(q);
        }
      }
      if(!touch) n++;
    }
    return n;
  }

  /* the widest stroke that still keeps every hole the glyph started with */
  /* a hamza that touches the alef would merge into one blob: draw those letters without
     widening so the hamza stays its own part the child can trace */
  var HAMZA = "أإآؤئ";
  var maxW = (glyph === "ه") ? 0 : (HAMZA.indexOf(glyph) >= 0 ? size * 0.009 : size * 0.02);
  var widths = [maxW, size * 0.015, size * 0.01, size * 0.006, 0];
  var wantHoles = holes(drawRaw(0));
  var raw = drawRaw(widths[0]);
  if(wantHoles > 0 && holes(raw) < wantHoles){
    for(var wi = 1; wi < widths.length; wi++){
      raw = drawRaw(widths[wi]);
      if(holes(raw) >= wantHoles) break;
    }
  }

  var r = raw.getContext("2d");
  var rd = r.getImageData(0, 0, size, size).data;
  var minX = size, minY = size, maxX = -1, maxY = -1;
  for(var y = 0; y < size; y++) for(var x = 0; x < size; x++){
    if(rd[(y * size + x) * 4 + 3] > 120){
      if(x < minX) minX = x; if(x > maxX) maxX = x;
      if(y < minY) minY = y; if(y > maxY) maxY = y;
    }
  }
  var scaled = document.createElement("canvas");
  scaled.width = size; scaled.height = size;
  var sc = scaled.getContext("2d");
  if(maxX > minX && maxY > minY){
    var k = Math.min(size * 0.74 / (maxX - minX + 1), size * 0.74 / (maxY - minY + 1));
    /* never magnify a glyph past its drawn size: small letters (ه، ة) would turn into blobs */
    if(k > 1) k = 1;
    if(glyph === "ه" && k > 1.15) k = 1.15;
    if(k > 3) k = 3;
    var cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
    sc.save();
    sc.translate(size / 2, size / 2); sc.scale(k, k); sc.translate(-cx, -cy);
    sc.drawImage(raw, 0, 0);
    sc.restore();
  }

  /* split the glyph into its body and its dots */
  var sd = sc.getImageData(0, 0, size, size).data;
  var seen = new Uint8Array(size * size);
  var comps = [];
  var stack = [];
  for(var sy = 0; sy < size; sy++) for(var sx = 0; sx < size; sx++){
    var idx = sy * size + sx;
    if(seen[idx] || sd[idx * 4 + 3] < 120) continue;
    var pix = [];
    stack.length = 0; stack.push(idx); seen[idx] = 1;
    while(stack.length){
      var p = stack.pop(); pix.push(p);
      var px = p % size, py = (p - px) / size;
      var nb = [p - 1, p + 1, p - size, p + size];
      for(var n = 0; n < 4; n++){
        var q = nb[n];
        if(q < 0 || q >= size * size) continue;
        if(n === 0 && px === 0) continue;
        if(n === 1 && px === size - 1) continue;
        if(seen[q] || sd[q * 4 + 3] < 120) continue;
        seen[q] = 1; stack.push(q);
      }
    }
    comps.push(pix);
  }
  comps.sort(function(a, b){ return b.length - a.length; });
  var body = [], dots = [];
  var biggest = comps.length ? comps[0].length : 0;
  for(var c = 0; c < comps.length; c++){
    if(comps[c].length >= biggest * 0.18) body.push(comps[c]);
    else dots.push(comps[c]);
  }

  function blank(){
    var cv = document.createElement("canvas");
    cv.width = size; cv.height = size;
    return cv;
  }

  /* every component is its own part: the strokes of the body, each dot, and the hamza */
  function dilate(cv0, r){
    if(r <= 0.5) return cv0;
    var out = blank(), c2 = out.getContext("2d");
    for(var a = 0; a < 16; a++){
      var th = a / 16 * Math.PI * 2;
      c2.drawImage(cv0, Math.cos(th) * r, Math.sin(th) * r);
    }
    c2.drawImage(cv0, 0, 0);
    return out;
  }
  function partCanvas(group){
    var cv = blank(), cx2 = cv.getContext("2d");
    var im = cx2.createImageData(size, size);
    for(var i = 0; i < group.length; i++){
      var pi = group[i];
      im.data[pi * 4] = 0; im.data[pi * 4 + 1] = 0; im.data[pi * 4 + 2] = 0;
      im.data[pi * 4 + 3] = sd[pi * 4 + 3];
    }
    cx2.putImageData(im, 0, 0);
    return cv;
  }
  function tintOf(canvas, color){
    var cv = blank(), c2 = cv.getContext("2d");
    c2.drawImage(canvas, 0, 0);
    c2.globalCompositeOperation = "source-in";
    c2.fillStyle = color;
    c2.fillRect(0, 0, size, size);
    return cv;
  }
  function edgeOf(canvas, color, blur){
    var cv = blank(), c2 = cv.getContext("2d");
    c2.drawImage(canvas, 0, 0);
    c2.globalCompositeOperation = "destination-out";
    c2.filter = "blur(" + blur + "px)";
    c2.drawImage(canvas, 0, 0);
    c2.filter = "none";
    c2.globalCompositeOperation = "source-in";
    c2.fillStyle = color;
    c2.fillRect(0, 0, size, size);
    return cv;
  }
  var step0 = Math.max(5, Math.round(size / 44));
  function samplesOf(canvas){
    var out = [];
    var dd = canvas.getContext("2d").getImageData(0, 0, size, size).data;
    for(var yy = 0; yy < size; yy += step0) for(var xx = 0; xx < size; xx += step0){
      if(dd[(yy * size + xx) * 4 + 3] > 140) out.push({x: xx, y: yy, hit: false});
    }
    return out;
  }
  var allParts = [];
  var bigGroups = comps.filter(function(g2){ return g2.length >= biggest * 0.18; });
  var smallGroups = comps.filter(function(g2){ return g2.length < biggest * 0.18; });
  /* a dot or a hamza too small to touch comfortably is drawn a little larger, around its own centre */
  function enlarge(canvas, group){
    var x0 = size, y0 = size, x1 = -1, y1 = -1;
    for(var i = 0; i < group.length; i++){
      var pi = group[i], px = pi % size, py = (pi - px) / size;
      if(px < x0) x0 = px; if(px > x1) x1 = px;
      if(py < y0) y0 = py; if(py > y1) y1 = py;
    }
    var w = x1 - x0 + 1, h = y1 - y0 + 1, want = size * 0.08;
    var kk = Math.max(1, want / Math.max(1, Math.min(w, h)));
    if(kk <= 1.02) return canvas;
    var cv = blank(), c2 = cv.getContext("2d");
    c2.translate((x0 + x1) / 2, (y0 + y1) / 2);
    c2.scale(kk, kk);
    c2.translate(-(x0 + x1) / 2, -(y0 + y1) / 2);
    c2.drawImage(canvas, 0, 0);
    return cv;
  }
  var bodyWiden = (HAMZA.indexOf(glyph) >= 0) ? Math.max(2, size * 0.016) : 0;
  for(var bi2 = 0; bi2 < bigGroups.length; bi2++){
    var cvs = dilate(partCanvas(bigGroups[bi2]), bodyWiden);
    allParts.push({kind: "body", canvas: cvs, fill: tintOf(cvs, "#EAF1F8"),
                   done: tintOf(cvs, "#BFE3C6"),
                   edge: edgeOf(cvs, "#6F88A6", Math.max(2, size * 0.011)),
                   samples: samplesOf(cvs)});
  }
  for(var si2 = 0; si2 < smallGroups.length; si2++){
    var mcv = enlarge(partCanvas(smallGroups[si2]), smallGroups[si2]);
    allParts.push({kind: "mark", canvas: mcv, fill: tintOf(mcv, "#C3D8EC"),
                   done: tintOf(mcv, "#BFE3C6"),
                   edge: edgeOf(mcv, "#6F88A6", Math.max(2, size * 0.011)),
                   samples: samplesOf(mcv)});
  }
  var mask = blank(), mctx = mask.getContext("2d");
  var img = mctx.createImageData(size, size);
  for(var b = 0; b < body.length; b++){
    var group = body[b];
    for(var i = 0; i < group.length; i++){
      var pi = group[i];
      img.data[pi * 4] = 0; img.data[pi * 4 + 1] = 0; img.data[pi * 4 + 2] = 0;
      img.data[pi * 4 + 3] = sd[pi * 4 + 3];   /* keep the glyph's own antialiasing */
    }
  }
  mctx.putImageData(img, 0, 0);

  function tinted(color){
    var cv = blank(), ctx2 = cv.getContext("2d");
    ctx2.drawImage(mask, 0, 0);
    ctx2.globalCompositeOperation = "source-in";
    ctx2.fillStyle = color;
    ctx2.fillRect(0, 0, size, size);
    return cv;
  }
  var fillLayer = tinted("#EAF1F8");
  var outline = blank(), octx = outline.getContext("2d");
  octx.drawImage(mask, 0, 0);
  octx.globalCompositeOperation = "destination-out";
  octx.filter = "blur(" + Math.max(2, size * 0.011) + "px)";
  octx.drawImage(mask, 0, 0);
  octx.filter = "none";
  octx.globalCompositeOperation = "source-in";
  octx.fillStyle = "#6F88A6";
  octx.fillRect(0, 0, size, size);

  var dotShapes = dots.map(function(group){
    var x0 = size, y0 = size, x1 = -1, y1 = -1;
    for(var i = 0; i < group.length; i++){
      var p = group[i], px = p % size, py = (p - px) / size;
      if(px < x0) x0 = px; if(px > x1) x1 = px;
      if(py < y0) y0 = py; if(py > y1) y1 = py;
    }
    /* a dot is a small fixed mark, not a scaled copy of the font's dot */
    return {x: (x0 + x1) / 2, y: (y0 + y1) / 2, r: Math.max(10, Math.min(16, size * 0.038))};
  });

  var samples = [];
  for(var pi2 = 0; pi2 < allParts.length; pi2++){
    var pp = allParts[pi2];
    for(var qi = 0; qi < pp.samples.length; qi++) samples.push(pp.samples[qi]);
  }

  return {size: size, font: font, mask: mask, fillLayer: fillLayer, outline: outline,
          dots: dotShapes, samples: samples, parts: allParts};
};
