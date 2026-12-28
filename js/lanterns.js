(function () {
  'use strict';

  const G = window.Garden = window.Garden || {};

  // 宫灯作品数据：四盏大灯各对应一件作品，字段齐全。无公开链接的作品 linkLabel 留空，弹窗自动隐藏外链按钮。
  const workSlots = [
    {
      no: '01',
      title: '游园惊梦 · 交互作品集',
      type: '交互装置 / 个人作品集',
      role: '主创 · 设计 · 前端',
      year: '2026',
      lines: [
        '以园林五景为轴，把门、廊、灯、池、卷轴串成一段可步行的叙事。',
        '线稿、月相与呼吸感镜头共同构成一座能被"走进去"的数字园林。'
      ],
      href: 'https://github.com/Jade-december',
      linkLabel: '查看项目主页'
    },
    {
      no: '02',
      title: '于车流处看见她们',
      type: '纪实短片 / 视觉叙事',
      role: '主创团队 · 内容策划',
      year: '2026',
      lines: [
        '以《跑外卖》为阅读入口，记录女性外卖骑手的劳动经验。',
        '真人段落与 AI 插画交替，把订单一串数字还原为身体、时间与选择。'
      ],
      href: '',
      linkLabel: ''
    },
    {
      no: '03',
      title: '四站之遥',
      type: '数据新闻 / 交互长页',
      role: '团队 · 分工统筹与图表叙事',
      year: '2026',
      lines: [
        '追问同一座西安，老年人为什么更多地选择公交。',
        '以 4,182 个公交站点、244 座地铁站与 20 条公开诉求为据，把分散信息铺成一条可阅读的长页。'
      ],
      href: '',
      linkLabel: ''
    },
    {
      no: '04',
      title: '大广赛 · 获奖作品',
      type: '广告作品 / 短视频',
      role: '第二主创 · 创意与脚本',
      year: '2026',
      lines: [
        '第 18 届全国大学生广告艺术大赛，全国总评审二等奖。',
        '与团队一起把创意推进为可提交、可播放的完整成片，承担创意、台词与部分分镜。'
      ],
      href: '',
      linkLabel: ''
    }
  ];
  G.workSlots = workSlots;

  function createPalaceLantern(size, options) {
    const opts = options || {};
    const group = new THREE.Group();
    const palette = opts.color || 0xd8bd84;
    const s = size || 1;
    const profile = [
      new THREE.Vector2(0.02, -0.94),
      new THREE.Vector2(0.09, -0.94),
      new THREE.Vector2(0.28, -0.82),
      new THREE.Vector2(0.52, -0.48),
      new THREE.Vector2(0.66, -0.12),
      new THREE.Vector2(0.62, 0.23),
      new THREE.Vector2(0.5, 0.56),
      new THREE.Vector2(0.3, 0.8),
      new THREE.Vector2(0.08, 0.9),
      new THREE.Vector2(0.02, 0.9)
    ].map((point) => point.multiplyScalar(s));

    const bodyMaterial = new THREE.MeshBasicMaterial({
      color: palette,
      transparent: true,
      opacity: 0.84,
      side: THREE.DoubleSide
    });
    const body = new THREE.Mesh(new THREE.LatheGeometry(profile, 28), bodyMaterial);
    group.add(body);

    // 12 条纵向肋线合并为 1 条 LineSegments：同属这个 group、共用同一材质，
    // 灯的旋转/位移照常作用于整条线。顶点与原来 12 条 Line 完全一致（折线拆成线段对），
    // 视觉不变，但每盏灯从 12 个 draw call 降到 1 个。
    const ribMaterial = new THREE.LineBasicMaterial({
      color: 0x6d5130,
      transparent: true,
      opacity: 0.34,
      depthWrite: false
    });
    const ribPositions = [];
    for (let i = 0; i < 12; i += 1) {
      const angle = (i / 12) * Math.PI * 2;
      const points = [];
      for (let j = 2; j < profile.length - 1; j += 1) {
        const point = profile[j];
        points.push(new THREE.Vector3(Math.cos(angle) * point.x, point.y, Math.sin(angle) * point.x));
      }
      for (let k = 0; k < points.length - 1; k += 1) {
        ribPositions.push(
          points[k].x, points[k].y, points[k].z,
          points[k + 1].x, points[k + 1].y, points[k + 1].z
        );
      }
    }
    const ribGeometry = new THREE.BufferGeometry();
    ribGeometry.setAttribute('position', new THREE.Float32BufferAttribute(ribPositions, 3));
    group.add(new THREE.LineSegments(ribGeometry, ribMaterial));

    // 装饰网格（4 环 + 上下盖 + 顶钮 + 绳 + 穗）先在临时容器构建，随后合并成 1 个
    // 带索引 Mesh：它们都会被 applyLineArt 统一成黑色填充面，合并后遮挡关系不变。
    // 保留索引很关键——EdgesGeometry 依赖索引才能正确生成各部件的轮廓边线。
    const decor = new THREE.Group();
    for (let i = 0; i < 4; i += 1) {
      const y = [-0.52, -0.06, 0.42, 0.76][i] * s;
      const radius = [0.48, 0.63, 0.55, 0.3][i] * s;
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(radius, 0.014 * s, 5, 26),
        G.standard(0x5f4529, { roughness: 0.68 })
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = y;
      decor.add(ring);
    }

    const capMaterial = G.standard(0x1d1914, { roughness: 0.72 });
    const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.22 * s, 0.18 * s, 0.16 * s, 10), capMaterial);
    topCap.position.y = 0.96 * s;
    decor.add(topCap);
    const topKnob = new THREE.Mesh(new THREE.SphereGeometry(0.09 * s, 10, 8), G.standard(0x8d7149, { roughness: 0.45, metalness: 0.35 }));
    topKnob.position.y = 1.08 * s;
    decor.add(topKnob);
    const bottomCap = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * s, 0.21 * s, 0.16 * s, 10), capMaterial);
    bottomCap.position.y = -1.02 * s;
    decor.add(bottomCap);

    const cord = G.addCylinder(decor, 0.01 * s, 0.01 * s, 0.45 * s, 0x5e3e2b, 0, -1.29 * s, 0, 5);
    cord.material = G.standard(0x6f3b27, { roughness: 0.65 });
    const tassel = G.addCylinder(decor, 0.015 * s, 0.07 * s, 0.5 * s, 0x8f4533, 0, -1.65 * s, 0, 7);
    tassel.material = G.standard(0x894330, { roughness: 0.76 });

    // 把 decor 的所有网格压进一个带索引的几何：顶点烘焙各部件局部变换，索引整体偏移。
    decor.updateMatrixWorld(true);
    const decPos = [];
    const decIdx = [];
    const tmpV = new THREE.Vector3();
    decor.children.slice().forEach((mesh) => {
      if (!mesh.isMesh) return;
      const pa = mesh.geometry.getAttribute('position');
      const ix = mesh.geometry.getIndex();
      mesh.updateMatrix();
      const base = decPos.length / 3;
      for (let k = 0; k < pa.count; k += 1) {
        tmpV.fromBufferAttribute(pa, k).applyMatrix4(mesh.matrix);
        decPos.push(tmpV.x, tmpV.y, tmpV.z);
      }
      if (ix) {
        for (let k = 0; k < ix.count; k += 1) decIdx.push(base + ix.getX(k));
      } else {
        for (let k = 0; k < pa.count; k += 1) decIdx.push(base + k);
      }
    });
    const decGeo = new THREE.BufferGeometry();
    decGeo.setAttribute('position', new THREE.Float32BufferAttribute(decPos, 3));
    decGeo.setIndex(decIdx);
    group.add(new THREE.Mesh(decGeo, capMaterial));

    const glow = G.makeGlow(4.1 * s, 0.23, 0xe6ce97);
    group.add(glow);

    const seal = new THREE.Mesh(
      new THREE.PlaneGeometry(0.8 * s, 0.8 * s),
      new THREE.MeshBasicMaterial({
        map: G.textTexture('灯', { width: 256, height: 256, fontSize: 164, color: '#4d2a20' }),
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide
      })
    );
    seal.position.set(0, 0.03 * s, 0.66 * s);
    group.add(seal);
    seal.material.map = G.textTexture(String.fromCharCode(28783), {
      width: 256,
      height: 256,
      fontSize: 164,
      color: '#f0e5ca'
    });
    seal.material.needsUpdate = true;
    const sealBack = seal.clone();
    sealBack.position.z = -0.66 * s;
    sealBack.rotation.y = Math.PI;
    group.add(sealBack);

    group.userData.body = body;
    group.userData.glow = glow;
    group.userData.baseOpacity = 0.84;
    return { group, body, glow, bodyMaterial };
  }

  function buildLanternSwarm(scene) {
    const root = new THREE.Group();
    root.position.set(0, 0, -150);
    root.userData.noBake = true;   // 灯阵整体旋转+材质脉冲，线不参与静态烘焙
    scene.add(root);

    const items = [];
    const interactive = [];
    const largeSpecs = [
      { radius: 8.8, y: 3.8, angle: 0.2, size: 1.32, speed: 0.105, color: 0xd8bd84 },
      { radius: 10.4, y: 6.1, angle: 1.9, size: 1.42, speed: 0.085, color: 0xd7b77d },
      { radius: 8.2, y: 8.2, angle: 3.55, size: 1.3, speed: 0.075, color: 0xe1c88f },
      { radius: 11.5, y: 5.25, angle: 5.2, size: 1.38, speed: 0.09, color: 0xd2ae76 }
    ];

    largeSpecs.forEach((spec, index) => {
      const lantern = createPalaceLantern(spec.size, { color: spec.color });
      lantern.group.userData.workIndex = index;
      lantern.body.userData.workIndex = index;
      const label = G.makeTextSprite(`宫灯 ${workSlots[index].no}`, {
        width: 680,
        height: 150,
        fontSize: 52,
        sub: workSlots[index].type || '作品位',
        subSize: 19,
        border: true,
        scale: 4.05,
        opacity: 0.78
      });
      label.position.y = -2.6;
      lantern.group.add(label);
      root.add(lantern.group);
      interactive.push(lantern.body);
      items.push({
        group: lantern.group,
        bodyMaterial: lantern.bodyMaterial,
        glow: lantern.glow,
        radius: spec.radius,
        y: spec.y,
        angle: spec.angle,
        speed: spec.speed,
        phase: index * 1.73,
        label,
        large: true
      });
    });

    for (let i = 0; i < 28; i += 1) {
      const y = 2.0 + (i % 13) * 0.68;
      const radius = 3.7 + (y / 10) * 7.4 + (i % 3) * 0.5;
      const size = 0.34 + (i % 4) * 0.055;
      const lantern = createPalaceLantern(size, { color: i % 5 === 0 ? 0xc49c65 : 0xd0b57d });
      root.add(lantern.group);
      items.push({
        group: lantern.group,
        bodyMaterial: lantern.bodyMaterial,
        glow: lantern.glow,
        radius,
        y,
        angle: (i / 28) * Math.PI * 2 + (i % 3) * 0.4,
        speed: 0.16 + (i % 5) * 0.018,
        phase: i * 0.91,
        large: false
      });
    }

    const spiralPoints = [];
    for (let i = 0; i <= 280; i += 1) {
      const t = i / 280;
      const angle = t * Math.PI * 12;
      const y = 1.4 + t * 10.1;
      const radius = 3.4 + t * 8.3;
      spiralPoints.push(new THREE.Vector3(Math.cos(angle) * radius, y, Math.sin(angle) * radius));
    }
    const spiral = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(spiralPoints),
      new THREE.LineBasicMaterial({ color: 0xd8c9a8, transparent: true, opacity: 0.07, depthWrite: false })
    );
    spiral.userData.preferDashed = true;
    root.add(spiral);

    const dustCount = 90;
    const dustGeometry = new THREE.BufferGeometry();
    const dustPositions = new Float32Array(dustCount * 3);
    for (let i = 0; i < dustCount; i += 1) {
      const angle = Math.random() * Math.PI * 2;
      const radius = 2.5 + Math.random() * 12;
      dustPositions[i * 3] = Math.cos(angle) * radius;
      dustPositions[i * 3 + 1] = 1.5 + Math.random() * 10;
      dustPositions[i * 3 + 2] = Math.sin(angle) * radius;
    }
    dustGeometry.setAttribute('position', new THREE.BufferAttribute(dustPositions, 3));
    const dustMaterial = new THREE.PointsMaterial({
      color: 0xe6d6b2,
      size: 0.08,
      transparent: true,
      opacity: 0.36,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      map: G.radialTexture()
    });
    const dust = new THREE.Points(dustGeometry, dustMaterial);
    root.add(dust);

    function update(time, dt) {
      items.forEach((item) => {
        item.angle += item.speed * dt;
        const bob = Math.sin(time * 0.7 + item.phase) * (item.large ? 0.26 : 0.18);
        item.group.position.set(
          Math.cos(item.angle) * item.radius,
          item.y + bob,
          Math.sin(item.angle) * item.radius
        );
        item.group.rotation.y = -item.angle + Math.sin(time * 0.22 + item.phase) * 0.3;
        item.group.rotation.z = Math.sin(time * 0.55 + item.phase) * 0.035;
        item.glow.material.opacity = (item.large ? 0.23 : 0.15) + Math.sin(time * 0.9 + item.phase) * 0.025;
        item.bodyMaterial.opacity = 0.8 + Math.sin(time * 0.7 + item.phase) * 0.025;
      });
      dust.rotation.y = time * 0.025;
      dust.material.opacity = 0.28 + Math.sin(time * 0.5) * 0.055;
    }

    return { root, items, interactive, update };
  }

  G.createPalaceLantern = createPalaceLantern;
  G.buildLanternSwarm = buildLanternSwarm;
})();
