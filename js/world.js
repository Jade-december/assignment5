(function () {
  'use strict';

  const G = window.Garden = window.Garden || {};
  const C = {
    void: 0x030303,
    ground: 0x070706,
    stone: 0x6e6657,
    stoneDark: 0x24221d,
    plaster: 0xb6a888,
    cream: 0xf0e5ca,
    cream2: 0xcbbd9f,
    wood: 0x211d18,
    woodLight: 0x4a4033,
    lacquer: 0x652a23,
    roof: 0x121210,
    moss: 0x29302a,
    water: 0x0a1717,
    line: 0x8c8069
  };
  G.COLORS = C;

  const materialCache = new Map();
  function standard(color, options) {
    const opts = options || {};
    const key = [color, opts.opacity, opts.transparent, opts.side, opts.emissive, opts.emissiveIntensity, opts.roughness, opts.metalness].join('|');
    if (materialCache.has(key)) return materialCache.get(key);
    const material = new THREE.MeshStandardMaterial({
      color,
      roughness: opts.roughness === undefined ? 0.82 : opts.roughness,
      metalness: opts.metalness === undefined ? 0.04 : opts.metalness,
      transparent: !!opts.transparent,
      opacity: opts.opacity === undefined ? 1 : opts.opacity,
      side: opts.side || THREE.FrontSide,
      emissive: opts.emissive || 0x000000,
      emissiveIntensity: opts.emissiveIntensity || 0
    });
    materialCache.set(key, material);
    return material;
  }

  function basic(color, options) {
    const opts = options || {};
    return new THREE.MeshBasicMaterial({
      color,
      transparent: opts.transparent !== false,
      opacity: opts.opacity === undefined ? 1 : opts.opacity,
      side: opts.side || THREE.FrontSide,
      depthWrite: opts.depthWrite === undefined ? true : opts.depthWrite,
      fog: opts.fog === undefined ? true : opts.fog,
      blending: opts.blending || THREE.NormalBlending
    });
  }

  function addBox(parent, width, height, depth, color, x, y, z, options) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), standard(color, options));
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }

  function addCylinder(parent, radiusTop, radiusBottom, height, color, x, y, z, segments) {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments || 10), standard(color));
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }

  const solidLineMaterials = new Map();
  const dashedLineMaterials = new Map();
  function lineMaterial(opacity, color) {
    const value = opacity === undefined ? 0.5 : opacity;
    const tone = color === undefined ? C.cream : color;
    const key = `${value.toFixed(3)}|${tone}`;
    if (solidLineMaterials.has(key)) return solidLineMaterials.get(key);
    const material = new THREE.LineBasicMaterial({
      color: tone,
      transparent: true,
      opacity: value,
      depthWrite: false,
      fog: true
    });
    solidLineMaterials.set(key, material);
    return material;
  }

  // ===== 三级明暗 / 线密度分级 =====
  // 线材质是共享缓存的，直接改 opacity 会牵连所有线。登记时给每条线克隆独立材质，
  // 记下 baseOpacity，之后只遍历 lineRegistry 按到相机的距离分档改 opacity（100ms 节流）。
  function createDepthSystem() {
    const lineRegistry = [];
    const focalRegistry = [];   // 每个场景的唯一"最亮物"
    const tmp = new THREE.Vector3();
    let accumulator = 0;

    function registerLines(root) {
      root.traverse((obj) => {
        if (!obj.isLine || !obj.material) return;
        if (Array.isArray(obj.material) || !Number.isFinite(obj.material.opacity)) return;
        if (obj.userData.noDepthFade) return;   // 剪影/特殊物不参与分级
        // 克隆材质，避免共享缓存导致一条线变亮牵连全场
        obj.material = obj.material.clone();
        obj.userData.baseOpacity = obj.material.opacity;
        // 细纹判据：低亮度线（斗拱/花窗/挂轴细纹多为 0.2 一档）视为细节线
        obj.userData.fineDetail = obj.userData.baseOpacity <= 0.21;
        // 代表点：几何体包围球心（世界坐标），缓存在局部坐标里
        if (obj.geometry) {
          if (!obj.geometry.boundingSphere) obj.geometry.computeBoundingSphere();
          const c = obj.geometry.boundingSphere ? obj.geometry.boundingSphere.center : null;
          obj.userData.depthCenter = c ? c.clone() : new THREE.Vector3();
        } else {
          obj.userData.depthCenter = new THREE.Vector3();
        }
        lineRegistry.push(obj);
      });
    }

    // 注册焦点物：objective 是材质持有者（line/sprite/mesh），sceneKey 指明在哪个场景最亮
    function registerFocal(object, sceneKey, peak) {
      if (!object || !object.material) return;
      object.material = object.material.clone();
      focalRegistry.push({
        object,
        sceneKey,
        base: object.material.opacity,
        peak: peak === undefined ? 1.05 : peak
      });
      object.userData.noDepthFade = true;
    }

    function gradedOpacity(base, dist, fine) {
      // 距离三档 → 亮度倍率：近(0-8) 0.95~1.0，中(8-32) 0.5~0.58，远(32+) 0.18~0.26
      let mul;
      if (dist <= 8) mul = 1.0 - (dist / 8) * 0.05;
      else if (dist <= 32) mul = 0.58 - ((dist - 8) / 24) * 0.16;
      else mul = 0.26 - Math.min(1, (dist - 32) / 90) * 0.1;
      // 线密度分级：细纹（斗拱/花窗/挂轴上的低亮度线）只在 12m 内保留，
      // 更远处淡到近乎不可见，让轮廓主线独自承担形体——等效"用较少节点重建轮廓"。
      if (fine && dist > 12) {
        const k = Math.min(1, (dist - 12) / 8);
        mul *= 1 - 0.92 * k;
      }
      return Math.max(0.02, base * mul);
    }

    function update(dt, camera, sceneKey) {
      accumulator += dt;
      if (accumulator < 0.1) return;   // 100ms 节流
      accumulator = 0;
      if (!camera) return;
      for (let i = 0; i < lineRegistry.length; i += 1) {
        const obj = lineRegistry[i];
        tmp.copy(obj.userData.depthCenter).applyMatrix4(obj.matrixWorld);
        const dist = tmp.distanceTo(camera.position);
        const target = gradedOpacity(obj.userData.baseOpacity, dist, obj.userData.fineDetail);
        obj.material.opacity += (target - obj.material.opacity) * 0.55;
      }
      // 焦点物：本场景拉到 peak，其余场景压到 base 的一半（一档）
      for (let i = 0; i < focalRegistry.length; i += 1) {
        const f = focalRegistry[i];
        const isPeak = f.sceneKey === sceneKey;
        const target = isPeak ? f.peak : f.base * 0.48;
        f.object.material.opacity += (target - f.object.material.opacity) * 0.5;
      }
    }

    return { registerLines, registerFocal, update, lineRegistry, focalRegistry };
  }

  function dashedLineMaterial(opacity, dashSize, gapSize) {
    const value = opacity === undefined ? 0.5 : opacity;
    const dash = dashSize === undefined ? 0.36 : dashSize;
    const gap = gapSize === undefined ? dash * 0.68 : gapSize;
    const key = [value.toFixed(3), dash.toFixed(3), gap.toFixed(3)].join('|');
    if (dashedLineMaterials.has(key)) return dashedLineMaterials.get(key);
    const material = new THREE.LineDashedMaterial({
      color: C.cream,
      transparent: true,
      opacity: value,
      dashSize: dash,
      gapSize: gap,
      depthWrite: false,
      fog: true
    });
    dashedLineMaterials.set(key, material);
    return material;
  }

  function markLine(line, dashed) {
    if (dashed && line.computeLineDistances) line.computeLineDistances();
    line.userData.lineArt = true;
    line.renderOrder = 4;
    return line;
  }

  function addDashedLine(parent, points, opacity, dashSize, gapSize, solid) {
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(points),
      solid ? lineMaterial(opacity) : dashedLineMaterial(opacity, dashSize, gapSize)
    );
    parent.add(markLine(line, !solid));
    return line;
  }

  function addDashedLoop(parent, points, opacity, dashSize, gapSize, solid) {
    const line = new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints(points),
      solid ? lineMaterial(opacity) : dashedLineMaterial(opacity, dashSize, gapSize)
    );
    parent.add(markLine(line, !solid));
    return line;
  }

  function addDashedCircle(parent, radius, options) {
    const opts = options || {};
    const segments = opts.segments || 96;
    const axis = opts.axis || 'y';
    const points = [];
    for (let index = 0; index < segments; index += 1) {
      const angle = (index / segments) * Math.PI * 2;
      if (axis === 'z') points.push(new THREE.Vector3(Math.cos(angle) * radius, Math.sin(angle) * radius, 0));
      else points.push(new THREE.Vector3(Math.cos(angle) * radius, 0, Math.sin(angle) * radius));
    }
    const line = addDashedLoop(parent, points, opts.opacity, opts.dashSize, opts.gapSize, opts.solid);
    if (opts.y !== undefined) line.position.y = opts.y;
    return line;
  }

  function addEdges(mesh, opacity, color) {
    const lineOpacity = THREE.MathUtils.clamp(0.2 + (opacity === undefined ? 0.12 : opacity) * 2.1, 0.24, 0.76);
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(mesh.geometry, 30),
      lineMaterial(lineOpacity, color)
    );
    mesh.add(markLine(edges, false));
    mesh.userData.lineArt = edges;
    return edges;
  }

  function addPolyline(parent, points, opacity, color) {
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(points),
      lineMaterial(opacity, color)
    );
    parent.add(markLine(line, false));
    return line;
  }

  function addLineLoop(parent, points, opacity, color) {
    const line = new THREE.LineLoop(
      new THREE.BufferGeometry().setFromPoints(points),
      lineMaterial(opacity, color)
    );
    parent.add(markLine(line, false));
    return line;
  }

  function addCircleXY(parent, radius, x, y, z, opacity, color, segments) {
    const count = segments || 20;
    const points = [];
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2;
      points.push(new THREE.Vector3(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius, z));
    }
    return addLineLoop(parent, points, opacity, color);
  }

  function addCircleXZ(parent, radius, x, y, z, opacity, color, segments) {
    const count = segments || 20;
    const points = [];
    for (let i = 0; i < count; i += 1) {
      const angle = (i / count) * Math.PI * 2;
      points.push(new THREE.Vector3(x + Math.cos(angle) * radius, y, z + Math.sin(angle) * radius));
    }
    return addLineLoop(parent, points, opacity, color);
  }

  function addLineBox(parent, width, height, depth, x, y, z, opacity, color) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(width, height, depth),
      basic(0x020202, { transparent: false, side: THREE.DoubleSide, depthWrite: true })
    );
    mesh.position.set(x, y, z);
    parent.add(mesh);
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(mesh.geometry),
      lineMaterial(opacity, color)
    );
    mesh.add(markLine(edges, false));
    mesh.userData.lineArt = edges;
    return mesh;
  }

  // 单面遮挡板：法线朝 +Z（门外）。从门外可见、挡住内部；从门内因背面剔除而消失。
  function addOneSidedOccluder(parent, width, height, x, y, z) {
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(width, height),
      basic(0x020202, { transparent: false, side: THREE.FrontSide, depthWrite: true })
    );
    mesh.position.set(x, y, z);
    mesh.userData.oneSidedOccluder = true;
    parent.add(mesh);
    return mesh;
  }

  function createSegmentBatch() {
    const levels = [[], [], []];
    const opacities = [0.2, 0.36, 0.56];
    function seg(a, b, level) {
      const index = Math.max(0, Math.min(2, level || 0));
      levels[index].push(a.x, a.y, a.z, b.x, b.y, b.z);
    }
    function line(points, level) {
      for (let i = 0; i < points.length - 1; i += 1) seg(points[i], points[i + 1], level);
    }
    function rect(x, y, z, width, height, level) {
      const hw = width / 2;
      const hh = height / 2;
      line([
        new THREE.Vector3(x - hw, y - hh, z),
        new THREE.Vector3(x + hw, y - hh, z),
        new THREE.Vector3(x + hw, y + hh, z),
        new THREE.Vector3(x - hw, y + hh, z),
        new THREE.Vector3(x - hw, y - hh, z)
      ], level);
    }
    function arc(cx, cy, cz, radius, start, end, steps, level) {
      const points = [];
      for (let i = 0; i <= steps; i += 1) {
        const angle = start + (end - start) * (i / steps);
        points.push(new THREE.Vector3(cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius, cz));
      }
      line(points, level);
    }
    function flush(parent) {
      levels.forEach((data, index) => {
        if (!data.length) return;
        const geometry = new THREE.BufferGeometry();
        geometry.setAttribute('position', new THREE.Float32BufferAttribute(data, 3));
        const material = lineMaterial(opacities[index], index === 0 ? C.cream2 : C.cream);
        const lines = new THREE.LineSegments(geometry, material);
        parent.add(markLine(lines, false));
      });
    }
    return { seg, line, rect, arc, flush };
  }

  function addBracketSet(parent, x, y, z, scale, opacity) {
    const s = scale || 1;
    const alpha = opacity === undefined ? 0.52 : opacity;
    const batch = createSegmentBatch();
    addLineBox(parent, 0.2 * s, 0.92 * s, 0.3 * s, x, y + 0.38 * s, z, alpha * 0.9, C.cream2);
    for (let i = 0; i < 6; i += 1) {
      const armWidth = (0.78 + i * 0.31) * s;
      const armY = y + i * 0.145 * s;
      const half = armWidth / 2;
      const nextHalf = (0.78 + (i + 1) * 0.31) * s / 2;
      batch.line([
        new THREE.Vector3(x - half, armY, z + 0.16 * s),
        new THREE.Vector3(x + half, armY, z + 0.16 * s)
      ], 1);
      batch.line([
        new THREE.Vector3(x - half * 0.82, armY + 0.075 * s, z + 0.16 * s),
        new THREE.Vector3(x + half * 0.82, armY + 0.075 * s, z + 0.16 * s)
      ], 0);
      for (const side of [-1, 1]) {
        batch.line([
          new THREE.Vector3(x + side * half * 0.32, armY + 0.07 * s, z + 0.17 * s),
          new THREE.Vector3(x + side * nextHalf, armY + 0.145 * s, z + 0.17 * s)
        ], 1);
        batch.line([
          new THREE.Vector3(x + side * half * 0.62, armY + 0.07 * s, z + 0.17 * s),
          new THREE.Vector3(x + side * nextHalf * 0.82, armY + 0.145 * s, z + 0.17 * s)
        ], 0);
        batch.arc(x + side * nextHalf * 0.86, armY + 0.13 * s, z + 0.17 * s, 0.07 * s, side > 0 ? -Math.PI / 2 : Math.PI / 2, side > 0 ? Math.PI / 2 : Math.PI * 1.5, 5, 0);
      }
    }
    batch.flush(parent);
  }

  function createDiamondPanel(width, height, spacing, opacity) {
    const group = new THREE.Group();
    const w = width;
    const h = height;
    const alpha = opacity === undefined ? 0.38 : opacity;
    const backing = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      basic(0x020202, { transparent: false, side: THREE.DoubleSide, depthWrite: true })
    );
    backing.userData.lineArt = true;
    group.add(backing);

    const batch = createSegmentBatch();
    batch.rect(0, 0, 0.012, w, h, 2);
    batch.rect(0, 0, 0.016, w * 0.92, h * 0.88, 1);
    batch.rect(0, 0, 0.018, w * 0.84, h * 0.78, 0);

    for (let c = -(w + h) / 2; c <= (w + h) / 2; c += spacing) {
      let x0 = -w / 2;
      let y0 = x0 + c;
      if (y0 < -h / 2) { y0 = -h / 2; x0 = y0 - c; }
      if (y0 > h / 2) { y0 = h / 2; x0 = y0 - c; }
      let x1 = w / 2;
      let y1 = x1 + c;
      if (y1 < -h / 2) { y1 = -h / 2; x1 = y1 - c; }
      if (y1 > h / 2) { y1 = h / 2; x1 = y1 - c; }
      if (x0 <= x1 && (x1 - x0) > 0.04) {
        batch.line([
          new THREE.Vector3(x0, y0, 0.022),
          new THREE.Vector3(x1, y1, 0.022)
        ], 1);
      }

      x0 = -w / 2;
      y0 = c - x0;
      if (y0 < -h / 2) { y0 = -h / 2; x0 = c - y0; }
      if (y0 > h / 2) { y0 = h / 2; x0 = c - y0; }
      x1 = w / 2;
      y1 = c - x1;
      if (y1 < -h / 2) { y1 = -h / 2; x1 = c - y1; }
      if (y1 > h / 2) { y1 = h / 2; x1 = c - y1; }
      if (x0 <= x1 && (x1 - x0) > 0.04) {
        batch.line([
          new THREE.Vector3(x0, y0, 0.022),
          new THREE.Vector3(x1, y1, 0.022)
        ], 1);
      }
    }
    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        batch.arc(sx * w * 0.42, sy * h * 0.38, 0.026, 0.18, sx * sy > 0 ? 0 : Math.PI / 2, sx * sy > 0 ? Math.PI / 2 : Math.PI, 5, 1);
      }
    }
    batch.flush(group);
    return group;
  }

  function createFlyingEaveRoof(width, depth, eaveY, ridgeY, lift, opacity) {
    const group = new THREE.Group();
    const segX = 64;
    const segZ = 9;
    const alpha = opacity === undefined ? 0.48 : opacity;
    const batch = createSegmentBatch();
    const ribCount = Math.max(22, Math.round(width * 2.7));
    const roofY = (x, t) => {
      const edge = Math.pow(Math.abs(x) / (width / 2), 2.85);
      return eaveY + (ridgeY - eaveY) * t + lift * edge * Math.pow(1 - t, 1.55);
    };
    const roofZ = (sign, t) => sign * (depth / 2) * (1 - t);

    for (const sign of [-1, 1]) {
      const positions = [];
      const indices = [];
      for (let iz = 0; iz <= segZ; iz += 1) {
        const t = iz / segZ;
        for (let ix = 0; ix <= segX; ix += 1) {
          const x = -width / 2 + (ix / segX) * width;
          positions.push(x, roofY(x, t), roofZ(sign, t));
        }
      }
      for (let iz = 0; iz < segZ; iz += 1) {
        for (let ix = 0; ix < segX; ix += 1) {
          const a = iz * (segX + 1) + ix;
          const b = a + 1;
          const c = a + segX + 1;
          const d = c + 1;
          if (sign > 0) indices.push(a, c, b, b, c, d);
          else indices.push(a, b, c, b, d, c);
        }
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geometry.setIndex(indices);
      geometry.computeVertexNormals();
      const surface = new THREE.Mesh(geometry, basic(0x020202, { transparent: false, side: THREE.DoubleSide, depthWrite: true }));
      surface.userData.lineArt = true;
      group.add(surface);

      for (const t of [0, 0.16, 0.38, 0.62, 0.84, 1]) {
        const points = [];
        for (let ix = 0; ix <= segX; ix += 1) {
          const x = -width / 2 + (ix / segX) * width;
          points.push(new THREE.Vector3(x, roofY(x, t) + 0.035, roofZ(sign, t)));
        }
        const primary = t === 0 || t === 1;
        if (primary) {
          addPolyline(group, points, alpha * 2.2, C.cream);
        } else {
          batch.line(points, t === 0.16 ? 2 : 0);
        }
      }

      for (let i = 1; i < ribCount; i += 1) {
        const x = -width / 2 + (i / ribCount) * width;
        const points = [];
        for (let iz = 0; iz <= segZ; iz += 1) {
          const t = iz / segZ;
          points.push(new THREE.Vector3(x, roofY(x, t) + 0.04, roofZ(sign, t)));
        }
        batch.line(points, i % 4 === 0 ? 1 : 0);
      }

      for (const drop of [0.14, 0.31]) {
        const points = [];
        for (let ix = 0; ix <= segX; ix += 1) {
          const x = -width / 2 + (ix / segX) * width;
          points.push(new THREE.Vector3(x, roofY(x, 0) - drop, roofZ(sign, 0) + sign * 0.045));
        }
        addPolyline(group, points, drop < 0.2 ? alpha * 1.8 : alpha * 1.25, C.cream2);
      }
      const toothCount = Math.max(20, Math.round(width * 2.2));
      for (let i = 1; i < toothCount; i += 1) {
        const x = -width / 2 + (i / toothCount) * width;
        const y = roofY(x, 0);
        const z = roofZ(sign, 0) + sign * 0.06;
        batch.line([
          new THREE.Vector3(x, y - 0.06, z),
          new THREE.Vector3(x, y - 0.3, z)
        ], 1);
        batch.line([
          new THREE.Vector3(x - 0.055, y - 0.3, z),
          new THREE.Vector3(x + 0.055, y - 0.3, z)
        ], 0);
      }

      for (const side of [-1, 1]) {
        const x = side * width / 2;
        const y = roofY(x, 0);
        const z = roofZ(sign, 0);
        const curl = [
          new THREE.Vector3(x, y + 0.035, z),
          new THREE.Vector3(x + side * width * 0.022, y + 0.2, z + sign * 0.1),
          new THREE.Vector3(x + side * width * 0.045, y + 0.48, z + sign * 0.23),
          new THREE.Vector3(x + side * width * 0.032, y + 0.7, z + sign * 0.32)
        ];
        const innerCurl = [
          new THREE.Vector3(x - side * 0.12, y + 0.02, z - sign * 0.08),
          new THREE.Vector3(x + side * width * 0.012, y + 0.17, z + sign * 0.03),
          new THREE.Vector3(x + side * width * 0.032, y + 0.4, z + sign * 0.14)
        ];
        addPolyline(group, curl, alpha * 2.2, C.cream);
        batch.line(innerCurl, 1);
        batch.arc(curl[3].x, curl[3].y, curl[3].z, 0.1, 0, Math.PI * 2, 10, 1);
      }
      batch.line([
        new THREE.Vector3(-width / 2, roofY(-width / 2, 0) - 0.31, roofZ(sign, 0) + sign * 0.06),
        new THREE.Vector3(width / 2, roofY(width / 2, 0) - 0.31, roofZ(sign, 0) + sign * 0.06)
      ], 2);
    }

    addLineBox(group, width * 0.8, 0.2, 0.3, 0, ridgeY + 0.1, 0, alpha * 2.1, C.cream);
    for (let x = -width * 0.36; x <= width * 0.36; x += 0.36) {
      batch.line([
        new THREE.Vector3(x, ridgeY + 0.22, 0.04),
        new THREE.Vector3(x + 0.14, ridgeY + 0.36, 0.04),
        new THREE.Vector3(x + 0.28, ridgeY + 0.22, 0.04)
      ], 1);
    }
    batch.flush(group);
    return group;
  }

  function addCloudBand(parent, x, y, z, width, count, opacity) {
    const batch = createSegmentBatch();
    const cell = width / count;
    for (let i = 0; i < count; i += 1) {
      const cx = x - width / 2 + cell * (i + 0.5);
      const level = opacity === undefined ? 1 : opacity;
      batch.rect(cx, y, z, cell * 0.84, 0.34, level);
      batch.arc(cx - cell * 0.16, y + 0.02, z + 0.01, cell * 0.13, Math.PI * 0.15, Math.PI * 1.25, 8, 1);
      batch.arc(cx + cell * 0.14, y - 0.02, z + 0.01, cell * 0.11, Math.PI * 1.1, Math.PI * 2.2, 8, 0);
      batch.line([
        new THREE.Vector3(cx - cell * 0.32, y - 0.17, z + 0.01),
        new THREE.Vector3(cx - cell * 0.08, y + 0.16, z + 0.01),
        new THREE.Vector3(cx + cell * 0.3, y - 0.12, z + 0.01)
      ], 1);
    }
    batch.flush(parent);
  }

  function addSpandrel(parent, x, y, z, side, scale) {
    const s = scale || 1;
    const batch = createSegmentBatch();
    for (let k = 0; k < 4; k += 1) {
      const inset = k * 0.14 * s;
      const points = [];
      for (let i = 0; i <= 14; i += 1) {
        const t = i / 14;
        const px = x + side * (0.1 + (1.15 - inset) * t) * s;
        const py = y + (0.04 + (0.86 - inset * 0.7) * Math.sin((t * Math.PI) / 2)) * s;
        points.push(new THREE.Vector3(px, py, z + 0.02));
      }
      batch.line(points, k === 0 ? 2 : k === 1 ? 1 : 0);
    }
    batch.arc(x + side * 0.12 * s, y + 0.08 * s, z + 0.02, 0.14 * s, side > 0 ? 0 : Math.PI / 2, side > 0 ? Math.PI / 2 : Math.PI, 8, 1);
    batch.flush(parent);
  }

  function textTexture(text, options) {
    const opts = options || {};
    const width = opts.width || 640;
    const height = opts.height || 320;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, width, height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = opts.color || '#f0e5ca';
    ctx.font = `${opts.weight || 700} ${opts.fontSize || 138}px "Microsoft YaHei","SimHei",serif`;
    ctx.fillText(text, width / 2, opts.sub ? height * 0.48 : height * 0.54);
    if (opts.sub) {
      ctx.fillStyle = opts.subColor || '#6d6555';
      ctx.font = `400 ${opts.subSize || 24}px "Courier New",monospace`;
      ctx.fillText(opts.sub, width / 2, height * 0.77);
    }
    if (opts.border) {
      ctx.strokeStyle = opts.borderColor || 'rgba(240,229,202,.35)';
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 9]);
      ctx.strokeRect(13, 13, width - 26, height - 26);
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    if ('colorSpace' in texture) texture.colorSpace = THREE.SRGBColorSpace;
    else texture.encoding = THREE.sRGBEncoding;
    texture.needsUpdate = true;
    return texture;
  }

  function makeTextSprite(text, options) {
    const opts = options || {};
    const texture = textTexture(text, {
      width: opts.width || 512,
      height: opts.height || 160,
      fontSize: opts.fontSize || 58,
      color: opts.color || '#d9ccb0',
      border: opts.border || false,
      sub: opts.sub,
      subSize: opts.subSize,
      subColor: opts.subColor
    });
    const material = new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
      fog: false,
      opacity: opts.opacity === undefined ? 0.9 : opts.opacity
    });
    const sprite = new THREE.Sprite(material);
    const ratio = (opts.height || 160) / (opts.width || 512);
    const scale = opts.scale || 3;
    sprite.scale.set(scale, scale * ratio, 1);
    sprite.userData.keepInLineArt = true;
    return sprite;
  }

  function radialTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d');
    const gradient = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    gradient.addColorStop(0, 'rgba(240,229,202,.65)');
    gradient.addColorStop(0.28, 'rgba(240,229,202,.2)');
    gradient.addColorStop(0.7, 'rgba(240,229,202,.035)');
    gradient.addColorStop(1, 'rgba(240,229,202,0)');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, 256, 256);
    const texture = new THREE.CanvasTexture(canvas);
    if ('colorSpace' in texture) texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }

  function makeGlow(scale, opacity, color) {
    const material = new THREE.SpriteMaterial({
      map: radialTexture(),
      color: color === undefined ? 0xf0e5ca : color,
      transparent: true,
      opacity: opacity === undefined ? 0.36 : opacity,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      fog: false
    });
    const sprite = new THREE.Sprite(material);
    sprite.scale.set(scale, scale, 1);
    sprite.userData.hideInLineArt = true;
    return sprite;
  }

  function moonTexture() {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    const gradient = ctx.createRadialGradient(212, 198, 12, 256, 256, 238);
    gradient.addColorStop(0, 'rgba(248,241,220,1)');
    gradient.addColorStop(0.45, 'rgba(232,220,193,1)');
    gradient.addColorStop(0.86, 'rgba(183,169,140,.98)');
    gradient.addColorStop(0.985, 'rgba(160,145,116,.9)');
    gradient.addColorStop(1, 'rgba(160,145,116,0)');
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(256, 256, 242, 0, Math.PI * 2);
    ctx.fill();
    let seed = 43;
    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    for (let i = 0; i < 42; i += 1) {
      const angle = random() * Math.PI * 2;
      const radius = Math.sqrt(random()) * 195;
      const x = 256 + Math.cos(angle) * radius;
      const y = 256 + Math.sin(angle) * radius;
      const crater = 4 + random() * 26;
      const craterGradient = ctx.createRadialGradient(x - crater * 0.2, y - crater * 0.2, 1, x, y, crater);
      craterGradient.addColorStop(0, 'rgba(116,105,87,.12)');
      craterGradient.addColorStop(0.65, 'rgba(119,107,88,.06)');
      craterGradient.addColorStop(1, 'rgba(119,107,88,0)');
      ctx.fillStyle = craterGradient;
      ctx.beginPath();
      ctx.arc(x, y, crater, 0, Math.PI * 2);
      ctx.fill();
    }
    const texture = new THREE.CanvasTexture(canvas);
    if ('colorSpace' in texture) texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }

  function createMoon(scene) {
    const group = new THREE.Group();
    group.position.set(0, 24, -266);
    group.userData.noBake = true;   // 整组随房间切换隐藏，线保持独立批次
    const glow = makeGlow(60, 0.2, 0xe7dcc4);
    group.add(glow);
    const material = new THREE.SpriteMaterial({
      map: moonTexture(),
      transparent: true,
      depthWrite: false,
      fog: false,
      opacity: 0.92
    });
    const moon = new THREE.Sprite(material);
    moon.scale.set(30, 30, 1);
    group.add(moon);
    const radius = 15;
    addDashedCircle(group, radius, { axis: 'z', opacity: 0.9, segments: 128, solid: true });
    addDashedCircle(group, radius - 0.7, { axis: 'z', opacity: 0.16, segments: 128, solid: true });
    for (const aura of [18, 21, 24]) {
      addDashedCircle(group, aura, { axis: 'z', opacity: 0.11 - (aura - 18) * 0.018, dashSize: 0.9, gapSize: 1.15, segments: 112 });
    }
    for (const latitude of [-10.5, -6.2, -2.1, 2.1, 6.2, 10.5]) {
      const half = Math.sqrt(radius * radius - latitude * latitude);
      addDashedLine(group, [
        new THREE.Vector3(-half, latitude, 0.08),
        new THREE.Vector3(half, latitude, 0.08)
      ], 0.12, 0.46, 0.5, true);
    }
    for (const longitude of [4.4, 8.8, 12.2]) {
      const points = [];
      for (let index = 0; index <= 96; index += 1) {
        const angle = (index / 96) * Math.PI * 2;
        points.push(new THREE.Vector3(Math.cos(angle) * longitude, Math.sin(angle) * radius, 0.06));
      }
      addDashedLoop(group, points, 0.1, 0.42, 0.55, true);
    }
    for (const crater of [
      { x: -5.4, y: 4.8, r: 1.15 },
      { x: 4.6, y: -2.9, r: 1.7 },
      { x: 1.2, y: 7.2, r: 0.78 },
      { x: -2.5, y: -7.4, r: 0.92 }
    ]) {
      const points = [];
      for (let index = 0; index < 32; index += 1) {
        const angle = (index / 32) * Math.PI * 2;
        points.push(new THREE.Vector3(Math.cos(angle) * crater.r, Math.sin(angle) * crater.r, 0.1));
      }
      const line = addDashedLoop(group, points, 0.22, 0.24, 0.18, true);
      line.position.set(crater.x, crater.y, 0);
    }
    scene.add(group);
    return { group, moon, glow };
  }

  function createMist(scene) {
    const count = 280;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    const speeds = [];
    for (let i = 0; i < count; i += 1) {
      positions[i * 3] = (Math.random() - 0.5) * 100;
      positions[i * 3 + 1] = 0.3 + Math.random() * 8;
      positions[i * 3 + 2] = 32 - Math.random() * 270;
      speeds.push(0.3 + Math.random() * 0.9);
    }
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const material = new THREE.PointsMaterial({
      color: 0xd9cfb7,
      size: 0.42,
      map: radialTexture(),
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true
    });
    const points = new THREE.Points(geometry, material);
    scene.add(points);
    return { points, geometry, speeds };
  }

  function createRoof(width, depth, eaveY, ridgeY, eaveLift, color) {
    const group = new THREE.Group();
    for (let side = 0; side < 2; side += 1) {
      const sign = side === 0 ? 1 : -1;
      const segX = 44;
      const segZ = 8;
      const positions = [];
      const indices = [];
      for (let iz = 0; iz <= segZ; iz += 1) {
        const t = iz / segZ;
        const z = sign * (depth / 2) * (1 - t);
        for (let ix = 0; ix <= segX; ix += 1) {
          const u = ix / segX;
          const x = -width / 2 + u * width;
          const edge = Math.pow(Math.abs(x) / (width / 2), 4);
          const y = eaveY + (ridgeY - eaveY) * t + eaveLift * edge * Math.pow(1 - t, 2);
          positions.push(x, y, z);
        }
      }
      for (let iz = 0; iz < segZ; iz += 1) {
        for (let ix = 0; ix < segX; ix += 1) {
          const a = iz * (segX + 1) + ix;
          const b = a + 1;
          const c = a + segX + 1;
          const d = c + 1;
          if (sign > 0) indices.push(a, c, b, b, c, d);
          else indices.push(a, b, c, b, d, c);
        }
      }
      const geometry = new THREE.BufferGeometry();
      geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
      geometry.setIndex(indices);
      geometry.computeVertexNormals();
      const mesh = new THREE.Mesh(geometry, standard(color || C.roof, { roughness: 0.92, metalness: 0.12, side: THREE.DoubleSide }));
      group.add(mesh);
      addEdges(mesh, 0.09, C.line);

      for (let ix = 1; ix < 18; ix += 1) {
        const x = -width / 2 + (ix / 18) * width;
        const points = [];
        for (let iz = 0; iz <= segZ; iz += 1) {
          const t = iz / segZ;
          const z = sign * (depth / 2) * (1 - t);
          const edge = Math.pow(Math.abs(x) / (width / 2), 4);
          const y = eaveY + (ridgeY - eaveY) * t + eaveLift * edge * Math.pow(1 - t, 2) + 0.015;
          points.push(new THREE.Vector3(x, y, z));
        }
        const lineGeometry = new THREE.BufferGeometry().setFromPoints(points);
        const line = new THREE.Line(lineGeometry, new THREE.LineBasicMaterial({ color: C.cream2, transparent: true, opacity: 0.06, depthWrite: false }));
        group.add(line);
      }
    }
    const ridge = addBox(group, width + 0.9, 0.36, 0.42, C.wood, 0, ridgeY + 0.12, 0, { roughness: 0.75 });
    addEdges(ridge, 0.15);
    for (const side of [-1, 1]) {
      const eave = addBox(group, width + 0.8, 0.28, 0.36, C.woodLight, 0, eaveY + 0.06, side * depth / 2, { roughness: 0.75 });
      addEdges(eave, 0.15);
    }
    for (const x of [-width / 2, width / 2]) {
      const sideBeam = addBox(group, 0.32, 0.28, depth, C.wood, x, eaveY + 0.08, 0, { roughness: 0.78 });
      addEdges(sideBeam, 0.13);
      const tip = addBox(group, 0.34, 0.8, 0.34, C.wood, x, eaveY + 0.55, 0, { roughness: 0.8 });
      tip.rotation.z = x < 0 ? -0.32 : 0.32;
      addEdges(tip, 0.16);
    }
    return group;
  }

  function createLatticePanel(width, height, spacing, color) {
    const group = new THREE.Group();
    const barColor = color || C.wood;
    addBox(group, width, 0.1, 0.12, barColor, 0, height / 2, 0);
    addBox(group, width, 0.1, 0.12, barColor, 0, -height / 2, 0);
    addBox(group, 0.1, height, 0.12, barColor, -width / 2, 0, 0);
    addBox(group, 0.1, height, 0.12, barColor, width / 2, 0, 0);
    for (let x = -width / 2 + spacing; x < width / 2 - 0.05; x += spacing) {
      addBox(group, 0.055, height, 0.08, barColor, x, 0, 0);
    }
    for (let y = -height / 2 + spacing; y < height / 2 - 0.05; y += spacing * 1.5) {
      addBox(group, width, 0.055, 0.08, barColor, 0, y, 0);
    }
    return group;
  }

  function createSimpleLantern(size, color) {
    const group = new THREE.Group();
    const scale = size || 1;
    const profile = [
      new THREE.Vector2(0.02, -0.9),
      new THREE.Vector2(0.1, -0.9),
      new THREE.Vector2(0.32, -0.72),
      new THREE.Vector2(0.5, -0.28),
      new THREE.Vector2(0.53, 0),
      new THREE.Vector2(0.47, 0.34),
      new THREE.Vector2(0.3, 0.7),
      new THREE.Vector2(0.08, 0.86),
      new THREE.Vector2(0.02, 0.86)
    ].map((point) => point.multiplyScalar(scale));
    const body = new THREE.Mesh(
      new THREE.LatheGeometry(profile, 18),
      new THREE.MeshBasicMaterial({ color: color || 0xd5ba83, transparent: true, opacity: 0.82, side: THREE.DoubleSide })
    );
    group.add(body);
    const capMaterial = standard(C.wood, { roughness: 0.7 });
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * scale, 0.18 * scale, 0.14 * scale, 10), capMaterial);
    top.position.y = 0.93 * scale;
    group.add(top);
    const bottom = top.clone();
    bottom.position.y = -0.95 * scale;
    group.add(bottom);
    const tassel = addCylinder(group, 0.012 * scale, 0.012 * scale, 0.42 * scale, C.lacquer, 0, -1.2 * scale, 0, 6);
    tassel.material = standard(C.lacquer, { roughness: 0.55 });
    for (const y of [-0.45, 0, 0.45]) {
      const radius = y === 0 ? 0.53 : y > 0 ? 0.4 : 0.43;
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(radius * scale, 0.012 * scale, 5, 22),
        standard(C.woodLight, { roughness: 0.7 })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = y * scale;
      group.add(ring);
    }
    const glow = makeGlow(2.8 * scale, 0.18, 0xe3c98e);
    group.add(glow);
    group.userData.body = body;
    group.userData.glow = glow;
    return group;
  }

  function createBamboo(x, z, height, scale) {
    const group = new THREE.Group();
    const h = height || 5;
    const s = scale || 1;
    const stalkMaterial = standard(C.moss, { roughness: 0.95 });
    for (let i = 0; i < 3; i += 1) {
      const stalkHeight = h * (0.7 + i * 0.12);
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.045 * s, 0.07 * s, stalkHeight, 6), stalkMaterial);
      stalk.position.set((i - 1) * 0.28 * s, stalkHeight / 2, (i % 2) * 0.18 * s);
      stalk.rotation.z = (i - 1) * 0.06;
      group.add(stalk);
      for (let j = 0; j < 7; j += 1) {
        const leaf = new THREE.Mesh(
          new THREE.PlaneGeometry(0.75 * s, 0.09 * s),
          basic(0x3a4033, { opacity: 0.52, side: THREE.DoubleSide, transparent: true })
        );
        leaf.position.set((i - 1) * 0.28 * s + (j % 2 ? 0.38 : -0.38) * s, stalkHeight * (0.35 + j * 0.075), 0.08 * s);
        leaf.rotation.z = j % 2 ? 0.4 : -0.5;
        leaf.rotation.y = j * 1.25;
        group.add(leaf);
      }
    }
    group.position.set(x, 0, z);
    return group;
  }

  function createRock(x, z, scale) {
    const mesh = new THREE.Mesh(
      new THREE.DodecahedronGeometry(scale || 1, 0),
      standard(C.stoneDark, { roughness: 0.98, metalness: 0.02 })
    );
    mesh.scale.set(1.2, 0.7 + Math.random() * 0.6, 0.85);
    mesh.rotation.set(Math.random(), Math.random(), Math.random());
    mesh.position.set(x, mesh.scale.y * scale * 0.45, z);
    addEdges(mesh, 0.1, C.stone);
    return mesh;
  }

  function createPine(x, z, scale, rotation) {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    group.rotation.y = rotation || 0;
    const s = scale || 1;
    const trunk = addCylinder(group, 0.13 * s, 0.25 * s, 4.8 * s, C.wood, 0, 2.4 * s, 0, 7);
    trunk.rotation.z = 0.045;
    for (let index = 0; index < 5; index += 1) {
      const radius = (2.2 - index * 0.31) * s;
      const tier = new THREE.Mesh(
        new THREE.ConeGeometry(radius, (1.42 - index * 0.08) * s, 7, 1),
        standard(C.moss, { roughness: 0.98 })
      );
      tier.position.set(
        Math.sin(index * 1.4) * 0.16 * s,
        (2.15 + index * 0.82) * s,
        Math.cos(index * 1.9) * 0.13 * s
      );
      tier.rotation.y = index * 0.58;
      tier.rotation.z = (index % 2 ? 1 : -1) * 0.045;
      group.add(tier);
    }
    return group;
  }

  function createLanternPost(x, z, scale, rotation) {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    group.rotation.y = rotation || 0;
    const s = scale || 1;
    addBox(group, 0.64 * s, 0.22 * s, 0.64 * s, C.stone, 0, 0.11 * s, 0, { roughness: 0.94 });
    addCylinder(group, 0.065 * s, 0.1 * s, 2.35 * s, C.wood, 0, 1.32 * s, 0, 7);
    addBox(group, 0.92 * s, 0.07 * s, 0.07 * s, C.wood, 0.36 * s, 2.4 * s, 0, { roughness: 0.76 });
    const lantern = createSimpleLantern(0.33 * s, 0xc8aa72);
    lantern.position.set(0.72 * s, 1.86 * s, 0);
    group.add(lantern);
    addCylinder(group, 0.012 * s, 0.012 * s, 0.42 * s, C.wood, 0.72 * s, 2.21 * s, 0, 5);
    return group;
  }

  function createSidePavilion(x, z, rotation, label) {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    group.rotation.y = rotation || 0;

    addBox(group, 11.8, 0.34, 8.4, C.stoneDark, 0, 0.17, 0, { roughness: 0.98 });
    addBox(group, 10.2, 0.08, 6.8, C.stone, 0, 0.38, 0, { roughness: 0.94 });

    for (const sx of [-4.65, 4.65]) {
      for (const sz of [-2.85, 2.85]) {
        addBox(group, 0.56, 0.24, 0.56, C.stone, sx, 0.12, sz, { roughness: 0.94 });
        const column = addCylinder(group, 0.14, 0.19, 4.3, C.wood, sx, 2.42, sz, 10);
        addEdges(column, 0.13, C.cream2);
      }
    }

    addBox(group, 10.4, 3.8, 0.34, C.plaster, 0, 2.22, -3.32, { roughness: 0.96 });
    addBox(group, 10.7, 0.26, 0.42, C.wood, 0, 0.42, -3.32, { roughness: 0.8 });
    addBox(group, 10.7, 0.22, 0.42, C.wood, 0, 4.08, -3.32, { roughness: 0.8 });
    for (const sx of [-2.65, 0, 2.65]) {
      const lattice = createLatticePanel(2.15, 2.38, 0.26, C.wood);
      lattice.position.set(sx, 2.28, -3.08);
      group.add(lattice);
    }

    const sideRail = addBox(group, 0.12, 0.12, 6.4, C.wood, 4.92, 1.06, 0, { roughness: 0.8 });
    addEdges(sideRail, 0.12, C.cream2);
    const oppositeRail = sideRail.clone();
    oppositeRail.position.x = -4.92;
    group.add(oppositeRail);
    for (const sx of [-4.92, 4.92]) {
      for (const sz of [-2.2, 0, 2.2]) {
        addBox(group, 0.09, 0.92, 0.09, C.wood, sx, 0.9, sz, { roughness: 0.8 });
      }
    }
    addBox(group, 9.7, 0.13, 0.13, C.wood, 0, 1.06, 3.1, { roughness: 0.8 });

    const roof = createRoof(12.4, 8.9, 4.72, 6.18, 1.1, C.roof);
    group.add(roof);

    const plaqueTexture = textTexture(label || '听竹', {
      width: 360,
      height: 138,
      fontSize: 78,
      border: true
    });
    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(2.18, 0.83),
      new THREE.MeshBasicMaterial({ map: plaqueTexture, transparent: true, depthWrite: false, side: THREE.DoubleSide })
    );
    plaque.position.set(0, 3.72, 4.13);
    group.add(plaque);

    const lantern = createSimpleLantern(0.38, 0xc7a76f);
    lantern.position.set(0, 3.02, 0.2);
    group.add(lantern);
    return group;
  }

  function createGardenWall(scene) {
    const group = new THREE.Group();
    scene.add(group);
    const startZ = 34;
    const endZ = -246;
    const length = startZ - endZ;
    const centerZ = (startZ + endZ) / 2;

    for (const side of [-1, 1]) {
      const x = side * 43;
      addBox(group, 0.82, 4.72, length, C.plaster, x, 2.36, centerZ, { roughness: 0.97 });
      addBox(group, 0.98, 0.34, length, C.wood, x, 0.17, centerZ, { roughness: 0.82 });
      addBox(group, 1.0, 0.24, length, C.wood, x, 4.8, centerZ, { roughness: 0.82 });

      const tileLeft = addBox(group, 0.72, 0.12, length + 1, C.roof, x - 0.26, 4.92, centerZ, { roughness: 0.92 });
      tileLeft.rotation.z = 0.24;
      addEdges(tileLeft, 0.1, C.line);
      const tileRight = addBox(group, 0.72, 0.12, length + 1, C.roof, x + 0.26, 4.92, centerZ, { roughness: 0.92 });
      tileRight.rotation.z = -0.24;
      addEdges(tileRight, 0.1, C.line);

      let index = 0;
      for (let z = startZ - 2; z >= endZ + 2; z -= 8) {
        addBox(group, 0.96, 5.02, 0.46, C.plaster, x, 2.51, z, { roughness: 0.97 });
        addBox(group, 1.16, 0.2, 0.72, C.wood, x, 5.06, z, { roughness: 0.82 });
        if (index % 3 === 1) {
          const lattice = createLatticePanel(2.55, 1.55, 0.24, C.wood);
          lattice.position.set(x - side * 0.44, 2.86, z);
          lattice.rotation.y = side > 0 ? -Math.PI / 2 : Math.PI / 2;
          group.add(lattice);
        }
        index += 1;
      }

      for (let z = 20; z >= -236; z -= 24) {
        addBox(group, 0.82, 0.08, 0.08, C.wood, x - side * 0.56, 3.08, z, { roughness: 0.78 });
        const lantern = createSimpleLantern(0.31, 0xc5a56b);
        lantern.position.set(x - side * 0.96, 2.48, z);
        group.add(lantern);
      }
    }

    for (const side of [-1, 1]) {
      addBox(group, 30, 4.72, 0.92, C.plaster, side * 28, 2.36, -250, { roughness: 0.97 });
      addBox(group, 30.4, 0.34, 1.05, C.wood, side * 28, 0.17, -250, { roughness: 0.82 });
      addBox(group, 30.4, 0.24, 1.05, C.wood, side * 28, 4.8, -250, { roughness: 0.82 });
      for (let x = 14; x <= 41; x += 7) {
        addBox(group, 0.5, 5.02, 1.06, C.plaster, side * x, 2.51, -250, { roughness: 0.97 });
      }
    }
    const moonGate = new THREE.Mesh(
      new THREE.TorusGeometry(4.55, 0.22, 10, 100),
      standard(C.stone, { roughness: 0.94 })
    );
    moonGate.position.set(0, 4.55, -249.4);
    addEdges(moonGate, 0.15, C.cream2);
    group.add(moonGate);
    return group;
  }

  function createLotusPatch(parent, x, z, count, spread) {
    const patch = new THREE.Group();
    patch.position.set(x, 0, z);
    for (let index = 0; index < count; index += 1) {
      const angle = index * 2.399;
      const radius = Math.sqrt((index + 1) / count) * spread;
      const leafRadius = 0.24 + (index % 5) * 0.055;
      const leaf = new THREE.Mesh(
        new THREE.CircleGeometry(leafRadius, 12),
        standard(C.moss, { roughness: 0.98, side: THREE.DoubleSide })
      );
      leaf.rotation.x = -Math.PI / 2;
      leaf.rotation.z = angle;
      leaf.position.set(Math.cos(angle) * radius, 0.185 + (index % 3) * 0.004, Math.sin(angle) * radius);
      patch.add(leaf);
      if (index % 6 === 0) {
        const flower = new THREE.Mesh(
          new THREE.TorusGeometry(0.1, 0.025, 5, 10),
          standard(C.cream2, { roughness: 0.8 })
        );
        flower.rotation.x = Math.PI / 2;
        flower.position.set(leaf.position.x + 0.1, 0.24, leaf.position.z);
        patch.add(flower);
      }
    }
    parent.add(patch);
    return patch;
  }

  function buildBridgeGarden(scene) {
    const group = new THREE.Group();
    scene.add(group);

    addBox(group, 116, 0.09, 19, C.water, 0, 0.035, -108, { roughness: 0.8 });
    for (let x = -52; x <= 52; x += 6.2) {
      addDashedLine(group, [
        new THREE.Vector3(x, 0.09, -116.5),
        new THREE.Vector3(x, 0.09, -99.5)
      ], 0.075, 0.58, 0.76);
    }
    for (const z of [-116.2, -99.8]) {
      addBox(group, 116.4, 0.3, 0.86, C.stone, 0, 0.18, z, { roughness: 0.95 });
    }

    addBox(group, 7.5, 0.36, 24, C.stoneDark, 0, 0.22, -108, { roughness: 0.98 });
    for (let index = 0; index < 5; index += 1) {
      addDashedLine(group, [
        new THREE.Vector3(-3.47, 0.415, -118 + index * 5),
        new THREE.Vector3(3.47, 0.415, -118 + index * 5)
      ], 0.17, 0.52, 0.34);
    }
    for (const x of [-3.72, 3.72]) {
      addBox(group, 0.18, 0.18, 24, C.wood, x, 1.2, -108, { roughness: 0.78 });
      addBox(group, 0.13, 0.13, 24, C.woodLight, x, 0.63, -108, { roughness: 0.8 });
      for (let z = -118; z <= -98; z += 3.6) {
        addBox(group, 0.12, 1.02, 0.12, C.wood, x, 0.75, z, { roughness: 0.8 });
      }
    }

    for (const x of [-5.25, 5.25]) {
      group.add(createLanternPost(x, -97.2, 0.78, x < 0 ? 0.35 : -0.35));
      group.add(createLanternPost(x, -118.8, 0.78, x < 0 ? -0.35 : 0.35));
    }
    for (const spot of [[-17, -98, 0.92], [18, -117, 1.02], [-22, -118, 0.82], [23, -99, 0.88]]) {
      group.add(createPine(spot[0], spot[1], spot[2], spot[0] * 0.08));
    }
    for (const spot of [[-13.5, -101, 1.35], [14, -115, 1.18], [-26, -102, 1.4], [27, -114, 1.2]]) {
      group.add(createRock(spot[0], spot[1], spot[2]));
    }
    return group;
  }

  function createPondGallery(scene) {
    const group = new THREE.Group();
    scene.add(group);
    const centerZ = -218;
    const radius = 22.5;
    const angles = [];
    for (let index = 0; index <= 12; index += 1) {
      angles.push(Math.PI + (index / 12) * Math.PI);
    }
    angles.forEach((angle, index) => {
      const x = Math.cos(angle) * radius;
      const z = centerZ + Math.sin(angle) * radius;
      addBox(group, 0.66, 0.24, 0.66, C.stone, x, 0.12, z, { roughness: 0.94 });
      const column = addCylinder(group, 0.15, 0.2, 4.7, C.wood, x, 2.5, z, 10);
      addEdges(column, 0.12, C.cream2);
      if (index % 2 === 0) {
        const lantern = createSimpleLantern(0.32, 0xc5a56b);
        lantern.position.set(x * 0.94, 3.54, centerZ + (z - centerZ) * 0.94);
        group.add(lantern);
      }
    });
    for (let index = 0; index < angles.length - 1; index += 1) {
      const a = angles[index];
      const b = angles[index + 1];
      const x1 = Math.cos(a) * radius;
      const z1 = centerZ + Math.sin(a) * radius;
      const x2 = Math.cos(b) * radius;
      const z2 = centerZ + Math.sin(b) * radius;
      for (const y of [1.02, 4.74]) {
        const beam = addBox(group, 5.92, y > 4 ? 0.2 : 0.1, 0.12, C.wood, (x1 + x2) / 2, y, (z1 + z2) / 2, { roughness: 0.8 });
        beam.rotation.y = -Math.atan2(z2 - z1, x2 - x1);
      }
    }
    return group;
  }

  function buildOuterGarden(scene) {
    const group = new THREE.Group();
    scene.add(group);
    createGardenWall(scene);
    buildBridgeGarden(scene);
    createPondGallery(scene);

    const pavilions = [
      [-25, -38, Math.PI / 2, '听竹'],
      [25, -64, -Math.PI / 2, '待月'],
      [-29, -136, Math.PI / 2, '曲水'],
      [30, -232, -Math.PI / 2, '临波']
    ];
    pavilions.forEach((entry) => group.add(createSidePavilion(entry[0], entry[1], entry[2], entry[3])));

    const branchWalks = [
      [-10.5, -38, 13.5, 2.4],
      [10.5, -64, 13.5, 2.4],
      [-12.5, -136, 15.5, 2.3],
      [13.5, -232, 16.5, 2.3]
    ];
    branchWalks.forEach((walk) => {
      addBox(group, walk[2], 0.06, walk[3], C.stoneDark, walk[0], 0.07, walk[1], { roughness: 0.98 });
      addDashedLine(group, [
        new THREE.Vector3(walk[0] - walk[2] / 2, 0.12, walk[1]),
        new THREE.Vector3(walk[0] + walk[2] / 2, 0.12, walk[1])
      ], 0.1, 0.82, 1.1);
    });

    const pines = [
      [-15, 15, 0.92], [16, 4, 0.82], [-16, -19, 1.02], [17, -30, 0.9],
      [-17, -52, 1.08], [18, -47, 0.86], [-18, -72, 0.96], [18, -80, 1.04],
      [-20, -96, 1.1], [21, -124, 0.96], [-22, -152, 1.14], [22, -166, 0.9],
      [-24, -190, 1.02], [24, -205, 1.12], [-31, -214, 0.96], [32, -216, 1.04],
      [-49, -52, 1.35], [50, -82, 1.28], [-51, -144, 1.3], [52, -176, 1.36],
      [-50, -226, 1.2], [50, -238, 1.3]
    ];
    pines.forEach((spot) => group.add(createPine(spot[0], spot[1], spot[2], spot[0] * 0.025)));

    const bamboo = [
      [-13, 8, 5.8, 0.9], [13.5, -14, 5.2, 0.82], [-14.5, -44, 6.0, 0.96],
      [14, -56, 5.4, 0.88], [-15, -82, 5.6, 0.86], [15.5, -93, 6.2, 0.94],
      [-19, -112, 5.0, 0.84], [20, -132, 5.7, 0.92], [-21, -174, 5.8, 0.9],
      [21, -186, 5.2, 0.86]
    ];
    bamboo.forEach((spot) => group.add(createBamboo(spot[0], spot[1], spot[2], spot[3])));

    const rocks = [
      [-8, 4, 0.78], [8.5, -10, 0.92], [-9, -27, 1.12], [9, -42, 0.76],
      [-10, -69, 1.04], [10, -86, 0.88], [-12, -121, 1.24], [12, -145, 0.98],
      [-14, -181, 1.08], [14, -196, 1.16], [-28, -143, 1.28], [29, -240, 1.18]
    ];
    rocks.forEach((spot) => group.add(createRock(spot[0], spot[1], spot[2])));

    for (const post of [
      [-5.3, 8, 0.82, 0.35], [5.3, 8, 0.82, -0.35], [-5.2, -27, 0.72, 0.2],
      [5.2, -51, 0.72, -0.2], [-5.4, -76, 0.68, 0.2], [5.4, -84, 0.68, -0.2]
    ]) {
      group.add(createLanternPost(post[0], post[1], post[2], post[3]));
    }
    return group;
  }

  function buildGateHall(gate) {
    const hall = new THREE.Group();
    gate.add(hall);
    const batch = createSegmentBatch();
    const halfWidth = 4.3;
    const wallX = 4.45;
    const ceilingY = 5.55;
    const zNear = 1.35;
    const zFar = -7.0;
    const midZ = (zNear + zFar) / 2;
    const depth = zNear - zFar;
    const V = (x, y, z) => new THREE.Vector3(x, y, z);

    // 纯黑实心遮挡面：只挡线，不生成边线
    function occluder(w, h, d, x, y, z) {
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        basic(0x020202, { transparent: false, side: THREE.DoubleSide, depthWrite: true })
      );
      mesh.position.set(x, y, z);
      mesh.userData.lineArt = true;
      hall.add(mesh);
      return mesh;
    }

    // 地面底板
    addLineBox(hall, 2 * wallX + 0.2, 0.1, depth + 0.3, 0, 0.46, midZ, 0.3, C.cream2);

    // 天花实心面：挡住门楼外侧飞檐与密集瓦垄线透进室内
    occluder(2 * wallX + 0.3, 0.12, depth + 0.5, 0, ceilingY + 0.15, midZ);

    // 天花方格：横向线近密远疏，纵向线减淡
    for (let z = zNear - 0.5; z >= zFar + 0.6; z -= 1.15) {
      batch.line([V(-halfWidth, ceilingY, z), V(halfWidth, ceilingY, z)], z > -2.5 ? 1 : 0);
    }
    for (let x = -halfWidth; x <= halfWidth + 0.01; x += 1.45) {
      batch.line([V(x, ceilingY, zNear - 0.5), V(x, ceilingY, zFar + 0.6)], 0);
    }
    // 近端一处藻井（原来两处，减为一处）
    const ca = -0.35;
    for (const ring of [[1.25, 0.9, 2], [0.9, 0.62, 1], [0.52, 0.36, 0]]) {
      const hw = ring[0];
      const hd = ring[1];
      batch.line([
        V(-hw, ceilingY - 0.03, ca - hd), V(hw, ceilingY - 0.03, ca - hd),
        V(hw, ceilingY - 0.03, ca + hd), V(-hw, ceilingY - 0.03, ca + hd),
        V(-hw, ceilingY - 0.03, ca - hd)
      ], ring[2]);
    }
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) {
        batch.line([V(sx * 1.25, ceilingY - 0.04, ca + sz * 0.9), V(sx * 0.52, ceilingY - 0.06, ca + sz * 0.36)], 0);
      }
    }
    batch.arc(0, ceilingY - 0.06, ca, 0.22, 0, Math.PI * 2, 12, 0);

    // 两侧实心墙：挡住外景竹林山石的线，让透视遮挡正确
    for (const side of [-1, 1]) {
      occluder(0.14, 5.1, depth + 0.3, side * wallX, 2.98, midZ);
      const lx = side * (wallX - 0.09);
      batch.line([V(lx, 4.92, zFar + 0.2), V(lx, 4.92, zNear - 0.2)], 2);
      batch.line([V(lx, 0.62, zFar + 0.2), V(lx, 0.62, zNear - 0.2)], 2);
      for (let z = zFar + 0.7; z < zNear - 0.3; z += 1.0) {
        batch.line([V(lx, 0.7, z), V(lx, 4.84, z)], z > -3 ? 1 : 0);
      }
      for (let y = 1.15; y < 4.8; y += 1.02) {
        batch.line([V(lx, y, zFar + 0.4), V(lx, y, zNear - 0.4)], 0);
      }
      // 菱格只在近端出现，形成近密远疏
      for (let z = 0.05; z < zNear - 0.3; z += 1.0) {
        const z1 = Math.min(z + 0.75, zNear - 0.3);
        batch.line([V(lx, 0.75, z), V(lx, 4.8, z1)], 1);
        batch.line([V(lx, 4.8, z), V(lx, 0.75, z1)], 1);
      }
    }

    // 梁架：三道，近处完整、远处递减
    const beamDefs = [
      { z: 0.9, dense: true, brackets: [-2.6, -1.3, 0, 1.3, 2.6] },
      { z: -2.5, dense: false, brackets: [-1.3, 0, 1.3] },
      { z: -5.6, dense: false, brackets: [0] }
    ];
    for (const def of beamDefs) {
      const z = def.z;
      for (const side of [-1, 1]) {
        const x = side * halfWidth;
        addLineBox(hall, 0.58, 0.2, 0.58, x, 0.58, z, 0.4, C.cream2);
        addCylinder(hall, 0.17, 0.19, 4.65, C.wood, x, 2.98, z, 10);
        addCircleXZ(hall, 0.28, x, 5.18, z, 0.4, C.cream2, 14);
        addCircleXZ(hall, 0.24, x, 0.72, z, 0.3, C.cream2, 14);
        for (const off of [-0.07, 0.07]) {
          batch.line([V(x + off, 0.74, z + 0.16), V(x + off, 5.05, z + 0.16)], def.dense ? 1 : 0);
        }
        if (def.dense) addSpandrel(hall, x, 4.9, z + 0.18, -side, 0.78);
      }
      addLineBox(hall, 2 * halfWidth, 0.26, 0.3, 0, 5.16, z, def.dense ? 0.5 : 0.34, C.cream2);
      if (def.dense) {
        addLineBox(hall, 2 * halfWidth + 0.2, 0.14, 0.34, 0, 5.44, z, 0.34, C.cream2);
        addCloudBand(hall, 0, 5.3, z + 0.19, 2 * halfWidth - 0.4, 10);
      }
      for (const bx of def.brackets) {
        addBracketSet(hall, bx, 5.0, z + 0.22, def.dense ? 0.42 : 0.34, def.dense ? 0.34 : 0.24);
      }
    }

    // 地面铺装：以中轴甬道为主
    for (let z = zNear - 0.2; z >= zFar + 0.3; z -= 1.4) {
      batch.line([V(-1.85, 0.49, z), V(1.85, 0.49, z)], 0);
    }
    for (const x of [-1.85, -0.92, 0, 0.92, 1.85]) {
      batch.line([V(x, 0.49, zNear - 0.1), V(x, 0.49, zFar + 0.2)], Math.abs(x) === 1.85 ? 1 : 0);
    }
    batch.arc(0, 0.49, 0.2, 0.5, 0, Math.PI * 2, 14, 0);

    // 门洞套线
    for (const z of [1.4, 1.0]) {
      for (const side of [-1, 1]) {
        batch.line([V(side * 2.94, 0.5, z), V(side * 2.94, 5.5, z)], 2);
      }
      batch.line([V(-2.94, 5.5, z), V(2.94, 5.5, z)], 2);
    }

    batch.flush(hall);
  }

  function buildGate(scene) {
    const gate = new THREE.Group();
    gate.position.set(0, 0, 18);
    scene.add(gate);

    const frontZ = 1.62;
    const doorWidth = 5.6;
    const sideBayWidth = 4.2;
    const wallWidth = 5.8;
    const sideX = doorWidth / 2 + sideBayWidth / 2;
    const outerWallX = doorWidth / 2 + sideBayWidth + wallWidth / 2;
    const columnXs = [-outerWallX - wallWidth / 2, -7, -doorWidth / 2, doorWidth / 2, 7, outerWallX + wallWidth / 2];
    const batch = createSegmentBatch();

    addLineBox(gate, 25.2, 0.44, 9.8, 0, 0.22, 0, 0.66, C.cream);
    addLineBox(gate, 24.2, 0.16, 9.2, 0, 0.5, 0, 0.38, C.cream2);
    for (let i = 0; i < 6; i += 1) {
      addLineBox(gate, 14 - i * 0.58, 0.15, 0.72, 0, 0.1 + i * 0.1, 5.5 + i * 0.68, 0.42, C.cream2);
    }
    for (const z of [4.8, 7.5, 9.6]) {
      batch.line([
        new THREE.Vector3(-7.4, 0.68, z),
        new THREE.Vector3(7.4, 0.68, z)
      ], 1);
    }

    for (const side of [-1, 1]) {
      const wallX = side * outerWallX;
      addLineBox(gate, wallWidth, 5.55, 2.5, wallX, 2.78, 0, 0.58, C.cream2);
      addLineBox(gate, wallWidth + 0.3, 0.3, 2.76, wallX, 0.24, 0, 0.46, C.cream2);
      addLineBox(gate, wallWidth + 0.24, 0.2, 2.7, wallX, 1.02, 0, 0.34, C.cream2);
      addLineBox(gate, wallWidth + 0.3, 0.24, 2.76, wallX, 5.46, 0, 0.46, C.cream2);
      for (const px of [wallX - wallWidth / 2 + 0.18, wallX + wallWidth / 2 - 0.18]) {
        batch.line([
          new THREE.Vector3(px, 0.45, 1.28),
          new THREE.Vector3(px, 5.3, 1.28)
        ], 1);
      }
      const window = createDiamondPanel(4.0, 2.9, 0.34, 0.46);
      window.position.set(wallX, 3.5, 1.3);
      gate.add(window);
      addLineBox(gate, 4.5, 0.16, 0.22, wallX, 1.92, 1.32, 0.44, C.cream2);
      addLineBox(gate, 4.5, 0.16, 0.22, wallX, 5.06, 1.32, 0.44, C.cream2);

      const gableX0 = wallX - side * wallWidth / 2;
      const gableX1 = wallX + side * wallWidth / 2;
      batch.line([
        new THREE.Vector3(gableX0, 5.5, 1.33),
        new THREE.Vector3(gableX0, 6.05, 1.33),
        new THREE.Vector3(gableX0 + side * 0.52, 6.62, 1.33),
        new THREE.Vector3(gableX0 + side * 1.05, 6.35, 1.33),
        new THREE.Vector3(gableX0 + side * 1.05, 7.02, 1.33),
        new THREE.Vector3(gableX1 - side * 0.55, 7.02, 1.33),
        new THREE.Vector3(gableX1 - side * 0.55, 6.36, 1.33),
        new THREE.Vector3(gableX1, 6.36, 1.33),
        new THREE.Vector3(gableX1, 5.5, 1.33)
      ], 2);
      batch.line([
        new THREE.Vector3(gableX0 + side * 0.18, 5.66, 1.35),
        new THREE.Vector3(gableX0 + side * 0.18, 6.26, 1.35),
        new THREE.Vector3(gableX0 + side * 0.68, 6.76, 1.35),
        new THREE.Vector3(gableX1 - side * 0.72, 6.76, 1.35)
      ], 1);

      const cap = createFlyingEaveRoof(6.35, 3.2, 5.78, 6.42, 0.32, 0.3);
      cap.position.set(wallX, 0, -0.12);
      gate.add(cap);
    }

    for (const x of columnXs) {
      const outer = Math.abs(x) > 10;
      const height = outer ? 5.5 : 6.62;
      const radius = outer ? 0.2 : 0.25;
      const column = addCylinder(gate, radius * 0.9, radius, height, C.wood, x, height / 2, frontZ, 12);
      addEdges(column, outer ? 0.36 : 0.5, C.cream);
      addLineBox(gate, radius * 3.1, 0.24, radius * 3.1, x, 0.17, frontZ, 0.5, C.cream2);
      addLineBox(gate, radius * 2.7, 0.16, radius * 2.7, x, 0.39, frontZ, 0.36, C.cream2);
      addCircleXZ(gate, radius * 1.5, x, height - 0.2, frontZ, 0.4, C.cream2, 14);
      addCircleXZ(gate, radius * 1.3, x, 0.5, frontZ, 0.3, C.cream2, 14);
      for (const offset of [-radius * 0.55, 0, radius * 0.55]) {
        batch.line([
          new THREE.Vector3(x + offset, 0.55, frontZ + radius * 0.86),
          new THREE.Vector3(x + offset, height - 0.34, frontZ + radius * 0.86)
        ], 0);
      }
    }

    for (const y of [5.82, 6.12, 6.42, 6.76, 7.02]) {
      addLineBox(gate, 15.5, y === 6.42 ? 0.22 : 0.14, 0.42, 0, y, frontZ, y === 6.42 ? 0.5 : 0.38, C.cream2);
    }
    for (const side of [-1, 1]) {
      addLineBox(gate, 6.0, 0.14, 0.34, side * 9.7, 5.98, frontZ, 0.36, C.cream2);
      addLineBox(gate, 6.0, 0.14, 0.34, side * 9.7, 6.44, frontZ, 0.3, C.cream2);
      addLineBox(gate, 0.42, 0.62, 0.5, side * 7.75, 6.42, frontZ, 0.48, C.cream);
    }
    addCloudBand(gate, 0, 6.58, frontZ + 0.24, 14.8, 20);
    for (const side of [-1, 1]) {
      addCloudBand(gate, side * 9.7, 6.25, frontZ + 0.22, 5.6, 8);
    }

    const archPoints = [];
    const archLower = [];
    const archInner = [];
    for (let i = 0; i <= 36; i += 1) {
      const x = -doorWidth / 2 + (i / 36) * doorWidth;
      const rise = 0.06 * (1 - Math.pow(x / (doorWidth / 2), 2));
      archPoints.push(new THREE.Vector3(x, 6.68 + rise, frontZ + 0.24));
      archLower.push(new THREE.Vector3(x, 6.34 + rise * 0.84, frontZ + 0.24));
      archInner.push(new THREE.Vector3(x, 6.08 + rise * 0.68, frontZ + 0.24));
    }
    addPolyline(gate, archPoints, 0.72, C.cream);
    addPolyline(gate, archLower, 0.48, C.cream2);
    batch.line(archInner, 1);
    for (const x of [-2.0, -1.0, 0, 1.0, 2.0]) {
      const rise = 0.06 * (1 - Math.pow(x / (doorWidth / 2), 2));
      addLineLoop(gate, [
        new THREE.Vector3(x, 6.5 + rise, frontZ + 0.26),
        new THREE.Vector3(x + 0.24, 6.68 + rise, frontZ + 0.26),
        new THREE.Vector3(x, 6.86 + rise, frontZ + 0.26),
        new THREE.Vector3(x - 0.24, 6.68 + rise, frontZ + 0.26)
      ], 0.46, C.cream2);
    }
    addSpandrel(gate, -doorWidth / 2, 5.7, frontZ + 0.2, 1, 0.9);
    addSpandrel(gate, doorWidth / 2, 5.7, frontZ + 0.2, -1, 0.9);

    for (const side of [-1, 1]) {
      const bayX = side * sideX;
      const bayW = sideBayWidth - 0.3;
      addLineBox(gate, bayW, 5.2, 0.2, bayX, 2.6, frontZ + 0.02, 0.44, C.cream2);
      addLineBox(gate, bayW + 0.22, 0.16, 0.26, bayX, 5.08, frontZ + 0.12, 0.46, C.cream2);
      addLineBox(gate, bayW + 0.22, 0.16, 0.26, bayX, 0.28, frontZ + 0.12, 0.46, C.cream2);
      for (let i = 1; i < 8; i += 1) {
        const x = bayX - bayW / 2 + (i / 8) * bayW;
        batch.line([
          new THREE.Vector3(x, 0.38, frontZ + 0.14),
          new THREE.Vector3(x, 4.9, frontZ + 0.14)
        ], i % 2 === 0 ? 1 : 0);
      }
      for (const y of [1.18, 2.12, 3.06, 4.0]) {
        batch.line([
          new THREE.Vector3(bayX - bayW / 2 + 0.06, y, frontZ + 0.15),
          new THREE.Vector3(bayX + bayW / 2 - 0.06, y, frontZ + 0.15)
        ], 1);
      }
      const transom = createDiamondPanel(bayW - 0.24, 0.92, 0.3, 0.36);
      transom.position.set(bayX, 4.48, frontZ + 0.16);
      gate.add(transom);
      addCircleXY(gate, 0.13, bayX - side * 0.62, 2.28, frontZ + 0.17, 0.5, C.cream, 14);
      addCircleXY(gate, 0.13, bayX + side * 0.62, 2.28, frontZ + 0.17, 0.5, C.cream, 14);
      addSpandrel(gate, side * 7, 5.7, frontZ + 0.18, -side, 0.82);
      for (const bx of [side * 5.1, side * 6.1, side * 7, side * 7.9, side * 8.8]) {
        addBracketSet(gate, bx, 6.95, frontZ, 0.55, 0.4);
        addBracketSet(gate, bx, 6.95, -1.55, 0.5, 0.26);
      }
    }

    for (const x of [-7.6, -5.2, -2.8, 0, 2.8, 5.2, 7.6]) {
      addBracketSet(gate, x, 7.12, frontZ, Math.abs(x) < 3 ? 0.68 : 0.6, 0.46);
      addBracketSet(gate, x, 7.12, -1.6, 0.54, 0.28);
    }

    const leftPivot = new THREE.Group();
    leftPivot.position.set(-doorWidth / 2, 0, frontZ + 0.1);
    leftPivot.userData.noBake = true;   // 门扇逐帧旋转：子树内的线保持独立
    gate.add(leftPivot);
    const rightPivot = new THREE.Group();
    rightPivot.position.set(doorWidth / 2, 0, frontZ + 0.1);
    rightPivot.userData.noBake = true;
    gate.add(rightPivot);

    function makeDoorLeaf(direction) {
      const leaf = new THREE.Group();
      leaf.position.x = direction * (doorWidth / 4);
      const panel = addLineBox(leaf, doorWidth / 2 - 0.08, 5.12, 0.2, 0, 2.58, 0, 0.6, C.cream);
      const leafBatch = createSegmentBatch();
      leafBatch.rect(0, 2.58, 0.12, doorWidth / 2 - 0.3, 4.82, 2);
      leafBatch.rect(0, 4.08, 0.13, doorWidth / 2 - 0.5, 1.5, 1);
      leafBatch.rect(0, 1.18, 0.13, doorWidth / 2 - 0.5, 1.42, 1);
      for (let i = -2; i <= 2; i += 1) {
        leafBatch.line([
          new THREE.Vector3(i * 0.48, 0.32, 0.13),
          new THREE.Vector3(i * 0.48, 4.84, 0.13)
        ], i === 0 ? 1 : 0);
      }
      for (let ix = -1; ix <= 1; ix += 1) {
        for (let iy = 0; iy < 7; iy += 1) {
          leafBatch.arc(ix * 0.55, 1.52 + iy * 0.48, 0.14, 0.075, 0, Math.PI * 2, 10, 1);
        }
      }
      for (let i = 0; i < 5; i += 1) {
        const cx = -0.95 + i * 0.47;
        leafBatch.arc(cx, 4.1, 0.14, 0.13, Math.PI, Math.PI * 2, 7, 0);
      }
      const backZ = -0.13;
      leafBatch.rect(0, 2.58, backZ, doorWidth / 2 - 0.3, 4.82, 2);
      leafBatch.rect(0, 4.08, backZ - 0.01, doorWidth / 2 - 0.5, 1.5, 1);
      leafBatch.rect(0, 1.18, backZ - 0.01, doorWidth / 2 - 0.5, 1.42, 1);
      for (let i = -2; i <= 2; i += 1) {
        leafBatch.line([
          new THREE.Vector3(i * 0.48, 0.32, backZ - 0.02),
          new THREE.Vector3(i * 0.48, 4.84, backZ - 0.02)
        ], 0);
      }
      for (let ix = -1; ix <= 1; ix += 1) {
        for (let iy = 0; iy < 7; iy += 1) {
          leafBatch.arc(ix * 0.55, 1.52 + iy * 0.48, backZ - 0.02, 0.075, 0, Math.PI * 2, 10, 0);
        }
      }
      for (let i = 0; i < 5; i += 1) {
        const cx = -0.95 + i * 0.47;
        leafBatch.arc(cx, 4.1, backZ - 0.02, 0.13, Math.PI, Math.PI * 2, 7, 0);
      }
      leafBatch.flush(leaf);
      const rings = [
        addCircleXY(leaf, 0.21, direction * -0.7, 2.55, 0.15, 0.62, C.cream, 18),
        addCircleXY(leaf, 0.13, direction * -0.7, 2.55, 0.16, 0.36, C.cream2, 14),
        addCircleXY(leaf, 0.21, direction * 0.7, 2.55, -0.15, 0.62, C.cream, 18),
        addCircleXY(leaf, 0.13, direction * 0.7, 2.55, -0.16, 0.36, C.cream2, 14)
      ];
      return { leaf, panel, rings };
    }

    const leftDoor = makeDoorLeaf(1);
    const rightDoor = makeDoorLeaf(-1);
    leftPivot.add(leftDoor.leaf);
    rightPivot.add(rightDoor.leaf);

    // 门洞内侧屏板：门外看是封闭门洞，看不到内部透视；进门后背面剔除，内部照常可见。
    // 入园后由主循环按相机位置隐藏，避免贴脸穿过时整屏黑。
    const doorScreen = addOneSidedOccluder(gate, doorWidth + 0.75, 6.4, 0, 3.2, frontZ - 0.62);

    const upperFrame = addLineBox(gate, 8.2, 1.86, 0.3, 0, 10.08, frontZ - 0.48, 0.46, C.cream2);
    for (const x of [-3.6, -2.2, -0.8, 0.8, 2.2, 3.6]) {
      batch.line([
        new THREE.Vector3(x, 9.2, frontZ - 0.3),
        new THREE.Vector3(x, 10.96, frontZ - 0.3)
      ], 1);
    }
    for (const y of [9.42, 10.74]) {
      batch.line([
        new THREE.Vector3(-4.0, y, frontZ - 0.3),
        new THREE.Vector3(4.0, y, frontZ - 0.3)
      ], 1);
    }
    upperFrame.userData.upperStory = true;
    for (const x of [-4.0, -2.0, 0, 2.0, 4.0]) {
      addBracketSet(gate, x, 10.62, frontZ - 0.14, 0.42, 0.36);
    }

    for (const side of [-1, 1]) {
      const lower = createFlyingEaveRoof(9.5, 5.9, 7.28, 8.72, 1.08, 0.42);
      lower.position.set(side * 8.45, 0, -0.2);
      gate.add(lower);
      const upper = createFlyingEaveRoof(7.0, 4.5, 8.68, 9.78, 0.82, 0.38);
      upper.position.set(side * 8.7, 0, -0.28);
      gate.add(upper);
      for (const bx of [side * 5.7, side * 7.2, side * 8.7, side * 10.2, side * 11.7]) {
        addBracketSet(gate, bx, 7.0, frontZ - 0.1, 0.5, 0.36);
      }
    }

    const mainLower = createFlyingEaveRoof(15.7, 7.0, 8.02, 9.95, 1.48, 0.56);
    mainLower.position.z = -0.14;
    gate.add(mainLower);
    const mainMiddle = createFlyingEaveRoof(11.9, 5.7, 9.68, 11.42, 1.3, 0.6);
    mainMiddle.position.z = -0.22;
    gate.add(mainMiddle);
    const mainUpper = createFlyingEaveRoof(8.5, 4.4, 11.12, 12.72, 1.22, 0.64);
    mainUpper.position.z = -0.3;
    gate.add(mainUpper);

    for (const x of [-5.9, -3.6, -1.2, 1.2, 3.6, 5.9]) {
      addBracketSet(gate, x, 9.25, frontZ - 0.18, 0.46, 0.34);
      addBracketSet(gate, x, 9.25, -1.8, 0.4, 0.2);
    }
    for (const x of [-3.9, -1.95, 0, 1.95, 3.9]) {
      addBracketSet(gate, x, 10.72, frontZ - 0.22, 0.4, 0.3);
    }

    const innerGate = new THREE.Group();
    innerGate.position.set(0, 0, -7.2);
    gate.add(innerGate);
    addLineBox(innerGate, 8.6, 0.34, 1.3, 0, 0.17, 0, 0.4, C.cream2);
    for (const x of [-2.8, 2.8]) {
      const column = addCylinder(innerGate, 0.16, 0.18, 4.7, C.wood, x, 2.35, 0.4, 10);
      addEdges(column, 0.32, C.cream2);
    }
    addLineBox(innerGate, 6.2, 0.24, 0.34, 0, 4.62, 0.42, 0.4, C.cream2);
    addLineBox(innerGate, 5.2, 0.18, 0.3, 0, 4.24, 0.42, 0.3, C.cream2);
    const innerRoof = createFlyingEaveRoof(8.8, 4.4, 5.1, 6.35, 0.82, 0.34);
    innerRoof.position.z = -0.1;
    innerGate.add(innerRoof);
    for (const x of [-2.6, -0.9, 0.9, 2.6]) {
      addBracketSet(innerGate, x, 4.9, 0.42, 0.38, 0.26);
    }

    for (const side of [-1, 1]) {
      const pivot = new THREE.Group();
      pivot.position.set(side * 2.8, 0, 0.42);
      innerGate.add(pivot);
      const leaf = new THREE.Group();
      leaf.position.x = -side * 1.3;
      pivot.add(leaf);
      addLineBox(leaf, 2.6, 4.3, 0.14, 0, 2.2, 0, 0.5, C.cream);
      const leafBatch = createSegmentBatch();
      leafBatch.rect(0, 2.2, 0.09, 2.3, 4.0, 2);
      leafBatch.rect(0, 3.35, 0.1, 2.05, 1.5, 1);
      leafBatch.rect(0, 1.25, 0.1, 2.05, 1.8, 1);
      for (let i = -1; i <= 1; i += 1) {
        leafBatch.line([
          new THREE.Vector3(i * 0.6, 0.4, 0.11),
          new THREE.Vector3(i * 0.6, 4.0, 0.11)
        ], 0);
      }
      for (let iy = 0; iy < 6; iy += 1) {
        for (let ix = -1; ix <= 1; ix += 1) {
          leafBatch.arc(ix * 0.62, 0.62 + iy * 0.6, 0.11, 0.075, 0, Math.PI * 2, 10, 0);
        }
      }
      leafBatch.flush(leaf);
      addCircleXY(leaf, 0.18, side * 0.34, 2.2, 0.12, 0.5, C.cream, 16);
      pivot.rotation.y = side * 1.32;
    }

    for (const side of [-1, 1]) {
      const stone = new THREE.Group();
      stone.position.set(side * 4.8, 0, 5.1);
      addLineBox(stone, 1.12, 0.3, 1.12, 0, 0.15, 0, 0.42, C.cream2);
      addLineBox(stone, 0.78, 0.2, 0.78, 0, 0.4, 0, 0.34, C.cream2);
      addLineBox(stone, 0.62, 0.82, 0.62, 0, 0.91, 0, 0.4, C.cream2);
      addCircleXZ(stone, 0.38, 0, 1.4, 0, 0.44, C.cream, 14);
      batch.arc(side * 4.8, 1.4, 5.1, 0.22, 0, Math.PI * 2, 12, 1);
      gate.add(stone);
    }

    buildGateHall(gate);
    batch.flush(gate);

    return {
      group: gate,
      leftPivot,
      rightPivot,
      doorScreen,
      hitMeshes: [leftDoor.panel, rightDoor.panel],
      doorRings: leftDoor.rings.concat(rightDoor.rings)
    };
  }

  function addSideLattice(parent, x, zMin, zMax, yMin, yMax) {
    const batch = createSegmentBatch();
    batch.line([
      new THREE.Vector3(x, yMin, zMin),
      new THREE.Vector3(x, yMin, zMax),
      new THREE.Vector3(x, yMax, zMax),
      new THREE.Vector3(x, yMax, zMin),
      new THREE.Vector3(x, yMin, zMin)
    ], 2);
    batch.line([
      new THREE.Vector3(x + 0.02, yMin + 0.16, zMin + 0.16),
      new THREE.Vector3(x + 0.02, yMin + 0.16, zMax - 0.16),
      new THREE.Vector3(x + 0.02, yMax - 0.16, zMax - 0.16),
      new THREE.Vector3(x + 0.02, yMax - 0.16, zMin + 0.16),
      new THREE.Vector3(x + 0.02, yMin + 0.16, zMin + 0.16)
    ], 1);
    for (let z = zMin + 0.55; z < zMax; z += 0.55) {
      batch.line([
        new THREE.Vector3(x + 0.03, yMin + 0.16, z),
        new THREE.Vector3(x + 0.03, yMax - 0.16, z)
      ], 0);
    }
    for (let y = yMin + 0.5; y < yMax; y += 0.5) {
      batch.line([
        new THREE.Vector3(x + 0.03, y, zMin + 0.16),
        new THREE.Vector3(x + 0.03, y, zMax - 0.16)
      ], 0);
    }
    for (let z = zMin + 0.3; z < zMax - 0.5; z += 1.1) {
      batch.line([
        new THREE.Vector3(x + 0.04, yMin + 0.18, z),
        new THREE.Vector3(x + 0.04, yMax - 0.18, Math.min(zMax - 0.18, z + 0.85))
      ], 1);
      batch.line([
        new THREE.Vector3(x + 0.04, yMin + 0.18, Math.min(zMax - 0.18, z + 0.85)),
        new THREE.Vector3(x + 0.04, yMax - 0.18, z)
      ], 1);
    }
    batch.flush(parent);
  }

  function buildEntryBayDetails(group) {
    const batch = createSegmentBatch();
    const bayStart = 10;
    const bayEnd = 2;
    const transitionEnd = -6;
    const roofY = (x) => 6.46 - Math.abs(x) * 0.31;

    for (const z of [bayStart, bayEnd]) {
      for (const x of [-4.18, 4.18]) {
        addLineBox(group, 0.72, 0.22, 0.72, x, 0.24, z, 0.44, C.cream2);
        addLineBox(group, 0.6, 0.14, 0.6, x, 0.42, z, 0.34, C.cream2);
        addCircleXZ(group, 0.23, x, 4.64, z, 0.4, C.cream2, 14);
        addCircleXZ(group, 0.2, x, 0.56, z, 0.3, C.cream2, 14);
        for (const offset of [-0.08, 0.08]) {
          batch.line([
            new THREE.Vector3(x + offset, 0.55, z + 0.16),
            new THREE.Vector3(x + offset, 4.58, z + 0.16)
          ], 0);
        }
      }

      for (const entry of [
        [4.5, 0.16, 9.5],
        [4.74, 0.2, 9.7],
        [5.02, 0.14, 9.4]
      ]) {
        addLineBox(group, entry[2], entry[1], 0.36, 0, entry[0], z, entry[1] > 0.18 ? 0.5 : 0.4, C.cream2);
      }
      for (const side of [-1, 1]) {
        addLineBox(group, 0.42, 0.54, 0.46, side * 4.65, 4.73, z, 0.48, C.cream);
      }
      addCloudBand(group, 0, 4.86, z + 0.21, 8.7, 13);
      for (const x of [-4.18, -2.1, 0, 2.1, 4.18]) {
        addBracketSet(group, x, 4.3, z + 0.23, Math.abs(x) > 3 ? 0.44 : 0.38, 0.38);
        addBracketSet(group, x, 4.3, z - 0.23, 0.34, 0.22);
      }
      addSpandrel(group, -4.18, 4.12, z + 0.2, 1, 0.72);
      addSpandrel(group, 4.18, 4.12, z + 0.2, -1, 0.72);
    }

    for (let x = -4.4; x <= 4.41; x += 0.55) {
      const y = roofY(x) - 0.08;
      batch.line([
        new THREE.Vector3(x, y, bayEnd + 0.25),
        new THREE.Vector3(x, y, bayStart - 0.25)
      ], Math.abs(x) < 0.1 ? 1 : 0);
    }
    for (const z of [9.35, 7.7, 6.05, 4.4, 2.65]) {
      const points = [];
      for (let x = -4.6; x <= 4.61; x += 0.46) {
        points.push(new THREE.Vector3(x, roofY(x) + 0.02, z));
      }
      batch.line(points, z === 9.35 || z === 2.65 ? 1 : 0);
    }

    const ceilingY = 5.18;
    for (const z of [8.9, 7.65, 6.4, 5.15, 3.9, 2.65]) {
      batch.line([
        new THREE.Vector3(-3.6, ceilingY, z),
        new THREE.Vector3(3.6, ceilingY, z)
      ], 1);
    }
    for (const x of [-3.6, -1.8, 0, 1.8, 3.6]) {
      batch.line([
        new THREE.Vector3(x, ceilingY, 2.65),
        new THREE.Vector3(x, ceilingY, 8.9)
      ], 1);
    }
    for (const [x, z, size] of [[-2.7, 7.02, 0.72], [2.7, 7.02, 0.72], [-2.7, 4.52, 0.72], [2.7, 4.52, 0.72], [0, 5.78, 1.05]]) {
      batch.line([
        new THREE.Vector3(x - size, ceilingY + 0.02, z - size * 0.62),
        new THREE.Vector3(x + size, ceilingY + 0.02, z - size * 0.62),
        new THREE.Vector3(x + size, ceilingY + 0.02, z + size * 0.62),
        new THREE.Vector3(x - size, ceilingY + 0.02, z + size * 0.62),
        new THREE.Vector3(x - size, ceilingY + 0.02, z - size * 0.62)
      ], 0);
    }

    for (const side of [-1, 1]) {
      addSideLattice(group, side * 4.26, bayEnd + 0.35, bayStart - 0.35, 1.92, 4.44);
    }

    const lanternZ = 4;
    addCircleXZ(group, 0.28, 0, 5.02, lanternZ, 0.44, C.cream2, 16);
    addCircleXZ(group, 0.18, 0, 4.9, lanternZ, 0.36, C.cream2, 12);
    for (const x of [-0.22, 0.22]) {
      batch.line([
        new THREE.Vector3(x, 5.02, lanternZ),
        new THREE.Vector3(x * 0.7, 4.82, lanternZ)
      ], 1);
    }

    for (let x = -4.4; x <= 4.41; x += 0.9) {
      const y = roofY(x) - 0.09;
      batch.line([
        new THREE.Vector3(x, y, transitionEnd + 0.3),
        new THREE.Vector3(x, y, bayEnd - 0.2)
      ], 0);
    }
    for (const x of [-4.18, 4.18]) {
      addBracketSet(group, x, 4.3, -6, 0.36, 0.26);
      addCircleXZ(group, 0.2, x, 4.62, -6, 0.28, C.cream2, 12);
    }
    addLineBox(group, 9.3, 0.14, 0.3, 0, 4.74, -6, 0.34, C.cream2);
    addLineBox(group, 9.5, 0.18, 0.34, 0, 5.02, -6, 0.4, C.cream2);
    batch.flush(group);
  }

  function buildCorridorDoors(group, startZ, endZ) {
    const doors = [];
    const doorHits = [];
    const wallX = 4.55;
    const wallBatch = createSegmentBatch();

    function rectYZ(x, yc, zc, height, width, level) {
      const hh = height / 2;
      const hw = width / 2;
      wallBatch.line([
        new THREE.Vector3(x, yc - hh, zc - hw),
        new THREE.Vector3(x, yc + hh, zc - hw),
        new THREE.Vector3(x, yc + hh, zc + hw),
        new THREE.Vector3(x, yc - hh, zc + hw),
        new THREE.Vector3(x, yc - hh, zc - hw)
      ], level);
    }

    for (const side of [-1, 1]) {
      const x = side * wallX;
      addBox(group, 0.3, 4.8, startZ - endZ + 1, C.plaster, x, 2.4, (startZ + endZ) / 2, { roughness: 0.96 });
      const innerX = side * (wallX - 0.17);
      for (let z = startZ - 2; z >= endZ + 2; z -= 4) {
        rectYZ(innerX, 2.75, z, 2.5, 3.4, 0);
        for (const yy of [1.7, 2.4, 3.1]) {
          wallBatch.line([
            new THREE.Vector3(innerX, yy, z - 1.7),
            new THREE.Vector3(innerX, yy, z + 1.7)
          ], 0);
        }
        for (const zz of [-1.1, -0.55, 0, 0.55, 1.1]) {
          wallBatch.line([
            new THREE.Vector3(innerX, 1.5, z + zz),
            new THREE.Vector3(innerX, 4.0, z + zz)
          ], 0);
        }
      }
    }

    const specs = [
      { z: -10, side: -1, style: 'scroll', target: 'gallery' },
      { z: -34, side: 1, style: 'lantern', target: 'lantern' },
      { z: -58, side: -1, style: 'moon', target: 'pond' }
    ];

    for (const spec of specs) {
      const x = spec.side * 4.12;
      const faceX = spec.side * 4.0;
      const leaf = addBox(group, 0.14, 3.2, 2.2, C.wood, x, 1.72, spec.z, { roughness: 0.8 });
      leaf.userData.doorTarget = spec.target;
      doorHits.push(leaf);

      rectYZ(faceX, 1.75, spec.z, 3.45, 2.5, 2);
      rectYZ(faceX, 1.72, spec.z, 3.2, 2.2, 1);

      const design = createSegmentBatch();
      if (spec.style === 'moon') {
        const points = [];
        for (let i = 0; i <= 40; i += 1) {
          const a = (i / 40) * Math.PI * 2;
          points.push(new THREE.Vector3(faceX - 0.01, 1.9 + Math.sin(a) * 0.78, spec.z + Math.cos(a) * 0.78));
        }
        design.line(points, 2);
        for (const k of [-1, 1]) {
          design.line([
            new THREE.Vector3(faceX - 0.01, 1.9 + k * 1.02, spec.z - 1.02),
            new THREE.Vector3(faceX - 0.01, 1.9 + k * 1.02, spec.z + 1.02)
          ], 0);
        }
      } else if (spec.style === 'lantern') {
        for (const zz of [-0.64, 0, 0.64]) {
          design.line([[-.22,-.6],[-.22,.6],[.22,.6],[.22,-.6],[-.22,-.6]].map(([z,y])=>new THREE.Vector3(faceX-.01,1.95+y,spec.z+zz+z)),1);
          design.line([
            new THREE.Vector3(faceX - 0.01, 2.55, spec.z + zz),
            new THREE.Vector3(faceX - 0.01, 2.78, spec.z + zz)
          ], 0);
          design.line([
            new THREE.Vector3(faceX - 0.01, 1.34, spec.z + zz),
            new THREE.Vector3(faceX - 0.01, 1.14, spec.z + zz)
          ], 0);
        }
      } else {
        for (const zz of [-0.72, 0, 0.72]) {
          rectYZ(faceX - 0.01, 1.9, spec.z + zz, 2.0, 0.48, 1);
          design.line([
            new THREE.Vector3(faceX - 0.01, 2.95, spec.z + zz),
            new THREE.Vector3(faceX - 0.01, 3.08, spec.z + zz)
          ], 0);
          design.line([
            new THREE.Vector3(faceX - 0.01, 0.86, spec.z + zz),
            new THREE.Vector3(faceX - 0.01, 0.74, spec.z + zz)
          ], 0);
        }
      }
      {
        // Keep the original leaf and its circular inlay together, outside the static wall batch.
        const pivot = new THREE.Group();
        pivot.userData.noBake = true;
        pivot.position.set(x, 0, spec.z - 1.1);
        group.add(pivot);
        pivot.add(leaf);
        leaf.position.sub(pivot.position);
        const inlay = new THREE.Group();
        design.flush(inlay);
        inlay.position.copy(pivot.position).negate();
        pivot.add(inlay);
        spec.pivot = pivot;
      }
      doors.push(Object.assign({}, spec, { mesh: leaf }));
    }

    wallBatch.flush(group);
    return { doors, doorHits };
  }

  // 月洞门后向黑暗延伸的甬道：短距强制透视，线稿在几米内急剧收束成一点并逐层变淡，
  // 尽头没入黑幕。黑幕前移到桥园之前，挡住桥/松树/灯阵/月池等一切穿帮远景。
  function addPassageIntoDarkness(parent) {
    const batch = createSegmentBatch();
    const nearZ = -0.7;
    const farZ = -8.6;
    const depth = nearZ - farZ;
    const lerp = (a, b, t) => a + (b - a) * t;
    const levelAt = (t) => (t < 0.36 ? 2 : (t < 0.72 ? 1 : 0));
    const cuts = [0, 0.18, 0.36, 0.54, 0.72, 0.86, 1];
    // 宽/高随深度非线性收缩：远景急剧收束，制造深不见底的错觉
    const halfW = (t) => lerp(4.0, 0.16, Math.pow(t, 0.82));
    const topY = (t) => lerp(5.5, 2.85, Math.pow(t, 0.82));

    // 地面纵线：左右两侧 + 中缝
    for (const side of [-1, 0, 1]) {
      for (let i = 0; i < cuts.length - 1; i += 1) {
        const ta = cuts[i];
        const tb = cuts[i + 1];
        batch.line([
          new THREE.Vector3(side * halfW(ta), 0.32, nearZ - depth * ta),
          new THREE.Vector3(side * halfW(tb), 0.32, nearZ - depth * tb)
        ], levelAt((ta + tb) / 2));
      }
    }

    // 顶部斜梁：由近及远收束并降低
    for (const side of [-1, 1]) {
      for (let i = 0; i < cuts.length - 1; i += 1) {
        const ta = cuts[i];
        const tb = cuts[i + 1];
        batch.line([
          new THREE.Vector3(side * halfW(ta), topY(ta), nearZ - depth * ta),
          new THREE.Vector3(side * halfW(tb), topY(tb), nearZ - depth * tb)
        ], levelAt((ta + tb) / 2));
      }
    }

    // 地面横向踏步线，间距递增、亮度递减（稀疏、偏暗，避免密集横线）
    for (const t of [0.16, 0.4, 0.64, 0.84, 0.95]) {
      const hw = halfW(t);
      batch.line([
        new THREE.Vector3(-hw, 0.32, nearZ - depth * t),
        new THREE.Vector3(hw, 0.32, nearZ - depth * t)
      ], t < 0.36 ? 1 : 0);
    }

    // 侧墙立柱竖线：更暗更稀，柔和地融进黑暗
    for (const t of [0.2, 0.46, 0.72, 0.9]) {
      const hw = halfW(t);
      for (const side of [-1, 1]) {
        batch.line([
          new THREE.Vector3(side * hw, 0.32, nearZ - depth * t),
          new THREE.Vector3(side * hw, topY(t), nearZ - depth * t)
        ], 0);
      }
    }

    batch.flush(parent);
    // 黑幕前移到桥园之前（局部 z≈-9.1，世界 z≈-97.6）：盖住视锥、挡穿帮远景，本身融入黑暗。
    addOneSidedOccluder(parent, 22, 15, 0, 5, farZ - 0.5);
  }

  function buildCorridor(scene) {
    const group = new THREE.Group();
    scene.add(group);
    const startZ = 10;
    const endZ = -86;
    const centerZ = (startZ + endZ) / 2;
    const length = startZ - endZ;

    addBox(group, 8.4, 0.18, length + 2, C.stoneDark, 0, 0.09, centerZ, { roughness: 0.98 });
    addBox(group, 1.45, 0.03, length, C.stone, 0, 0.2, centerZ, { roughness: 0.94 });

    for (let z = startZ; z >= endZ; z -= 8) {
      for (const x of [-4.18, 4.18]) {
        addBox(group, 0.52, 0.25, 0.52, C.stone, x, 0.14, z, { roughness: 0.94 });
        const column = addCylinder(group, 0.14, 0.18, 4.85, C.wood, x, 2.55, z, 10);
        addEdges(column, 0.12, C.cream2);
      }
      const cross = addBox(group, 9, 0.22, 0.24, C.wood, 0, 4.98, z, { roughness: 0.78 });
      addEdges(cross, 0.11, C.cream2);
    }


    const leftSlope = addBox(group, 5.55, 0.14, length + 4, C.roof, -2.34, 5.62, centerZ, { roughness: 0.95, metalness: 0.08 });
    leftSlope.rotation.z = 0.32;
    addEdges(leftSlope, 0.08, C.line);
    const rightSlope = addBox(group, 5.55, 0.14, length + 4, C.roof, 2.34, 5.62, centerZ, { roughness: 0.95, metalness: 0.08 });
    rightSlope.rotation.z = -0.32;
    addEdges(rightSlope, 0.08, C.line);
    addBox(group, 0.28, 0.32, length + 4, C.wood, 0, 6.49, centerZ, { roughness: 0.76 });
    for (const x of [-4.7, 4.7]) {
      addBox(group, 0.32, 0.2, length + 4, C.woodLight, x, 5.02, centerZ, { roughness: 0.78 });
    }

    buildEntryBayDetails(group);

    const hanging = [];
    for (const z of [4, -12, -28, -44, -60, -76]) {
      addCylinder(group, 0.018, 0.018, 0.72, C.wood, 0, 5.42, z, 5);
      const lantern = createSimpleLantern(0.43, 0xc9aa70);
      lantern.position.set(0, 4.56, z);
      group.add(lantern);
      hanging.push(lantern);
    }

    const moonGateWall = new THREE.Group();
    moonGateWall.position.set(0, 0, -88.5);
    group.add(moonGateWall);
    for (const side of [-1, 1]) {
      const wall = addBox(moonGateWall, 8.2, 8.2, 1.1, C.plaster, side * 9.1, 4.1, 0, { roughness: 0.96 });
      addEdges(wall, 0.1, C.line);
      addBox(moonGateWall, 8.2, 0.24, 1.2, C.wood, side * 9.1, 0.12, 0, { roughness: 0.8 });
      addBox(moonGateWall, 8.2, 0.2, 1.2, C.wood, side * 9.1, 7.85, 0, { roughness: 0.8 });
      const lattice = createLatticePanel(3.2, 2.1, 0.36, C.wood);
      lattice.position.set(side * 8.2, 4.2, 0.57);
      moonGateWall.add(lattice);
    }
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(5.08, 0.23, 12, 120),
      standard(C.stone, { roughness: 0.9 })
    );
    ring.position.set(0, 4.98, 0.61);
    addEdges(ring, 0.18, C.cream2);
    moonGateWall.add(ring);
    // 圆洞后接幽深甬道：线稿逐层渐隐没入黑暗，远端黑幕挡住门后房间（灯阵/月池/挂轴廊）。
    addPassageIntoDarkness(moonGateWall);
    // 回廊尽头门缝里的月光：甬道末端一道窄亮缝，作为本场景唯一最亮物。
    const moonGap = new THREE.Mesh(
      new THREE.PlaneGeometry(0.9, 5.2),
      basic(C.cream, { transparent: false, side: THREE.DoubleSide, depthWrite: true })
    );
    moonGap.position.set(0, 3.4, -8.9);
    moonGap.userData.oneSidedOccluder = true;
    moonGateWall.add(moonGap);
    const moonGapGlow = makeGlow(9, 0.42, C.cream);
    moonGapGlow.position.set(0, 3.4, -8.7);
    moonGapGlow.userData.keepInLineArt = true;
    moonGateWall.add(moonGapGlow);
    addBox(moonGateWall, 22, 0.36, 1.35, C.wood, 0, 8.55, 0, { roughness: 0.8 });
    const roof = createRoof(22.4, 4.7, 8.82, 10.58, 0.8, C.roof);
    moonGateWall.add(roof);
    const plaqueTexture = textTexture('别有洞天', { width: 720, height: 210, fontSize: 104, border: true });
    const plaque = new THREE.Mesh(
      new THREE.PlaneGeometry(3.5, 1.02),
      new THREE.MeshBasicMaterial({ map: plaqueTexture, transparent: true, depthWrite: false, side: THREE.DoubleSide })
    );
    plaque.position.set(0, 7.9, 0.76);
    moonGateWall.add(plaque);

    const bambooSpots = [
      [-10, 1, 5.4], [11.5, -9, 4.8], [-12, -18, 6.2], [10.5, -28, 5.2],
      [-11, -39, 4.5], [12.5, -49, 5.7], [-13, -61, 5.1], [10, -72, 4.7]
    ];
    for (const spot of bambooSpots) group.add(createBamboo(spot[0], spot[1], spot[2], 0.9));
    for (const spot of [[-9, -15, 1.1], [9, -36, 1.4], [-10, -53, 1.3], [8.5, -79, 1.1]]) {
      group.add(createRock(spot[0], spot[1], spot[2]));
    }

    for (let z = startZ - 2; z >= endZ + 6; z -= 5.2) {
      addBox(group, 0.12, 0.018, 1.8, C.cream2, 0, 0.235, z, { transparent: true, opacity: 0.22, roughness: 0.7 });
    }

    const doorInfo = buildCorridorDoors(group, startZ, endZ);

    return {
      group, hanging, doors: doorInfo.doors, doorHits: doorInfo.doorHits,
      moonGapGlow
    };
  }

  function buildPavilion(scene) {
    // 灯阵房只保留宫灯本体（作品位）；亭子及其装饰置景已移除。
    const group = new THREE.Group();
    group.position.set(0, 0, -150);
    scene.add(group);
    return { group };
  }
  // canvas 横向渐变：水天交界处的柔光雾带（中间亮、两端淡出）
  function horizonMistTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 512, 0);
    g.addColorStop(0, 'rgba(203,189,159,0)');
    g.addColorStop(0.18, 'rgba(203,189,159,.32)');
    g.addColorStop(0.5, 'rgba(203,189,159,.62)');
    g.addColorStop(0.82, 'rgba(203,189,159,.32)');
    g.addColorStop(1, 'rgba(203,189,159,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 64);
    const v = ctx.createLinearGradient(0, 0, 0, 64);
    v.addColorStop(0, 'rgba(0,0,0,1)');
    v.addColorStop(0.5, 'rgba(0,0,0,0)');
    v.addColorStop(1, 'rgba(0,0,0,1)');
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, 512, 64);
    const texture = new THREE.CanvasTexture(canvas);
    if ('colorSpace' in texture) texture.colorSpace = THREE.SRGBColorSpace;
    return texture;
  }

  // 暗剪影多边形：用一串二维轮廓点生成近黑实心面 + 极淡描边
  function addSilhouette(parent, points2d, x, y, z, opacity) {
    const shape = new THREE.Shape();
    shape.moveTo(points2d[0][0], points2d[0][1]);
    for (let i = 1; i < points2d.length; i += 1) shape.lineTo(points2d[i][0], points2d[i][1]);
    shape.closePath();
    const geo = new THREE.ShapeGeometry(shape);
    const mesh = new THREE.Mesh(geo, basic(0x020202, {
      transparent: false, side: THREE.DoubleSide, depthWrite: true
    }));
    mesh.position.set(x, y, z);
    mesh.renderOrder = 2;
    mesh.userData.noBake = true;
    mesh.userData.solidSilhouette = true;
    parent.add(mesh);
    // 轮廓线压到 0.2 以下，避免剪影变成线框感
    const loop = [];
    points2d.forEach((pt) => loop.push(new THREE.Vector3(pt[0], pt[1], 0.01)));
    const edge = addLineLoop(mesh, loop, opacity === undefined ? 0.13 : opacity, C.line);
    edge.userData.noBake = true;
    return mesh;
  }

  function createPagoda(x, z, scale) {
    const group = new THREE.Group();
    group.position.set(x, 0, z);
    const s = scale || 1;
    for (let i = 0; i < 5; i += 1) {
      const width = (4.8 - i * 0.68) * s;
      const height = 1.15 * s;
      const body = new THREE.Mesh(new THREE.CylinderGeometry(width * 0.42, width * 0.52, height, 8), standard(C.wood, { roughness: 0.95 }));
      body.position.y = (1.2 + i * 2.1) * s;
      group.add(body);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(width, 0.72 * s, 8), standard(C.roof, { roughness: 0.98 }));
      roof.position.y = (2.18 + i * 2.1) * s;
      addEdges(roof, 0.07, C.cream2);
      group.add(roof);
    }
    return group;
  }

  function rectYZLocal(batch, x, yc, zc, height, width, level) {
    const hh = height / 2;
    const hw = width / 2;
    batch.line([
      new THREE.Vector3(x, yc - hh, zc - hw),
      new THREE.Vector3(x, yc + hh, zc - hw),
      new THREE.Vector3(x, yc + hh, zc + hw),
      new THREE.Vector3(x, yc - hh, zc + hw),
      new THREE.Vector3(x, yc - hh, zc - hw)
    ], level);
  }

  // 从梁上垂落的长卷：顶端天杆固定，越往下摆幅越大；整幅沿高度螺旋扭转，
  // 下缘地杆（含轴头）跟着摆。全用线稿线段表现，顶点逐帧更新。
  function createHangingScroll(parent, cfg) {
    const ROWS = 20;
    const COLS = 5;
    const cx = cfg.x;
    const z = cfg.z;
    const topY = cfg.topY;
    const width = cfg.width;
    const length = cfg.length;
    const phase = cfg.phase;
    const speed = cfg.speed;
    const sway = cfg.sway;
    const waveK = cfg.waveK;
    const twist = cfg.twist || 0;      // 沿高度累计的扭转角（弧度）
    const twistPhase = cfg.twistPhase || 0;

    const pts = [];
    for (let i = 0; i <= ROWS; i += 1) {
      const row = [];
      for (let j = 0; j < COLS; j += 1) row.push(new THREE.Vector3());
      pts.push(row);
    }
    const caps = {
      topL: new THREE.Vector3(), topR: new THREE.Vector3(),
      botL: new THREE.Vector3(), botR: new THREE.Vector3(),
      topLc: new THREE.Vector3(), topRc: new THREE.Vector3(),
      botLc: new THREE.Vector3(), botRc: new THREE.Vector3()
    };

    // 经线（3 条竖线）+ 纬线（画面分段），构成"布面"
    const weaveLinks = [];
    const edgeLinks = [];
    for (let j = 1; j < COLS - 1; j += 1) {
      for (let i = 0; i < ROWS; i += 1) weaveLinks.push([[i, j], [i + 1, j]]);
    }
    for (const i of [7, 14]) {
      for (let j = 0; j < COLS - 1; j += 1) weaveLinks.push([[i, j], [i, j + 1]]);
    }
    // 左右边缘：加粗表现
    for (const j of [0, COLS - 1]) {
      for (let i = 0; i < ROWS; i += 1) edgeLinks.push([[i, j], [i + 1, j]]);
    }
    // 天杆、地杆与两端轴头
    edgeLinks.push(['topL', 'topR'], ['botL', 'botR']);
    edgeLinks.push(['topL', 'topLc'], ['topR', 'topRc'], ['botL', 'botLc'], ['botR', 'botRc']);

    function makeSeg(links, material) {
      const geometry = new THREE.BufferGeometry();
      const attr = new THREE.Float32BufferAttribute(links.length * 6, 3);
      geometry.setAttribute('position', attr);
      const line = new THREE.LineSegments(geometry, material);
      line.frustumCulled = false;
      line.userData.noBake = true;   // 顶点逐帧重算，不能合并进静态批次
      parent.add(markLine(line, false));
      return { links, attr };
    }
    const weave = makeSeg(weaveLinks, lineMaterial(0.26, C.cream2));
    const edge = makeSeg(edgeLinks, lineMaterial(0.58, C.cream));

    function point(ref) {
      return Array.isArray(ref) ? pts[ref[0]][ref[1]] : caps[ref];
    }
    function writeSeg(seg) {
      const arr = seg.attr.array;
      let k = 0;
      for (const pair of seg.links) {
        const pa = point(pair[0]);
        const pb = point(pair[1]);
        arr[k++] = pa.x; arr[k++] = pa.y; arr[k++] = pa.z;
        arr[k++] = pb.x; arr[k++] = pb.y; arr[k++] = pb.z;
      }
      seg.attr.needsUpdate = true;
    }

    function update(time) {
      const half = width / 2;
      for (let i = 0; i <= ROWS; i += 1) {
        const t = i / ROWS;
        const y = topY - t * length;
        // 摆幅自顶端向下渐增
        const amp = sway * Math.pow(t, 1.5);
        const wave = Math.sin(time * speed + phase + t * waveK);
        const waveZ = Math.cos(time * speed * 0.82 + phase * 0.7 + t * waveK * 0.75);
        const bx = cx + amp * wave;
        const bz = z + amp * 0.55 * waveZ;
        // 沿高度累计的螺旋扭转，中段最灵动，底部收住地杆
        const ang = twist * t * (0.85 + 0.15 * Math.sin(time * speed * 0.6 + twistPhase))
                  + Math.sin(time * speed * 0.45 + twistPhase) * 0.16 * Math.sin(t * Math.PI);
        const cs = Math.cos(ang);
        const sn = Math.sin(ang);
        for (let j = 0; j < COLS; j += 1) {
          const u = (j / (COLS - 1) - 0.5) * width;
          // 布面横向轻微波浪
          const ripple = Math.sin(u * 1.2 + time * speed * 0.5 + phase) * 0.05 * (0.3 + amp);
          const v = pts[i][j];
          v.x = bx + u * cs - ripple * sn;
          v.z = bz + u * sn + ripple * cs;
          v.y = y + Math.sin(u * 0.8 + t * 2.4 + time * speed * 0.4) * 0.05 * amp;
        }
      }
      const bl = pts[ROWS][0];
      const br = pts[ROWS][COLS - 1];
      caps.topL.set(pts[0][0].x - 0.06, topY, pts[0][0].z);
      caps.topR.set(pts[0][COLS - 1].x + 0.06, topY, pts[0][COLS - 1].z);
      caps.topLc.set(caps.topL.x - 0.2, topY - 0.16, caps.topL.z);
      caps.topRc.set(caps.topR.x + 0.2, topY - 0.16, caps.topR.z);
      caps.botL.set(bl.x - 0.06, bl.y, bl.z);
      caps.botR.set(br.x + 0.06, br.y, br.z);
      caps.botLc.set(caps.botL.x - 0.24, bl.y - 0.12, bl.z);
      caps.botRc.set(caps.botR.x + 0.24, br.y - 0.12, br.z);
      writeSeg(weave);
      writeSeg(edge);
    }

    update(0);
    return { update };
  }

  function buildGallery(scene) {
    const group = new THREE.Group();
    group.position.set(0, 0, -252);
    scene.add(group);

    const halfW = 11;
    const backZ = -66;       // 纵深长廊尽头
    const frontZ = 7;        // 入口
    const ceilY = 12;
    const depth = frontZ - backZ;
    const midZ = (frontZ + backZ) / 2;

    // 卷轴森林：沿纵深一排排挂满，左右成列 + 中部错落，共约 40 幅。
    // 每幅从梁下(topY)垂落，长短/相位/扭转各异；越靠入口越疏、深处渐密。
    const scrolls = [];
    let seed = 11;
    function rnd() {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    }
    const rowGap = 4.4;
    const lanes = [-8.2, -3.9, 3.9, 8.2];
    for (let row = 0; row < 14; row += 1) {
      const zz = frontZ - 3 - row * rowGap;
      if (zz < backZ + 5) break;
      for (const lane of lanes) {
        const w = 1.7 + rnd() * 0.7;
        const len = 6.8 + rnd() * 2.2;
        const ph = rnd() * Math.PI * 2;
        scrolls.push(createHangingScroll(group, {
          x: lane + (rnd() - 0.5) * 0.5,
          z: zz + (rnd() - 0.5) * 0.8,
          topY: ceilY - 0.55 - rnd() * 0.35,
          width: w,
          length: len,
          phase: ph,
          speed: 0.4 + rnd() * 0.22,
          sway: 0.35 + rnd() * 0.35,
          waveK: 2.4 + rnd() * 0.8,
          twist: (rnd() - 0.5) * 0.9,
          twistPhase: ph
        }));
      }
      // 每隔一排在中轴补一幅，增加纵深层次但不至于糊成一团
      if (row % 2 === 1 && row >= 1) {
        const ph = rnd() * Math.PI * 2;
        scrolls.push(createHangingScroll(group, {
          x: (rnd() - 0.5) * 4,
          z: zz - 2,
          topY: ceilY - 0.7 - rnd() * 0.4,
          width: 1.6 + rnd() * 0.6,
          length: 7 + rnd() * 1.8,
          phase: ph,
          speed: 0.38 + rnd() * 0.2,
          sway: 0.4 + rnd() * 0.3,
          waveK: 2.4 + rnd() * 0.8,
          twist: (rnd() - 0.5) * 1.0,
          twistPhase: ph
        }));
      }
    }

    // 中央白卷：长廊中轴、纵深稍远处的一幅亮卷，作为本场景唯一最亮物。
    const centralScroll = makeGlow(6.5, 0.5, C.cream);
    centralScroll.position.set(0, 6, backZ + 20);
    centralScroll.userData.keepInLineArt = true;
    group.add(centralScroll);

    return {
      group,
      centralScroll,
      update(time) {
        for (const s of scrolls) s.update(time);
      }
    };
  }

  const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

  async function buildWorld(scene) {
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(210, 360), standard(C.ground, { roughness: 1 }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, -0.12, -105);
    scene.add(ground);

    const pathDashes = new THREE.Group();
    scene.add(pathDashes);
    // 地面透视线：每 3 米一个短节点，形成明确节奏，不连续铺满
    for (let z = 34; z >= -228; z -= 3) {
      addDashedLine(pathDashes, [
        new THREE.Vector3(0, -0.075, z + 0.34),
        new THREE.Vector3(0, -0.075, z - 0.34)
      ], 0.42, 0.5, 0.5);
    }

    const fieldLines = new THREE.Group();
    scene.add(fieldLines);
    for (const x of [-30, -21, -13, 13, 21, 30]) {
      addDashedLine(fieldLines, [
        new THREE.Vector3(x, -0.105, 36),
        new THREE.Vector3(x, -0.105, -238)
      ], 0.055, 1.15, 1.2);
    }
    for (let z = 30; z >= -234; z -= 18) {
      addDashedLine(fieldLines, [
        new THREE.Vector3(-31, -0.106, z),
        new THREE.Vector3(31, -0.106, z)
      ], 0.042, 1.2, 1.45);
    }

    const gate = buildGate(scene);
    await nextFrame();
    const corridor = buildCorridor(scene);
    await nextFrame();
    const pavilion = buildPavilion(scene);
    await nextFrame();
    const gallery = buildGallery(scene);
    await nextFrame();
    const outerGarden = buildOuterGarden(scene);
    await nextFrame();
    const moon = createMoon(scene);
    await nextFrame();
    const mist = createMist(scene);
    scene.add(createPagoda(-37, -110, 1.05));
    scene.add(createPagoda(42, -192, 0.86));
    await nextFrame();

    const mistPositions = mist.geometry.attributes.position;
    const depthSystem = createDepthSystem();
    let depthReady = false;
    function update(time, dt, camera, sceneKey) {
      for (let i = 0; i < mistPositions.count; i += 1) {
        let x = mistPositions.getX(i) + dt * mist.speeds[i] * 0.12;
        if (x > 52) x = -52;
        mistPositions.setX(i, x);
        mistPositions.setY(i, mistPositions.getY(i) + Math.sin(time * 0.35 + i) * dt * 0.012);
      }
      mistPositions.needsUpdate = true;
      moon.glow.material.opacity = 0.18 + Math.sin(time * 0.22) * 0.018;
      corridor.hanging.forEach((lantern, index) => {
        lantern.rotation.z = Math.sin(time * 0.62 + index) * 0.035;
      });
      if (gallery.update) gallery.update(time);
      if (depthReady) depthSystem.update(dt, camera, sceneKey);
    }

    // applyLineArt 必须在登记前跑完（它会替换线材质），因此登记延迟到 main.js 显式调用。
    function registerDepthLines() {
      if (depthReady) return;
      scene.updateMatrixWorld(true);
      depthSystem.registerLines(scene);
      // 注入各场景的唯一"最亮物"（门环是多个 line，逐个注册）
      gate.doorRings.forEach((ring) => depthSystem.registerFocal(ring, 'entry', 1.08));
      depthSystem.registerFocal(corridor.moonGapGlow, 'corridor', 1.06);
      if (gallery.centralScroll) depthSystem.registerFocal(gallery.centralScroll, 'gallery', 1.06);
      depthReady = true;
    }

    return {
      ground, gate, corridor, pavilion, gallery, outerGarden, moon, mist,
      update, registerDepthLines,
      depthSystem
    };
  }

  function applyLineArt(root) {
    const fillMaterial = new THREE.MeshBasicMaterial({
      color: 0x020202,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1
    });
    fillMaterial.userData.gardenFill = true;   // 供静态 mesh 烘焙识别
    const meshes = [];
    const lines = [];
    const sprites = [];
    const points = [];
    root.traverse((object) => {
      if (object.isMesh) meshes.push(object);
      else if (object.isLine) lines.push(object);
      else if (object.isSprite) sprites.push(object);
      else if (object.isPoints) points.push(object);
    });

    meshes.forEach((mesh) => {
      // 单面遮挡板保留原材质，避免被统一替换成双面填充而失去遮挡效果
      if (mesh.userData.oneSidedOccluder) return;
      // 暗剪影：保留纯黑实心材质，不加米色描边，避免实体黑块变成线框感
      if (mesh.userData.solidSilhouette) return;
      if (mesh.material && mesh.material.map) {
        mesh.material.depthWrite = false;
        mesh.renderOrder = 6;
        return;
      }
      mesh.material = fillMaterial;
      if (!mesh.userData.lineArt) addEdges(mesh, 0.14, C.cream2);
    });

    lines.forEach((line) => {
      if (line.userData.lineArt) return;
      const sourceOpacity = line.material && Number.isFinite(line.material.opacity) ? line.material.opacity : 0.5;
      const opacity = THREE.MathUtils.clamp(0.12 + sourceOpacity * 1.45, 0.13, 0.68);
      const dashed = !!line.userData.preferDashed;
      line.material = dashed ? dashedLineMaterial(opacity, 0.31, 0.22) : lineMaterial(opacity);
      markLine(line, dashed);
    });

    sprites.forEach((sprite) => {
      if (!sprite.userData.keepInLineArt) sprite.visible = false;
    });
    points.forEach((cloud) => {
      if (cloud.material) cloud.material.opacity = Math.min(cloud.material.opacity, 0.16);
    });
  }

  // ===== 静态线烘焙：把成百上千条 LineSegments 合并成 2 个大批次 =====
  // 实线 / 虚线各一个 BufferGeometry；顶点色 RGBA 携带"线色 + 基准亮度 + 距离档"。
  // 虚线在烘焙时按 dash/gap 切成真实短段（LineBasicMaterial 不认 lineDistance）。
  // 动态线（挂轴顶点、灯阵旋转、门扇开合、月亮整组隐藏、focal 环）留在原对象里不合并。
  function bakeStaticGeometry(scene) {
    scene.updateMatrixWorld(true);

    const solidPos = [];
    const solidCol = [];
    const dashPos = [];
    const dashCol = [];
    // 每条源线的顶点区间（在最终大数组内），供距离分级局部改 alpha
    const spans = [];
    // 被合并的原线对象，稍后从场景移除（保留动态线）
    const consumed = [];

    const worldA = new THREE.Vector3();
    const worldB = new THREE.Vector3();

    function excluded(line) {
      let node = line;
      while (node) {
        if (node.userData && node.userData.noBake) return true;
        node = node.parent;
      }
      return false;
    }

    // 把一条几何的 position 按顶点序列展开为"线段对"，写入 pos/col 缓冲。
    // line 的宽度/颜色/基准亮度来自其材质；虚线按 dash/gap 沿折线弧长切段。
    function bakeLine(line) {
      const geometry = line.geometry;
      if (!geometry || !geometry.getAttribute('position')) return;
      const attr = geometry.getAttribute('position');
      const mat = line.material;
      if (!mat || !mat.color) return;
      const r = mat.color.r, g = mat.color.g, b = mat.color.b;
      const base = Number.isFinite(mat.opacity) ? mat.opacity : 1;
      const fine = base <= 0.21;
      const isDashed = !!mat.isLineDashedMaterial;
      const pos = isDashed ? dashPos : solidPos;
      const col = isDashed ? dashCol : solidCol;
      const startVertex = pos.length / 3;
      const matrix = line.matrixWorld;

      const isSegments = !!line.isLineSegments;
      const loop = !!line.isLineLoop;
      const count = attr.count;
      // 顶点索引序列：LineSegments 两两成段；Line / LineLoop 顺序成段（Loop 闭合）
      const segmentCount = isSegments ? Math.floor(count / 2) : (loop ? count : Math.max(0, count - 1));

      function pointAt(index, target) {
        return target.fromBufferAttribute(attr, index).applyMatrix4(matrix);
      }

      if (isDashed) {
        const dashSize = Number.isFinite(mat.dashSize) ? mat.dashSize : 0.36;
        const gapSize = Number.isFinite(mat.gapSize) ? mat.gapSize : dashSize * 0.68;
        const period = dashSize + gapSize;
        let carry = 0; // 上一段末端在本周期内的位置
        for (let s = 0; s < segmentCount; s += 1) {
          const ia = isSegments ? s * 2 : s;
          const ib = isSegments ? s * 2 + 1 : (s + 1) % count;
          pointAt(ia, worldA);
          pointAt(ib, worldB);
          const dx = worldB.x - worldA.x, dy = worldB.y - worldA.y, dz = worldB.z - worldA.z;
          const segLen = Math.sqrt(dx * dx + dy * dy + dz * dz);
          if (segLen < 1e-6) continue;
          // 沿本段按 dash/gap 切出若干亮段
          let t = 0;
          let guard = 0;
          while (t < segLen && guard < 100000) {
            guard += 1;
            const phase = (carry + t) % period;
            if (phase < dashSize) {
              const run = Math.min(dashSize - phase, segLen - t);
              const t0 = t, t1 = t + run;
              pos.push(
                worldA.x + dx * (t0 / segLen), worldA.y + dy * (t0 / segLen), worldA.z + dz * (t0 / segLen),
                worldA.x + dx * (t1 / segLen), worldA.y + dy * (t1 / segLen), worldA.z + dz * (t1 / segLen)
              );
              col.push(r, g, b, base, r, g, b, base);
              t += Math.max(run, 1e-5);
            } else {
              const run = Math.min(period - phase, segLen - t);
              t += Math.max(run, 1e-5);
            }
          }
          carry = (carry + segLen) % period;
        }
      } else {
        for (let s = 0; s < segmentCount; s += 1) {
          const ia = isSegments ? s * 2 : s;
          const ib = isSegments ? s * 2 + 1 : (s + 1) % count;
          pointAt(ia, worldA);
          pointAt(ib, worldB);
          pos.push(worldA.x, worldA.y, worldA.z, worldB.x, worldB.y, worldB.z);
          col.push(r, g, b, base, r, g, b, base);
        }
      }

      const endVertex = pos.length / 3;
      if (endVertex > startVertex) {
        // 世界中心点：用几何包围球心变换（距离分级只需一个代表点）
        if (!geometry.boundingSphere) geometry.computeBoundingSphere();
        const c = geometry.boundingSphere ? geometry.boundingSphere.center : null;
        const center = c ? c.clone().applyMatrix4(matrix) : new THREE.Vector3();
        spans.push({
          start: startVertex,
          count: endVertex - startVertex,
          base,
          fine,
          center,
          group: isDashed ? 1 : 0,
          level: -1
        });
      }
      consumed.push(line);
    }

    scene.traverse((obj) => {
      if (!obj.isLine || !obj.userData.lineArt) return;
      // 焦点物（门环等）由 depthSystem 单独驱动 opacity，不合并
      if (obj.userData.noDepthFade) return;
      if (excluded(obj)) return;
      bakeLine(obj);
    });

    // 从原父节点摘除被合并的线
    consumed.forEach((line) => {
      if (line.parent) line.parent.remove(line);
    });

    // ==== 静态填充面合并 ====
    // 线稿风格里这些 mesh 只是黑色遮挡面（材质已被 applyLineArt 换成共享 fillMaterial），
    // 合并成一个 Mesh 后深度遮挡关系不变；动态子树/单面遮挡/贴图/水面等保留原对象。
    const fillPos = [];
    const fillConsumed = [];
    const pA = new THREE.Vector3(), pB = new THREE.Vector3(), pC = new THREE.Vector3();
    scene.traverse((obj) => {
      if (!obj.isMesh || !obj.material || !obj.material.userData.gardenFill) return;
      if (excluded(obj)) return;
      const posAttr = obj.geometry && obj.geometry.getAttribute('position');
      if (!posAttr) return;
      const index = obj.geometry.getIndex();
      const triCount = index ? index.count / 3 : posAttr.count / 3;
      const matrix = obj.matrixWorld;
      for (let t = 0; t < triCount; t += 1) {
        const ia = index ? index.getX(t * 3) : t * 3;
        const ib = index ? index.getX(t * 3 + 1) : t * 3 + 1;
        const ic = index ? index.getX(t * 3 + 2) : t * 3 + 2;
        pA.fromBufferAttribute(posAttr, ia).applyMatrix4(matrix);
        pB.fromBufferAttribute(posAttr, ib).applyMatrix4(matrix);
        pC.fromBufferAttribute(posAttr, ic).applyMatrix4(matrix);
        fillPos.push(
          pA.x, pA.y, pA.z, pB.x, pB.y, pB.z, pC.x, pC.y, pC.z
        );
      }
      fillConsumed.push(obj);
    });
    fillConsumed.forEach((mesh) => {
      if (mesh.parent) mesh.parent.remove(mesh);
    });
    let fillBatch = null;
    if (fillPos.length) {
      const g = new THREE.BufferGeometry();
      const attr = new THREE.Float32BufferAttribute(fillPos, 3);
      attr.setUsage(THREE.StaticDrawUsage);
      g.setAttribute('position', attr);
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, -110), 400);
      // 复用首个原填充材质（都是同一个共享实例）
      const fillMesh = new THREE.Mesh(g, fillConsumed[0].material);
      fillMesh.frustumCulled = false;
      fillMesh.renderOrder = 0;
      fillMesh.userData.noBake = true;
      scene.add(fillMesh);
      fillBatch = fillMesh;
    }

    function makeBatch(pos, col) {
      if (!pos.length) return null;
      const geometry = new THREE.BufferGeometry();
      const pAttr = new THREE.Float32BufferAttribute(pos, 3);
      const cAttr = new THREE.Float32BufferAttribute(col, 4);
      pAttr.setUsage(THREE.StaticDrawUsage);
      cAttr.setUsage(THREE.DynamicDrawUsage);
      geometry.setAttribute('position', pAttr);
      geometry.setAttribute('color', cAttr);
      geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0, -110), 400);
      const material = new THREE.LineBasicMaterial({
        vertexColors: true,
        transparent: true,
        opacity: 1,
        depthWrite: false,
        fog: true
      });
      const mesh = new THREE.LineSegments(geometry, material);
      mesh.frustumCulled = false;
      mesh.renderOrder = 4;
      mesh.userData.noBake = true;
      mesh.userData.noDepthFade = true;
      scene.add(mesh);
      return { mesh, geometry, cAttr };
    }

    const solid = makeBatch(solidPos, solidCol);
    const dashed = makeBatch(dashPos, dashCol);
    const batches = [solid, dashed].filter(Boolean);

    // 预计算距离档位亮度表：复用原 gradedOpacity 曲线，近/中/远三档 + 细纹淡出。
    const LEVELS = 24;
    const LEVEL_WIDTH = 12; // 每档 12m，覆盖 288m
    const mulSolid = new Float32Array(LEVELS);
    const mulFine = new Float32Array(LEVELS);
    function curve(distance, fine) {
      let mul;
      if (distance <= 8) mul = 1.0 - (distance / 8) * 0.05;
      else if (distance <= 32) mul = 0.58 - ((distance - 8) / 24) * 0.16;
      else mul = 0.26 - Math.min(1, (distance - 32) / 90) * 0.1;
      if (fine && distance > 12) mul *= 1 - 0.92 * Math.min(1, (distance - 12) / 8);
      return Math.max(0.02, mul);
    }
    for (let i = 0; i < LEVELS; i += 1) {
      const d = i * LEVEL_WIDTH + LEVEL_WIDTH * 0.5;
      mulSolid[i] = curve(d, false);
      mulFine[i] = curve(d, true);
    }
    spans.forEach((sp) => { sp.alpha = sp.base; sp.written = sp.base; });

    const distTmp = new THREE.Vector3();
    let accum = 0;
    function update(dt, camera) {
      accum += dt;
      if (accum < 0.1) return;   // 100ms 节流
      accum = 0;
      if (!camera || !batches.length) return;
      // 每组各自的最小/最大脏区间（顶点索引）
      const dirty = [[Infinity, -1], [Infinity, -1]];
      for (let i = 0; i < spans.length; i += 1) {
        const sp = spans[i];
        const dist = distTmp.copy(sp.center).distanceTo(camera.position);
        const level = Math.min(LEVELS - 1, Math.max(0, Math.floor(dist / LEVEL_WIDTH)));
        const mul = sp.fine ? mulFine[level] : mulSolid[level];
        const target = Math.max(0.02, sp.base * mul);
        // 平滑逼近，避免切档时亮度跳变
        const next = sp.alpha + (target - sp.alpha) * 0.55;
        sp.alpha = next;
        if (Math.abs(next - sp.written) <= 0.004) continue;
        sp.written = next;
        const cAttr = batches[sp.group].cAttr;
        const arr = cAttr.array;
        for (let v = sp.start; v < sp.start + sp.count; v += 1) arr[v * 4 + 3] = next;
        const d = dirty[sp.group];
        if (sp.start < d[0]) d[0] = sp.start;
        if (sp.start + sp.count > d[1]) d[1] = sp.start + sp.count;
      }
      // 局部上传：只提交变档顶点段
      for (let gi = 0; gi < batches.length; gi += 1) {
        const d = dirty[gi];
        if (d[1] <= d[0]) continue;
        const cAttr = batches[gi].cAttr;
        cAttr.updateRange.offset = d[0] * 4;
        cAttr.updateRange.count = (d[1] - d[0]) * 4;
        cAttr.needsUpdate = true;
      }
    }

    return {
      spans, batches, fillBatch, update,
      stats: {
        solidVertices: solidPos.length / 3,
        dashVertices: dashPos.length / 3,
        sourceLines: consumed.length,
        mergedFills: fillConsumed.length,
        fillVertices: fillPos.length / 3
      }
    };
  }

  G.bakeStaticGeometry = bakeStaticGeometry;
  G.standard = standard;
  G.basic = basic;
  G.addBox = addBox;
  G.addCylinder = addCylinder;
  G.addEdges = addEdges;
  G.addDashedLine = addDashedLine;
  G.addDashedCircle = addDashedCircle;
  G.textTexture = textTexture;
  G.makeTextSprite = makeTextSprite;
  G.makeGlow = makeGlow;
  G.radialTexture = radialTexture;
  G.moonTexture = moonTexture;
  G.createSimpleLantern = createSimpleLantern;
  G.buildWorld = buildWorld;
  G.applyLineArt = applyLineArt;
})();
