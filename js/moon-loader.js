(() => {
      'use strict';
      const canvas = document.getElementById('moonCanvas');
      const gl = canvas.getContext('webgl', {
        alpha: true,
        antialias: true,
        premultipliedAlpha: false,
        preserveDrawingBuffer: true
      });
      // 八相名称（0朔 → 4望 → 7残），供加载页与右上角 HUD 共用同一套系统。
      const PHASE_NAMES = [
        '朔月', '蛾眉月', '上弦月', '盈凸月',
        '望月', '亏凸月', '下弦月', '残月'
      ];
      const phaseIndex = document.getElementById('phaseIndex');
      const phaseName = document.getElementById('phaseName');
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const TAU = Math.PI * 2;

      if (!gl) {
        canvas.setAttribute('aria-label', '当前浏览器不支持月面动画');
        return;
      }

      function buildSurface() {
        const width = 512;
        const height = 256;
        const surface = document.createElement('canvas');
        surface.width = width;
        surface.height = height;
        const paint = surface.getContext('2d');

        paint.fillStyle = '#f2e7ce';
        paint.fillRect(0, 0, width, height);

        let seed = 19480718;
        const random = () => {
          seed = (seed * 1664525 + 1013904223) >>> 0;
          return seed / 4294967296;
        };

        for (let i = 0; i < 1800; i++) {
          const shade = 35 + Math.floor(random() * 24);
          paint.fillStyle = `rgba(${shade},${shade - 5},${shade - 11},${0.018 + random() * 0.038})`;
          const pixelSize = random() > 0.86 ? 2 : 1;
          paint.fillRect(Math.floor(random() * width), Math.floor(random() * height), pixelSize, pixelSize);
        }

        const maria = [
          [0.14, 0.33, 0.15, 0.12, 0.22],
          [0.31, 0.69, 0.13, 0.09, 0.15],
          [0.52, 0.41, 0.18, 0.14, 0.18],
          [0.70, 0.24, 0.12, 0.09, 0.2],
          [0.85, 0.62, 0.15, 0.12, 0.17],
          [0.98, 0.34, 0.1, 0.08, 0.14]
        ];

        for (const [u, v, rx, ry, strength] of maria) {
          for (const offset of [-width, 0, width]) {
            paint.save();
            paint.translate(u * width + offset, v * height);
            paint.scale(rx * width, ry * height);
            const gradient = paint.createRadialGradient(0, 0, 0, 0, 0, 1);
            gradient.addColorStop(0, `rgba(55,48,36,${strength})`);
            gradient.addColorStop(0.68, `rgba(55,48,36,${strength * 0.7})`);
            gradient.addColorStop(1, 'rgba(55,48,36,0)');
            paint.fillStyle = gradient;
            paint.beginPath();
            paint.arc(0, 0, 1, 0, TAU);
            paint.fill();
            paint.restore();
          }
        }

        const craters = [
          [0.08, 0.27, 0.028, 0.055],
          [0.16, 0.56, 0.036, 0.07],
          [0.29, 0.41, 0.024, 0.05],
          [0.41, 0.67, 0.043, 0.08],
          [0.56, 0.24, 0.032, 0.062],
          [0.66, 0.51, 0.055, 0.1],
          [0.79, 0.72, 0.028, 0.052],
          [0.91, 0.38, 0.046, 0.085],
          [0.98, 0.62, 0.022, 0.043]
        ];

        paint.strokeStyle = 'rgba(25,23,19,.7)';
        paint.lineWidth = 1.45;
        paint.setLineDash([2, 6]);
        for (const [u, v, rx, ry] of craters) {
          for (const offset of [-width, 0, width]) {
            paint.beginPath();
            paint.ellipse(u * width + offset, v * height, rx * width, ry * height, 0, 0, TAU);
            paint.stroke();
          }
        }

        paint.setLineDash([]);
        paint.fillStyle = 'rgba(25,23,19,.76)';
        for (let i = 0; i < 64; i++) {
          const x = random() * width;
          const y = 18 + random() * (height - 36);
          const mark = random() > 0.72 ? 2 : 1;
          paint.fillRect(x, y, mark, mark);
        }

        return surface;
      }

      const vertexSource = `
        attribute vec2 aPosition;
        varying vec2 vUv;
        void main() {
          vUv = aPosition * 0.5 + 0.5;
          gl_Position = vec4(aPosition, 0.0, 1.0);
        }
      `;

      const fragmentSource = `
        precision highp float;
        uniform sampler2D uSurface;
        uniform float uPhase;
        uniform float uSpin;
        uniform float uEclipse;
        varying vec2 vUv;
        const float PI = 3.141592653589793;

        void main() {
          vec2 p = (vUv - 0.5) / 0.355;
          float r2 = dot(p, p);
          if (r2 > 1.0) {
            gl_FragColor = vec4(0.0);
            return;
          }

          float nz = sqrt(max(0.0, 1.0 - r2));
          vec3 normal = vec3(p.x, p.y, nz);
          float radius = sqrt(r2);
          float alpha = 1.0 - smoothstep(0.985, 1.0, radius);
          float sunAngle = uPhase * 2.0 * PI;
          vec3 sun = normalize(vec3(sin(sunAngle), 0.045, -cos(sunAngle)));
          float dotNL = dot(normal, sun);
          float face = smoothstep(-0.008, 0.14, dotNL);
          float limb = 0.76 + 0.24 * sqrt(nz);
          float ambient = 0.038 * (0.42 + 0.58 * nz);
          float light = ambient + face * limb * 0.96;

          float longitude = atan(p.x, nz);
          float latitude = asin(clamp(p.y, -1.0, 1.0));
          float u = fract(longitude / (2.0 * PI) + 0.5 + uSpin / (2.0 * PI));
          float v = 0.5 - latitude / PI;
          vec4 surface = texture2D(uSurface, vec2(u, v));
          vec3 color = surface.rgb * light;

          float rim = pow(1.0 - nz, 7.0) * 0.095;
          float specular = pow(max(dotNL, 0.0), 24.0) * nz * 0.05;
          color += vec3(0.968, 0.929, 0.824) * (rim + specular);

          // 月蚀收尾：一枚半径随 uEclipse 推进的遮罩从月面一侧"咬掉"本体，
          // 边缘叠加噪声、留 1~2px 暖米色高光，蚀口内透出叠加混合的暖光。
          // 蚀口方向取右上，与后续园林从中心浮现的推镜衔接。
          if (uEclipse > 0.001) {
            // 经典月蚀：一枚与月面等大的圆从右上平移扫入，覆盖到哪就咬掉哪，
            // 边界始终是一段圆弧（不是直线），边缘带很轻的噪声起伏。
            vec2 biteDir = normalize(vec2(0.66, 0.75));
            float sweep = mix(2.05, -0.05, uEclipse);       // 圆心沿该方向从月外扫到中心
            vec2 biteCenter = biteDir * sweep;
            float biteRadius = 1.02;                         // 与月面等大 → 交集边缘为圆弧
            float a = atan(p.y - biteCenter.y, p.x - biteCenter.x);
            float noise = sin(a * 13.0 + uSpin * 1.6) * 0.012
                        + sin(a * 29.0 - uSpin * 2.2) * 0.007;
            float dBite = length(p - biteCenter) - (biteRadius + noise);
            // dBite < 0 → 在蚀口内（被咬掉，alpha 归零）；> 0 保留月面
            float keep = smoothstep(-0.003, 0.003, dBite);
            alpha *= keep;

            // 蚀口边缘 1~2px 暖米色高光（沿圆弧一圈）
            float rim = exp(-pow(dBite / 0.009, 2.0));
            vec3 warmHi = vec3(0.941, 0.898, 0.792); // 0xf0e5ca
            color = color * keep + warmHi * rim * 1.0;
            alpha = max(alpha, rim * 0.95);

            // 蚀口内叠加混合暖光：opacity 由 0.5 衰减到 0
            float bite = 1.0 - keep;
            float warmGlow = bite * (1.0 - uEclipse) * 0.5;
            color += warmHi * warmGlow;
            alpha = max(alpha, warmGlow);
          }

          float dither = fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
          color += dither / 255.0;
          gl_FragColor = vec4(color, clamp(alpha, 0.0, 1.0));
        }
      `;

      function compileShader(type, source) {
        const shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
          throw new Error(gl.getShaderInfoLog(shader));
        }
        return shader;
      }

      const program = gl.createProgram();
      gl.attachShader(program, compileShader(gl.VERTEX_SHADER, vertexSource));
      gl.attachShader(program, compileShader(gl.FRAGMENT_SHADER, fragmentSource));
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        throw new Error(gl.getProgramInfoLog(program));
      }
      gl.useProgram(program);

      const buffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
        -1, -1,
         1, -1,
        -1,  1,
         1,  1
      ]), gl.STATIC_DRAW);
      const position = gl.getAttribLocation(program, 'aPosition');
      gl.enableVertexAttribArray(position);
      gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, buildSurface());
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.generateMipmap(gl.TEXTURE_2D);

      const phaseLocation = gl.getUniformLocation(program, 'uPhase');
      const spinLocation = gl.getUniformLocation(program, 'uSpin');
      const eclipseLocation = gl.getUniformLocation(program, 'uEclipse');
      const surfaceLocation = gl.getUniformLocation(program, 'uSurface');
      gl.uniform1i(surfaceLocation, 0);
      let eclipseAmount = 0;
      gl.uniform1f(eclipseLocation, eclipseAmount);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      const phaseCycle = 12000;
      const spinCycle = 14000;
      const nowAtStart = performance.now();
      const phaseStart = nowAtStart - phaseCycle * 0.25;
      const spinStart = nowAtStart - spinCycle * 0.18;
      let currentPhase = -1;

      const setPhase = (q, waxing) => {
        let index;
        if (q < 0.125) index = 0;
        else if (q < 0.375) index = waxing ? 1 : 7;
        else if (q < 0.625) index = waxing ? 2 : 6;
        else if (q < 0.875) index = waxing ? 3 : 5;
        else index = 4;
        if (index === currentPhase) return;
        currentPhase = index;
        phaseIndex.textContent = String(index + 1).padStart(2, '0');
        phaseName.textContent = PHASE_NAMES[index];
      };

      // 收尾期间不再走八相循环：相位从咬合开始时的当前相位平滑推进到满月，
      // 避免出现"蛾眉月瞬间跳满月"的硬切，再叠加月蚀咬合。
      const FULL_MOON_PHASE = 0.5;
      function renderAt(phase, spin) {
        gl.uniform1f(phaseLocation, phase);
        gl.uniform1f(spinLocation, spin);
        gl.uniform1f(eclipseLocation, eclipseAmount);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }

      function phaseOf(now) {
        return ((((now - phaseStart) % phaseCycle) + phaseCycle) % phaseCycle) / phaseCycle;
      }
      function spinOf(now) {
        return (((((now - spinStart) / spinCycle) % 1) + 1) % 1) * TAU;
      }
      function updatePhaseLabel(phase) {
        const waxing = phase < 0.5;
        const q = phase <= 0.5 ? phase * 2 : (1 - phase) * 2;
        setPhase(q, waxing);
      }

      function render(now) {
        const phase = phaseOf(now);
        renderAt(phase, spinOf(now));
        updatePhaseLabel(phase);
      }

      // 收尾由 main.js 的转场时间线统一驱动：begin() 冻结当前相位，
      // 每帧 setEclipse(0..1) 推进：前 30% 相位涨到满月，全程叠加咬合。
      let revealing = false;
      let frozenPhase = 0;
      let frozenSpin = 0;
      function ease(a) { return a * a * (3 - 2 * a); }
      function eclipseFrame(amount) {
        if (!revealing) return;
        const a = Math.max(0, Math.min(1, amount));
        eclipseAmount = a;
        const toFull = ease(Math.min(1, a / 0.75));
        // 沿最短方向把冻结相位推到满月，避免绕远造成逆相跳变。
        let phase = frozenPhase;
        let delta = FULL_MOON_PHASE - phase;
        if (delta > 0.5) delta -= 1;
        if (delta < -0.5) delta += 1;
        phase = ((phase + delta * toFull) % 1 + 1) % 1;
        renderAt(phase, frozenSpin + toFull * 0.6);
        updatePhaseLabel(phase);
      }

      window.MoonReveal = {
        // 进入月蚀：冻结八相于当前相位，返回给 main.js 统一驱动。
        begin() {
          revealing = true;
          frozenPhase = phaseOf(performance.now());
          frozenSpin = spinOf(performance.now());
        },
        setEclipse: eclipseFrame,
        isRevealing: () => revealing
      };

      // ===== 共用八相系统：HUD 照明度驱动 =====
      // ratio: 0 = 新月（月面全暗，朔 01/08）→ 1 = 望月（月面全亮，望 05/08）。
      // 中间按八相前五相顺序插值；复用同一套月面 shader 渲染，再抓帧到右上角缩略 canvas。
      window.MoonPhase = {
        setIllumination(ratio, thumb) {
          const r = Math.max(0, Math.min(1, Number(ratio) || 0));
          const phase = r * 0.5;      // shader uPhase：0 朔(全暗) → 0.5 望(全亮)
          eclipseAmount = 0;          // HUD 不走月蚀咬合
          renderAt(phase, 0.6);       // 固定自转，让月面纹理稳定不闪
          let index;
          if (r < 0.125) index = 0;
          else if (r < 0.375) index = 1;
          else if (r < 0.625) index = 2;
          else if (r < 0.875) index = 3;
          else index = 4;
          if (thumb) {
            const ctx = thumb.getContext('2d');
            if (ctx) {
              ctx.clearRect(0, 0, thumb.width, thumb.height);
              const span = 372;
              const off = (canvas.width - span) / 2;
              ctx.drawImage(canvas, off, off, span, span, 0, 0, thumb.width, thumb.height);
            }
          }
          return { index: index + 1, name: PHASE_NAMES[index], ratio: r };
        }
      };

      if (reduced) {
        render(phaseStart);
      } else {
        const frame = (now) => {
          if (!revealing) render(now);
          window.requestAnimationFrame(frame);
        };
        window.requestAnimationFrame(frame);
      }
    })();
