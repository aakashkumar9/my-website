(function(){
  var NS = 'http://www.w3.org/2000/svg';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ACCENT = (getComputedStyle(document.documentElement).getPropertyValue('--accent') || '#0F7A5F').trim();

  /* ---------- HERO SCATTER ---------- */
  var svg = document.getElementById('plot');
  var gGrid = svg && document.getElementById('grid');
  var gPts = svg && document.getElementById('points');
  if(svg && gGrid && gPts){
    for(var i=1;i<8;i++){
      var v = i*60;
      var l1 = document.createElementNS(NS,'line');
      l1.setAttribute('x1',v);l1.setAttribute('y1',0);l1.setAttribute('x2',v);l1.setAttribute('y2',480);
      gGrid.appendChild(l1);
      var l2 = document.createElementNS(NS,'line');
      l2.setAttribute('x1',0);l2.setAttribute('y1',v);l2.setAttribute('x2',480);l2.setAttribute('y2',v);
      gGrid.appendChild(l2);
    }

    var seed = 7;
    function rnd(){ seed = (seed*9301 + 49297) % 233280; return seed/233280; }

    var N = 78, pts = [];
    for(var k=0;k<N;k++){
      var cx = k % 2 === 0 ? 180 : 300;
      var cy = k % 2 === 0 ? 300 : 190;
      var x = cx + (rnd()-0.5)*230;
      var y = cy + (rnd()-0.5)*230;
      x = Math.max(24, Math.min(456, x));
      y = Math.max(24, Math.min(456, y));
      pts.push({x:x,y:y,r:2 + rnd()*2.4});
    }
    var anomaly = {x:372, y:96, r:8.5};
    var CX = 240, CY = 245;

    // points fade + scale in, staggered by distance from centre (grows outward)
    var maxDelay = 0;
    pts.forEach(function(p){
      var dist = Math.hypot(p.x - CX, p.y - CY);
      var delay = dist * 2.3;
      if(delay > maxDelay) maxDelay = delay;
      var c = document.createElementNS(NS,'circle');
      c.setAttribute('cx',p.x);c.setAttribute('cy',p.y);c.setAttribute('r',p.r);
      c.setAttribute('fill','rgba(24,26,25,0.34)');
      if(reduce){ c.style.opacity = 1; }
      else {
        c.style.opacity = 0;
        c.style.transformBox = 'fill-box';
        c.style.transformOrigin = 'center';
        c.style.transform = 'scale(0.4)';
        c.style.transition = 'opacity .5s ease, transform .5s ' + 'cubic-bezier(.2,.7,.2,1)';
        c.style.transitionDelay = delay + 'ms';
        requestAnimationFrame(function(){ requestAnimationFrame(function(){ c.style.opacity = 1; c.style.transform = 'scale(1)'; }); });
      }
      gPts.appendChild(c);
    });

    // connector from the near cluster to the anomaly (draws in)
    var line = document.createElementNS(NS,'line');
    line.setAttribute('x1',300);line.setAttribute('y1',190);
    line.setAttribute('x2',anomaly.x);line.setAttribute('y2',anomaly.y);
    line.setAttribute('stroke',ACCENT);line.setAttribute('stroke-width','1.4');
    line.setAttribute('stroke-dasharray','5 5');
    var len = Math.hypot(anomaly.x-300, anomaly.y-190);
    gPts.appendChild(line);

    // anomaly point + pulsing ring
    var ring = document.createElementNS(NS,'circle');
    ring.setAttribute('cx',anomaly.x);ring.setAttribute('cy',anomaly.y);ring.setAttribute('r',anomaly.r);
    ring.setAttribute('fill','none');ring.setAttribute('stroke',ACCENT);ring.setAttribute('stroke-width','1.5');
    ring.setAttribute('opacity','0');
    gPts.appendChild(ring);

    var a = document.createElementNS(NS,'circle');
    a.setAttribute('cx',anomaly.x);a.setAttribute('cy',anomaly.y);
    a.setAttribute('fill',ACCENT);a.setAttribute('stroke',ACCENT);
    gPts.appendChild(a);

    function backEase(t){ var s=1.70158; return 1 + (s+1)*Math.pow(t-1,3) + s*Math.pow(t-1,2); }

    if(reduce){
      a.setAttribute('r',anomaly.r);
      ring.setAttribute('r',anomaly.r+6);ring.setAttribute('opacity','0.4');
    } else {
      a.setAttribute('r',0);
      line.style.opacity='0';
      // draw the connector line
      var lineStart = maxDelay + 120;
      setTimeout(function(){
        line.style.transition = 'opacity .3s ease, stroke-dashoffset .6s cubic-bezier(.2,.7,.2,1)';
        line.style.strokeDashoffset = len;
        line.setAttribute('stroke-dashoffset', len);
        line.style.opacity = '0.55';
        requestAnimationFrame(function(){ line.style.strokeDashoffset = 0; });
      }, lineStart);
      // pop the anomaly with a slight overshoot
      var popStart = lineStart + 520, ps = null;
      function pop(ts){
        if(!ps) ps = ts;
        var t = Math.min((ts - ps)/520, 1);
        a.setAttribute('r', (anomaly.r * backEase(t)).toFixed(2));
        if(t < 1) requestAnimationFrame(pop);
        else { a.setAttribute('r', anomaly.r); startPulse(); }
      }
      setTimeout(function(){ requestAnimationFrame(pop); }, popStart);

      function startPulse(){
        var t0 = null;
        function pulse(ts){
          if(!t0) t0 = ts;
          var e = ((ts - t0)/2400) % 1;
          ring.setAttribute('r', anomaly.r + e*26);
          ring.setAttribute('opacity', (1 - e)*0.55);
          requestAnimationFrame(pulse);
        }
        requestAnimationFrame(pulse);
      }
    }
  }

  /* ---------- STAGGERED REVEAL ---------- */
  document.querySelectorAll('[data-stagger]').forEach(function(group){
    var kids = group.querySelectorAll('.reveal');
    kids.forEach(function(el, idx){ el.style.transitionDelay = (idx * 75) + 'ms'; });
  });
  var obs = new IntersectionObserver(function(entries){
    entries.forEach(function(en){ if(en.isIntersecting){ en.target.classList.add('in'); obs.unobserve(en.target); } });
  }, {threshold:0.12, rootMargin:'0px 0px -40px 0px'});
  document.querySelectorAll('.reveal').forEach(function(el){ obs.observe(el); });

  /* ---------- METRIC COUNT-UP ---------- */
  function fmt(v, dec){ return dec>0 ? v.toFixed(dec) : Math.round(v).toLocaleString('en-US'); }
  function countUp(el){
    var target = parseFloat(el.getAttribute('data-count'));
    var dec = parseInt(el.getAttribute('data-dec') || '0', 10);
    if(reduce){ el.textContent = fmt(target, dec); return; }
    var dur = 1150, start = null;
    function tick(ts){
      if(!start) start = ts;
      var p = Math.min((ts - start) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = fmt(target * eased, dec);
      if(p < 1) requestAnimationFrame(tick); else el.textContent = fmt(target, dec);
    }
    requestAnimationFrame(tick);
  }
  var metrics = document.querySelectorAll('.metric');
  if(metrics.length){
    var mObs = new IntersectionObserver(function(entries){
      entries.forEach(function(en){
        if(en.isIntersecting){
          en.target.classList.add('in');
          var val = en.target.querySelector('.val');
          if(val && !val.dataset.done){ val.dataset.done = '1'; countUp(val); }
          mObs.unobserve(en.target);
        }
      });
    }, {threshold:0.45});
    metrics.forEach(function(m){ mObs.observe(m); });
  }

  /* ---------- PROJECT RAIL ---------- */
  var rail = document.getElementById('workRail');
  if(rail){
    var wrap = rail.parentElement;
    var prev = document.querySelector('.rail-btn[data-dir="-1"]');
    var next = document.querySelector('.rail-btn[data-dir="1"]');
    function step(){ var c = rail.querySelector('.card'); return c ? c.getBoundingClientRect().width + 20 : 360; }
    function update(){
      var atStart = rail.scrollLeft <= 2;
      var atEnd = rail.scrollLeft + rail.clientWidth >= rail.scrollWidth - 2;
      wrap.classList.toggle('at-start', atStart);
      wrap.classList.toggle('at-end', atEnd);
      if(prev) prev.disabled = atStart;
      if(next) next.disabled = atEnd;
    }
    [prev, next].forEach(function(b){
      if(!b) return;
      b.addEventListener('click', function(){
        rail.scrollBy({ left: step() * parseInt(b.getAttribute('data-dir'), 10), behavior: reduce ? 'auto' : 'smooth' });
      });
    });
    rail.addEventListener('scroll', update, { passive:true });
    window.addEventListener('resize', update);
    update();
  }
})();
