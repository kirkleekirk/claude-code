// Post-processing: HDR scene -> bloom -> one grading pass (ACES, cold shadows, vignette,
// chromatic aberration, film grain, damage and flash). Low quality renders straight to
// the screen and fakes the damage / flash feedback with two CSS layers.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { G } from './state.js';

function makeFinalMaterial() {
  return new THREE.RawShaderMaterial({
    uniforms: {
      tDiffuse: { value: null }, toneMappingExposure: { value: 1.2 }, uTime: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) },
      uHurt: { value: 0 }, uFlash: { value: 0 }, uLight: { value: 0 }, uDesat: { value: 0 }, uGrain: { value: 1 },
    },
    vertexShader: /* glsl */`
      precision highp float;
      uniform mat4 modelViewMatrix; uniform mat4 projectionMatrix;
      attribute vec3 position; attribute vec2 uv; varying vec2 vUv;
      void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */`
      precision highp float;
      uniform sampler2D tDiffuse;
      uniform float uTime, uHurt, uFlash, uLight, uDesat, uGrain; uniform vec2 uRes;
      #include <tonemapping_pars_fragment>
      #include <colorspace_pars_fragment>
      varying vec2 vUv;
      float hash(vec2 p){ vec3 p3 = fract(vec3(p.xyx) * 0.1031); p3 += dot(p3, p3.yzx + 33.33); return fract((p3.x + p3.y) * p3.z); }
      void main(){
        vec2 c = vUv - 0.5;
        float d = length(c) * 1.4142;
        // chromatic aberration, stronger at the edges and when hurt
        vec2 off = c * d * d * (0.006 + uHurt * 0.016);
        vec3 col = vec3(texture2D(tDiffuse, vUv + off).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - off).b);
        col += vec3(0.5, 0.62, 0.95) * uLight * 0.1;
        col = ACESFilmicToneMapping(col);
        float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
        // cold, teal shadows and warm highlights
        col = mix(col, col * vec3(0.82, 0.97, 1.1), (1.0 - smoothstep(0.0, 0.4, l)) * 0.6);
        col = mix(col, col * vec3(1.07, 1.0, 0.9), smoothstep(0.35, 1.0, l) * 0.45);
        col = mix(col, vec3(l), uDesat * 0.8);
        // vignette + blood-red damage edges
        col *= mix(1.0, smoothstep(1.12, 0.3, d), 0.72);
        col = mix(col, vec3(0.42, 0.0, 0.015), clamp(uHurt, 0.0, 1.0) * smoothstep(0.3, 1.05, d) * 0.9);
        col = mix(col, vec3(1.0, 0.97, 0.92), uFlash);
        vec4 o = sRGBTransferOETF(vec4(clamp(col, 0.0, 1.0), 1.0));
        o.rgb += (hash(vUv * uRes + fract(uTime * 7.31) * 517.0) - 0.5) * 0.045 * uGrain;
        gl_FragColor = o;
      }`,
    depthTest: false, depthWrite: false,
  });
}

export function createPost(renderer, scene, camera) {
  const flashEl = document.getElementById('flash');
  const hurtEl = document.createElement('div');
  hurtEl.style.cssText = 'position:absolute;inset:0;pointer-events:none;opacity:0;background:radial-gradient(ellipse at center,transparent 45%,rgba(120,0,6,.85) 100%)';
  flashEl.parentNode.insertBefore(hurtEl, flashEl);
  const vigEl = document.createElement('div');
  vigEl.style.cssText = 'position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at center,transparent 50%,rgba(0,0,0,.6) 100%);display:none';
  flashEl.parentNode.insertBefore(vigEl, hurtEl);

  const finalMat = makeFinalMaterial();
  let composer = null, bloom = null, final = null, w = 1, h = 1;
  let lastFlashCss = -1, lastHurtCss = -1;

  const canFloat = () => {
    const ext = renderer.extensions;
    return renderer.capabilities.isWebGL2 && (ext.has('EXT_color_buffer_float') || ext.has('EXT_color_buffer_half_float'));
  };

  const P = {
    enabled: false, hurtK: 0, flashK: 0, low: 0, desat: 0, light: 0,
    hurt(k) { P.hurtK = Math.min(1, P.hurtK + 0.3 + k * 0.7); },
    flash(k) { P.flashK = Math.max(P.flashK, k); },
    build() {
      P.dispose();
      const q = G.q;
      P.enabled = !!q.post && canFloat();
      renderer.toneMapping = P.enabled ? THREE.NoToneMapping : THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.2;
      vigEl.style.display = P.enabled ? 'none' : 'block';
      if (!P.enabled) return;
      const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: q.msaa || 0 });
      composer = new EffectComposer(renderer, rt);
      composer.setPixelRatio(renderer.getPixelRatio());
      composer.addPass(new RenderPass(scene, camera));
      if (q.bloom) {
        bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.75, 0.42, 0.95);
        // run the bloom chain at reduced resolution: it is blurry anyway and this is the costly part
        const k = q.msaa ? 0.75 : 0.5;
        const base = bloom.setSize.bind(bloom);
        bloom.setSize = (bw, bh) => base(Math.max(64, Math.round(bw * k)), Math.max(64, Math.round(bh * k)));
        composer.addPass(bloom);
      }
      final = new ShaderPass(finalMat, 'tDiffuse');
      composer.addPass(final);
      composer.setSize(w, h);
    },
    setSize(cw, ch) {
      w = cw; h = ch;
      if (composer) { composer.setPixelRatio(renderer.getPixelRatio()); composer.setSize(w, h); }
      const pr = renderer.getPixelRatio();
      finalMat.uniforms.uRes.value.set(w * pr, h * pr);
    },
    render(dt) {
      P.hurtK = Math.max(0, P.hurtK - dt * 2.0);
      P.flashK = Math.max(0, P.flashK - dt * 2.6);
      const hurt = Math.min(1, P.hurtK + P.low);
      if (P.enabled && composer) {
        const u = finalMat.uniforms;
        u.uTime.value = G.time + performance.now() * 0.0001;
        u.uHurt.value = hurt; u.uFlash.value = P.flashK; u.uLight.value = P.light; u.uDesat.value = P.desat;
        composer.render(dt);
      } else {
        renderer.render(scene, camera);
        const f = Math.round(Math.min(1, P.flashK + P.light * 0.12) * 50) / 50;
        if (f !== lastFlashCss) { flashEl.style.opacity = f; lastFlashCss = f; }
        const hh = Math.round(hurt * 50) / 50;
        if (hh !== lastHurtCss) { hurtEl.style.opacity = hh; lastHurtCss = hh; }
      }
    },
    dispose() {
      if (composer) {
        for (const p of composer.passes) if (p !== final && p.dispose) p.dispose();
        composer.renderTarget1.dispose(); composer.renderTarget2.dispose();
      }
      composer = null; bloom = null; final = null;
      flashEl.style.opacity = 0; hurtEl.style.opacity = 0; lastFlashCss = lastHurtCss = 0;
    },
  };
  return P;
}
