// LocalAI Compass landing page — zero dependencies.
// 1. Raw WebGL raymarched orb in the hero (with graceful fallback).
// 2. Pointer parallax for floating UI chips.
// 3. Pointer tilt for feature cards.
// 4. Scroll reveal + nav state.

(function () {
  "use strict";

  var reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- WebGL orb ---------- */
  function initOrb() {
    var canvas = document.getElementById("orb-canvas");
    if (!canvas) return;
    var gl = canvas.getContext("webgl", {
      alpha: true,
      antialias: true,
      premultipliedAlpha: true,
      powerPreference: "high-performance",
    });
    if (!gl) {
      canvas.style.display = "none";
      return;
    }

    var vertexSrc = [
      "attribute vec2 a_pos;",
      "void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }",
    ].join("\n");

    var fragmentSrc = [
      "precision highp float;",
      "uniform vec2 u_res;",
      "uniform float u_time;",
      "uniform vec2 u_mouse;",
      "mat3 rotY(float a){ float c=cos(a), s=sin(a); return mat3(c,0.,-s, 0.,1.,0., s,0.,c); }",
      "mat3 rotX(float a){ float c=cos(a), s=sin(a); return mat3(1.,0.,0., 0.,c,s, 0.,-s,c); }",
      "float hash(vec3 p){ p=fract(p*0.3183099+0.1); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }",
      "float noise(vec3 x){",
      "  vec3 i=floor(x); vec3 f=fract(x); f=f*f*(3.0-2.0*f);",
      "  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x), mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x), f.y),",
      "             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x), mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x), f.y), f.z);",
      "}",
      "float fbm(vec3 p){ float v=0.0, a=0.5; for(int i=0;i<4;i++){ v+=a*noise(p); p=p*2.03+vec3(1.7,9.2,3.1); a*=0.5; } return v; }",
      "float map(vec3 p){",
      "  vec3 q = rotY(u_time*0.18) * rotX(0.22*sin(u_time*0.11)) * p;",
      "  float n = fbm(q*1.55 + vec3(0.0, u_time*0.22, 0.0));",
      "  float r = 0.84 + 0.20*(n-0.5);",
      "  return length(p)-r;",
      "}",
      "vec3 calcNormal(vec3 p){",
      "  vec2 e=vec2(0.0015,0.0);",
      "  return normalize(vec3(map(p+e.xyy)-map(p-e.xyy), map(p+e.yxy)-map(p-e.yxy), map(p+e.yyx)-map(p-e.yyx)));",
      "}",
      "void main(){",
      "  vec2 uv=(gl_FragCoord.xy-0.5*u_res)/min(u_res.x,u_res.y);",
      "  vec2 m=u_mouse;",
      "  vec2 hc=uv-vec2(m.x*0.06, -m.y*0.05);",
      "  float glow=exp(-dot(hc,hc)*3.4);",
      "  vec3 halo=mix(vec3(0.16,0.34,1.0), vec3(0.55,0.25,0.95), smoothstep(-0.5,0.5,hc.x)) * glow * 0.34;",
      "  vec3 ro=vec3(0.0,0.0,3.75);",
      "  vec3 rd=normalize(vec3(uv.x + m.x*0.045, uv.y - m.y*0.04, -1.65));",
      "  float b=dot(ro,rd); float c=dot(ro,ro)-1.34*1.34; float disc=b*b-c;",
      "  vec3 col=vec3(0.0); float alpha=0.0;",
      "  if(disc>0.0){",
      "    float t=max(0.0,-b-sqrt(disc)); float tmax=-b+sqrt(disc);",
      "    bool hit=false;",
      "    for(int i=0;i<72;i++){",
      "      vec3 p=ro+rd*t; float d=map(p);",
      "      if(d<0.0018){ hit=true; break; }",
      "      t+=d*0.9; if(t>tmax) break;",
      "    }",
      "    if(hit){",
      "      vec3 p=ro+rd*t; vec3 n=calcNormal(p); vec3 v=-rd;",
      "      float fres=pow(1.0-clamp(dot(n,v),0.0,1.0),2.2);",
      "      vec3 l=normalize(vec3(0.55,0.75,0.65));",
      "      float diff=clamp(dot(n,l),0.0,1.0);",
      "      float spec=pow(clamp(dot(reflect(-l,n),v),0.0,1.0),28.0);",
      "      vec3 q=rotY(u_time*0.18)*p;",
      "      float sw=fbm(q*2.2+vec3(0.0,u_time*0.35,2.0));",
      "      vec3 deep=vec3(0.03,0.05,0.18);",
      "      vec3 blue=vec3(0.20,0.45,1.0);",
      "      vec3 cyan=vec3(0.18,0.92,0.82);",
      "      vec3 violet=vec3(0.58,0.32,1.0);",
      "      vec3 base=mix(deep,blue,smoothstep(0.18,0.85,sw));",
      "      base=mix(base,violet,smoothstep(0.52,0.95,fbm(q*1.6+vec3(3.0,u_time*0.18,0.0)))*0.55);",
      "      base=mix(base,cyan,smoothstep(0.62,1.0,sw)*0.35);",
      "      col=base*(0.30+diff*1.0);",
      "      col+=cyan*fres*0.85 + violet*fres*0.28;",
      "      col+=vec3(0.95,0.98,1.0)*spec*0.75;",
      "      alpha=1.0;",
      "    }",
      "  }",
      "  gl_FragColor=vec4(col+halo, max(alpha, clamp(glow*0.78,0.0,1.0)));",
      "}",
    ].join("\n");

    function compile(type, source) {
      var sh = gl.createShader(type);
      gl.shaderSource(sh, source);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        console.warn("[LocalAI Compass] shader compile failed:", gl.getShaderInfoLog(sh));
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    }

    var vs = compile(gl.VERTEX_SHADER, vertexSrc);
    var fs = compile(gl.FRAGMENT_SHADER, fragmentSrc);
    if (!vs || !fs) return;
    var program = gl.createProgram();
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.warn("[LocalAI Compass] program link failed:", gl.getProgramInfoLog(program));
      return;
    }
    gl.useProgram(program);

    var buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    var posLoc = gl.getAttribLocation(program, "a_pos");
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    var uRes = gl.getUniformLocation(program, "u_res");
    var uTime = gl.getUniformLocation(program, "u_time");
    var uMouse = gl.getUniformLocation(program, "u_mouse");

    var mouse = { x: 0, y: 0, tx: 0, ty: 0 };
    var start = performance.now();
    var visible = true;
    var paused = false;
    var rafId = 0;

    function resize() {
      var rect = canvas.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      var scale = rect.width < 560 ? 0.62 : 0.8;
      var w = Math.max(2, Math.round(rect.width * dpr * scale));
      var h = Math.max(2, Math.round(rect.height * dpr * scale));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
    }

    function render(now) {
      rafId = 0;
      if (!visible || paused) return;
      resize();
      var t = reduceMotion ? 2.4 : (now - start) / 1000;
      mouse.x += (mouse.tx - mouse.x) * 0.06;
      mouse.y += (mouse.ty - mouse.y) * 0.06;
      gl.uniform2f(uRes, canvas.width, canvas.height);
      gl.uniform1f(uTime, t);
      gl.uniform2f(uMouse, mouse.x, mouse.y);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      if (!reduceMotion) rafId = window.requestAnimationFrame(render);
    }

    function requestFrame() {
      if (!rafId && visible && !paused) rafId = window.requestAnimationFrame(render);
    }

    window.addEventListener("resize", function () { resize(); requestFrame(); }, { passive: true });
    document.addEventListener("visibilitychange", function () {
      paused = document.hidden;
      if (!paused) requestFrame();
    });

    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (entries) {
        visible = entries[0].isIntersecting;
        if (visible) requestFrame();
      }, { threshold: 0.01 }).observe(canvas);
    }

    var stage = document.getElementById("stage");
    if (stage) {
      stage.addEventListener("pointermove", function (event) {
        var rect = stage.getBoundingClientRect();
        var nx = (event.clientX - rect.left) / rect.width - 0.5;
        var ny = (event.clientY - rect.top) / rect.height - 0.5;
        mouse.tx = Math.max(-1, Math.min(1, nx * 2));
        mouse.ty = Math.max(-1, Math.min(1, ny * 2));
        stage.style.setProperty("--mx", (-mouse.tx).toFixed(2));
        stage.style.setProperty("--my", (-mouse.ty).toFixed(2));
      }, { passive: true });
      stage.addEventListener("pointerleave", function () {
        mouse.tx = 0;
        mouse.ty = 0;
        stage.style.setProperty("--mx", "0");
        stage.style.setProperty("--my", "0");
      });
    }

    resize();
    requestFrame();
  }

  /* ---------- Feature card tilt ---------- */
  function initTilt() {
    if (reduceMotion || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    var cards = document.querySelectorAll(".card");
    cards.forEach(function (card) {
      card.addEventListener("pointermove", function (event) {
        var rect = card.getBoundingClientRect();
        var px = (event.clientX - rect.left) / rect.width;
        var py = (event.clientY - rect.top) / rect.height;
        card.style.setProperty("--px", (px * 100).toFixed(1) + "%");
        card.style.setProperty("--py", (py * 100).toFixed(1) + "%");
        card.style.transform = "perspective(900px) rotateX(" + ((0.5 - py) * 5).toFixed(2) + "deg) rotateY(" + ((px - 0.5) * 6).toFixed(2) + "deg) translateY(-3px)";
        card.style.transition = "transform 0.08s linear, border-color 0.3s ease, box-shadow 0.3s ease";
      });
      card.addEventListener("pointerleave", function () {
        card.style.transform = "";
        card.style.transition = "";
      });
    });
  }

  /* ---------- Reveal on scroll ---------- */
  function initReveal() {
    var items = document.querySelectorAll(".reveal");
    if (reduceMotion || !("IntersectionObserver" in window)) {
      items.forEach(function (el) { el.classList.add("in"); });
      return;
    }
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    items.forEach(function (el, index) {
      el.style.transitionDelay = Math.min(index * 40, 180) + "ms";
      observer.observe(el);
    });
  }

  /* ---------- Nav state ---------- */
  function initNav() {
    var nav = document.querySelector(".nav");
    if (!nav) return;
    var onScroll = function () {
      nav.classList.toggle("scrolled", window.scrollY > 24);
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  function boot() {
    initOrb();
    initTilt();
    initReveal();
    initNav();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
