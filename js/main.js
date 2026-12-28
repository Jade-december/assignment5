(async function () {
  'use strict';

  const canvas = document.getElementById('gardenCanvas');
  const loader = document.getElementById('loader');
  const skipHint = document.getElementById('skipHint');
  let skipRequested = false;
  // 加载月面动画 1 秒后显示跳过提示，点击任意处复用 requestSkip
  window.addEventListener('pointerdown', () => requestSkip(), { capture: true });
  window.addEventListener('keydown', (event) => {
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      requestSkip();
    }
  }, { capture: true });
  setTimeout(() => {
    if (skipHint && !loader.classList.contains('is-hidden') && !loader.classList.contains('is-revealing')) {
      skipHint.hidden = false;
    }
  }, 1000);
  const loadStatus = document.getElementById('loadStatus');
  const pageProgress = document.getElementById('pageProgress');
  const chapterNo = document.getElementById('chapterNo');
  const chapterName = document.getElementById('chapterName');
  const hudMoonPhase = document.getElementById('hudMoonPhase');
  const hudMoonName = document.getElementById('hudMoonName');
  const hudMoonCanvas = document.getElementById('hudMoonCanvas');
  const sceneIntro = document.getElementById('sceneIntro');
  const introNo = document.getElementById('introNo');
  const introName = document.getElementById('introName');
  const introEn = document.getElementById('introEn');
  const promptMain = document.getElementById('promptMain');
  const promptSub = document.getElementById('promptSub');
  const enterButton = document.getElementById('enterButton');
  const backButton = document.getElementById('backButton');
  const lanternShortcuts = document.getElementById('lanternShortcuts');
  const workOverlay = document.getElementById('workOverlay');
  const workShade = document.getElementById('workShade');
  const workNo = document.getElementById('workNo');
  const workTitle = document.getElementById('workTitle');
  const workType = document.getElementById('workType');
  const workRole = document.getElementById('workRole');
  const workYear = document.getElementById('workYear');
  const workDesc = document.getElementById('workDesc');
  const workLink = document.getElementById('workLink');
  const nextWork = document.getElementById('nextWork');
  const prevWork = document.getElementById('prevWork');
  const soundToggle = document.getElementById('soundToggle');

  const supportsWebGL = (() => {
    try {
      const testCanvas = document.createElement('canvas');
      return !!(window.WebGLRenderingContext && (testCanvas.getContext('webgl') || testCanvas.getContext('experimental-webgl')));
    } catch (_) {
      return false;
    }
  })();

  if (!supportsWebGL || !window.THREE) {
    loadStatus.textContent = '此浏览器未能开启三维场景';
    return;
  }

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, window.innerWidth < 720 ? 1.25 : 1.55));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.outputEncoding = THREE.sRGBEncoding;
  if ('outputColorSpace' in renderer) renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x030303);
  // 雾推远：避免中景（8-32m）的线被提前吃进黑底，回廊中段不再糊成一片。
  scene.fog = new THREE.Fog(0x030303, 60, 260);

  const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));
  const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 420);
  // 按帧分片构建几何：分片期间 loader 保持遮挡，geometryReady 全部完成后才揭开。
  const world = await window.Garden.buildWorld(scene);
  await nextFrame();
  const lanternSwarm = window.Garden.buildLanternSwarm(scene);
  await nextFrame();
  window.Garden.applyLineArt(scene);
  await nextFrame();
  // 静态线烘焙：线稿材质替换完成后执行，把上百条 Line 合并为实线/虚线两个大批次。
  // 动态线（挂轴顶点、灯阵旋转、门扇、月亮组、focal 环）由各自 userData.noBake 排除。
  const baked = window.Garden.bakeStaticGeometry(scene);
  await nextFrame();
  // 距离分级：合并线走顶点色 LUT（baked.update），剩余动态线仍走材质 opacity（depthSystem）。
  world.registerDepthLines();

  // 调试句柄：仅在 URL 带 ?debug 时暴露，正常访问不产生任何对象与副作用。
  if (new URLSearchParams(location.search).has('debug')) {
    window.__gardenDebug = { renderer, scene, camera, baked, lanternSwarm, world };
  }

  // 灯阵唯一最亮物：一盏独立于宫灯群的主灯光晕（不会被 lanternSwarm.update 覆盖）。
  const lanternHero = window.Garden.makeGlow(7.5, 0.32, window.Garden.COLORS.cream);
  lanternHero.position.set(0, 5.2, -150);
  lanternHero.userData.keepInLineArt = true;
  scene.add(lanternHero);
  world.depthSystem.registerFocal(lanternHero, 'lantern', 1.08);

  // ===== 房间隔离：三个门后房间互不相通 =====
  // 静态几何已 bake 成全局批次（实线/虚线/填充），无法按房间开关；改用一对世界 z
  // 裁剪平面按房间切段：只保留本房间 z 范围内的静态线稿，相邻房间被裁掉。
  // 动态对象（shader 水面 / sprite 月亮光晕 / noBake 卷轴线）不吃裁剪，用 visible 兜底。
  renderer.localClippingEnabled = true;
  const clipNear = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);   // 保留 z >= -constant
  const clipFar = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);   // 保留 z <= constant
  const roomPlanes = [clipNear, clipFar];
  // 每房间的世界 z 可见区间：包住本房间机位与作品纸面，切掉前后相邻房间。
  const ROOM_CLIP = {
    lantern: [-174, -116],   // 相机 -123 / 亭子 -150 / 灯群 ±12
    pond: [-244, -190],      // 相机 -196 / 水面 -218±15；月亮 -266 在范围外
    gallery: [-322, -242]    // 相机 -247 / 长廊 -245..-318
  };
  // 会吃到裁剪平面的材质：bake 的实线、虚线、填充批次。
  const clipMaterials = baked.batches.map((b) => b.mesh.material);
  if (baked.fillBatch) clipMaterials.push(baked.fillBatch.material);
  let lastClipRoom = undefined;
  function applyRoomIsolation(room) {
    if (room === lastClipRoom) return;
    lastClipRoom = room;
    const planes = room && ROOM_CLIP[room] ? roomPlanes : null;
    if (planes) {
      clipNear.constant = -ROOM_CLIP[room][0];
      clipFar.constant = ROOM_CLIP[room][1];
    }
    clipMaterials.forEach((m) => {
      if (m.clippingPlanes !== planes) {
        m.clippingPlanes = planes;
        m.needsUpdate = true;
      }
    });
    // 动态对象按房间开关：房间内只留本房间的，走廊/入园则全部恢复。
    const inRoom = !!room;
    document.body.classList.toggle('in-room', inRoom);
    // 房间内隐藏静态线批次：全局园林的竹/塔/栏杆/地面线会串进房间 z 段，
    // 隐藏后四周纯黑；三个房间的核心物品都是动态对象（宫灯/月影/卷轴/月亮），不受影响。
    baked.batches.forEach((b) => { if (b) b.mesh.visible = !inRoom; });
    if (baked.fillBatch) baked.fillBatch.visible = !inRoom;
    // 大线框月球：月池已改用 pond.group 里的小月亮，房间内一律隐藏大月球避免占满视线。
    world.moon.group.visible = !inRoom;
    lanternSwarm.root.visible = !inRoom || room === 'lantern';
    lanternHero.visible = !inRoom || room === 'lantern';              // 灯阵主光晕不串进别的房间
    world.pavilion.group.visible = !inRoom || room === 'lantern';     // 亭心宝珠/光晕
    world.gallery.group.visible = !inRoom || room === 'gallery';      // 卷轴/尽头光晕
    world.corridor.group.visible = !inRoom;                           // 廊顶吊灯/月洞门光
  }

  // ===== 宫灯作品纸面：相机前方展开的半透明米白 plane（带轻微纸纹） =====
  // 作为相机子物体 → 天然正对相机、投影为轴对齐矩形，HTML 覆盖层可精确贴合；
  // 相机前推时背景园林产生视差、纸面悬于眼前，营造"在空间里展开"。
  function makePaperTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#f4ecd8';
    ctx.fillRect(0, 0, 256, 256);
    // 细微纤维噪点
    const img = ctx.getImageData(0, 0, 256, 256);
    for (let i = 0; i < img.data.length; i += 4) {
      const n = (Math.random() - 0.5) * 12;
      img.data[i] = Math.min(255, img.data[i] + n);
      img.data[i + 1] = Math.min(255, img.data[i + 1] + n);
      img.data[i + 2] = Math.min(255, img.data[i + 2] + n * 0.7);
    }
    ctx.putImageData(img, 0, 0);
    ctx.strokeStyle = 'rgba(120,96,54,0.05)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 26; i += 1) {
      const y = (i / 26) * 256 + Math.random() * 4;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(256, y + (Math.random() - 0.5) * 3);
      ctx.stroke();
    }
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.minFilter = THREE.LinearFilter;
    if ('colorSpace' in tex) tex.colorSpace = THREE.SRGBColorSpace;
    else tex.encoding = THREE.sRGBEncoding;
    return tex;
  }
  const PAPER_DIST = 7.2;
  const paperMat = new THREE.MeshBasicMaterial({
    map: makePaperTexture(),
    color: 0xffffff,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
    fog: false
  });
  const workPaper = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), paperMat);
  workPaper.position.set(0, -0.12, -PAPER_DIST);
  workPaper.renderOrder = 14;
  workPaper.visible = false;
  workPaper.userData.noDepthFade = true;
  camera.add(workPaper);
  // 纸面四角（局部坐标，随 scale 缩放），用于投影到屏幕定位 HTML 覆盖层。
  const paperCorners = [
    new THREE.Vector3(-0.5, -0.5, 0), new THREE.Vector3(0.5, -0.5, 0),
    new THREE.Vector3(0.5, 0.5, 0), new THREE.Vector3(-0.5, 0.5, 0)
  ];

  // ===== 前景剪影层：贴画面边缘的细"画框"，随视口比例自适应 =====
  // 作为相机子对象随视角移动；位置/尺寸按当前 FOV 与宽高比重算，
  // 避免宽屏下固定坐标变成贯穿画面的粗黑条、把主景切成三段。
  const silhouetteMat = new THREE.MeshBasicMaterial({
    color: 0x020202, transparent: false, side: THREE.DoubleSide, depthWrite: true, fog: false
  });
  function addSilhouette() {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), silhouetteMat);
    m.renderOrder = 20;
    m.userData.noDepthFade = true;
    camera.add(m);
    return m;
  }
  const sil = {
    left: addSilhouette(), right: addSilhouette(),
    top: addSilhouette(), branch: addSilhouette()
  };
  function layoutSilhouettes() {
    const fov = camera.fov * Math.PI / 180;
    const halfAt = (z) => {
      const h = Math.abs(z) * Math.tan(fov / 2);
      return { h, w: h * camera.aspect };
    };
    // 左右柱角：贴边细条，各占画面宽约 5%，贯穿全高
    {
      const z = -2.2, { h, w } = halfAt(z);
      const barW = w * 0.05;
      const barH = h * 2.4;
      sil.left.position.set(-(w - barW * 0.3), 0, z);
      sil.left.scale.set(barW, barH, 1);
      sil.right.position.set(w - barW * 0.3, 0, z);
      sil.right.scale.set(barW, barH, 1);
    }
    // 顶部横梁：贴顶细边，占画面高约 3%
    {
      const z = -2.4, { h, w } = halfAt(z);
      const barH = h * 0.03;
      sil.top.position.set(0, h - barH * 0.3, z);
      sil.top.scale.set(w * 2.4, barH, 1);
    }
    // 左上松枝：一小段斜置细条，落在边缘、不切主景
    {
      const z = -2.0, { h, w } = halfAt(z);
      sil.branch.position.set(-(w - w * 0.09), h * 0.66, z);
      sil.branch.scale.set(w * 0.17, h * 0.014, 1);
      sil.branch.rotation.z = -0.3;
    }
  }
  // 相机必须在场景图中，其子对象（剪影）才会被渲染；此时 applyLineArt 已跑完，不影响线稿。
  scene.add(camera);

  const ambient = new THREE.AmbientLight(0xcbbd9f, 0.65);
  scene.add(ambient);
  const hemi = new THREE.HemisphereLight(0xe5d8bb, 0x090807, 0.72);
  scene.add(hemi);
  const keyLight = new THREE.DirectionalLight(0xf0e5ca, 1.45);
  keyLight.position.set(9, 24, 22);
  scene.add(keyLight);
  const gateLight = new THREE.PointLight(0xe4bd79, 1.8, 36, 2);
  gateLight.position.set(0, 5.4, 21);
  scene.add(gateLight);
  const pavilionLight = new THREE.PointLight(0xd8b171, 2.3, 42, 2);
  pavilionLight.position.set(0, 8.3, -150);
  scene.add(pavilionLight);
  const pondLight = new THREE.PointLight(0xaeb7a7, 1.05, 42, 2);
  pondLight.position.set(0, 4, -218);
  scene.add(pondLight);
  // 转场用的灯光基准值：月蚀阶段压暗成剪影，推镜时恢复。
  const sceneLights = [ambient, hemi, keyLight, gateLight, pavilionLight, pondLight];
  const lightBase = sceneLights.map((light) => light.intensity);

  // 走廊行程只到月洞门为止；灯阵/月池/挂轴廊已移到门后，用独立机位进入。
  const cameraKeys = [
    { p: 0.00, pos: [0, 3.6, 44], look: [0, 5.8, 18] },
    { p: 0.10, pos: [0, 2.55, 11], look: [0, 2.7, -16] },
    { p: 0.45, pos: [0, 2.32, -40], look: [0, 2.7, -74] },
    { p: 0.74, pos: [0, 2.4, -62], look: [0, 3.0, -84] },
    { p: 1.00, pos: [0, 2.5, -74], look: [0, 3.6, -90] }
  ].map((key) => ({
    p: key.p,
    pos: new THREE.Vector3().fromArray(key.pos),
    look: new THREE.Vector3().fromArray(key.look)
  }));
  camera.position.copy(cameraKeys[0].pos);
  camera.lookAt(cameraKeys[0].look);

  // 门后房间的固定机位：点门后硬切过去，不再沿走廊飞到尽头。
  const roomCameras = {
    lantern: { pos: new THREE.Vector3(0, 2.9, -123), look: new THREE.Vector3(0, 6.1, -150) },
    gallery: { pos: new THREE.Vector3(0, 3.5, -247), look: new THREE.Vector3(0, 5.2, -292) }
  };

  const sceneInfo = {
    entry: { no: '01', name: '入园', en: 'THE GARDEN GATE', nav: 0.0 },
    corridor: { no: '02', name: '回廊', en: 'THE COVERED WALK', nav: 0.34 },
    gallery: { no: '03', name: '挂轴廊', en: 'THE SCROLL HALL', nav: 0.69 },
    lantern: { no: '04', name: '灯阵', en: 'WORKS IN ORBIT', nav: 0.93 },
    pond: { no: '05', name: '月池', en: 'THE MOON POND', nav: 1.0 }
  };

  const navButtons = Array.from(document.querySelectorAll('[data-scene-nav]'));
  const sceneMenuToggle = document.getElementById('sceneMenuToggle');
  const sceneMenuScrim = document.getElementById('sceneMenuScrim');
  const chapterRail = document.getElementById('chapterRail');
  const smtCurrent = document.getElementById('smtCurrent');
  // 触摸设备用 pointer:coarse 判断：提示文案改为手势描述，不显示键鼠操作。
  // 动态读取，兼顾真机与运行中切换输入方式（如外接鼠标）。
  const isCoarse = () => !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  const shortcutButtons = Array.from(document.querySelectorAll('[data-work]'));
  const closeWorkButtons = Array.from(document.querySelectorAll('[data-close-work]'));

  const state = {
    progress: 0,
    targetProgress: 0,
    ready: false,
    introActive: false,
    firstFrameDone: false,
    currentScene: '',
    entered: false,
    keys: new Set(),
    lateral: 0,
    lateralTarget: 0,
    yawOffset: 0,
    pitchOffset: 0,
    lookHeld: false,
    lookHoldArmed: false,
    lookDragging: false,
    lookTimer: 0,
    doorAngle: 0,
    doorTarget: 0,
    room: '',
    returnProgress: 0.4,
    cameraSnap: false,
    currentWork: 0,
    // 宫灯作品：空间内展开的米白纸面 + HTML 投影覆盖层
    workOpen: false,
    workAnim: 0,                       // 0=收起 1=完全展开（纸面缩放/相机前推共用）
    workPaperPos: new THREE.Vector3(), // 打开瞬间算出的纸面世界锚点
    workSavedPos: null,                // 打开前的相机位置/朝向，关闭后精确复位
    workSavedYaw: 0,
    workSavedPitch: 0,
    paperW: 6.4,
    paperH: 4.3,
    mouseX: 0,
    mouseY: 0,
    pointerX: 0,
    pointerY: 0,
    pointerDownX: 0,
    pointerDownY: 0,
    pointerDownTime: 0,
    dragStartX: 0,
    dragStartY: 0,
    dragStartYaw: 0,
    dragStartPitch: 0,
    lastHoverCheck: 0,
    introTimer: 0,
    // 走路惯性：速度驱动，起stop有明显加减速
    walkVel: 0,          // 前进速度 progress/s
    strafeVel: 0,        // 横移速度 m/s
    idleTime: 0,         // 静止累计秒数（呼吸用）
    // 自动瞥视 + 呼吸
    glance: {
      active: false, aborting: false, key: '', t: 0,
      yaw: 0, pitch: 0, yawAmp: 0, pitchAmp: 0,
      cooldown: 0, seen: new Set()
    }
  };

  // 走路加减速 / 惯性系数
  const WALK_SPEED = 0.043;       // 前进最高速 progress/s（≈5m/s）
  const WALK_ACCEL_TAU = 0.085;   // ease-out 加速时间常数（约 0.25s 达 95%）
  const WALK_GLIDE_TAU = 0.07;    // 松手惯性衰减（满速滑行 ≈0.35m）
  const LAT_SPEED = 2.4;          // 横移最高速 m/s（前进的一半）
  const GLANCE_IN = 0.9;          // 瞥视转向缓动 0.9s
  const GLANCE_HOLD = 0.35;
  const GLANCE_OUT = 1.2;         // 缓慢回正
  const GLANCE_COOLDOWN = 3.2;
  const BREATH_YAW = (0.6 * Math.PI) / 180;    // 0.6°
  const BREATH_PITCH = (0.3 * Math.PI) / 180;  // 0.3°
  const tmpVec = new THREE.Vector3();

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const moveKeys = new Set(['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright']);

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function lateralLimit(progress) {
    if (progress < 0.12) return 4.2;
    if (progress < 0.58) return 3.7;
    if (progress < 0.84) return 8.5;
    return 9.5;
  }

  function resetView() {
    state.lateralTarget = 0;
    state.yawOffset = 0;
    state.pitchOffset = 0;
  }

  function sceneFromProgress(progress) {
    if (progress < 0.12) return 'entry';
    return 'corridor';
  }

  // 当前场景：进了门后的房间时以房间为准，否则按走廊进度。
  function currentSceneKey() {
    return state.room || sceneFromProgress(state.progress);
  }

  function smoothstep(value) {
    const t = Math.max(0, Math.min(1, value));
    return t * t * (3 - 2 * t);
  }

  // ===== 自动瞥视 + 呼吸：给匀速平移加上"注意力" =====
  // 每个场景 1~2 个注视目标。基于对象取世界坐标，随场景几何即时更新。
  // 走到目标近处（默认 6m；固定机位房间按其可达距离放宽）且未拖动时，
  // 用 0.9s 缓动把视线转向目标的 30% 幅度，短暂停留后缓慢回正。
  function glanceTargets() {
    const gateRing = world.gate.doorRings && world.gate.doorRings[0];
    return {
      entry: [{ obj: gateRing, radius: 6 }],
      corridor: [{ obj: world.corridor.moonGapGlow, radius: 30 }],
      lantern: [{ obj: lanternHero, radius: 30 }],
      gallery: [{ obj: world.gallery.centralScroll, radius: 55 }]
    };
  }

  function shortestAngle(a) {
    while (a > Math.PI) a -= Math.PI * 2;
    while (a < -Math.PI) a += Math.PI * 2;
    return a;
  }

  // 返回要叠加到相机上的 yaw/pitch 偏移（弧度）。
  function updateAttention(dt, time, baseYaw, basePitch) {
    const g = state.glance;
    const dragging = state.lookHeld && (state.lookDragging || state.lookHoldArmed);

    // 用户一旦拖动立刻中止瞥视，并快速把已累积的偏移淡出。
    if (dragging && g.active) {
      g.active = false;
      g.aborting = true;
      g.seen.add(g.key);
    }

    if (g.active) {
      g.t += dt;
      let k = 0;
      if (g.t < GLANCE_IN) {
        k = 1 - Math.pow(1 - g.t / GLANCE_IN, 3); // ease-out 转向
      } else if (g.t < GLANCE_IN + GLANCE_HOLD) {
        k = 1;
      } else {
        const u = Math.min(1, (g.t - GLANCE_IN - GLANCE_HOLD) / GLANCE_OUT);
        k = 1 - smoothstep(u); // 缓慢回正
        if (u >= 1) {
          g.active = false;
          g.seen.add(g.key);
          g.cooldown = GLANCE_COOLDOWN;
          k = 0;
        }
      }
      g.yaw = g.yawAmp * k;
      g.pitch = g.pitchAmp * k;
    } else if (g.aborting) {
      g.yaw *= Math.exp(-dt / 0.08);
      g.pitch *= Math.exp(-dt / 0.08);
      if (Math.abs(g.yaw) < 0.0002 && Math.abs(g.pitch) < 0.0002) {
        g.yaw = 0;
        g.pitch = 0;
        g.aborting = false;
        g.cooldown = GLANCE_COOLDOWN;
      }
    } else {
      g.yaw = 0;
      g.pitch = 0;
    }

    if (g.cooldown > 0) g.cooldown -= dt;

    const sceneKey = currentSceneKey();
    if (!g.active && !g.aborting && !dragging && g.cooldown <= 0 && state.ready && state.entered && !state.introCamera) {
      const list = glanceTargets()[sceneKey];
      if (list) {
        for (const t of list) {
          if (!t.obj) continue;
          if (g.seen.has(sceneKey)) break;
          t.obj.getWorldPosition(tmpVec);
          const dist = tmpVec.distanceTo(camera.position);
          if (dist > t.radius) continue;
          // 从当前实际朝向到目标方向，只取 30% 幅度。
          const dir = tmpVec.clone().sub(camera.position).normalize();
          const targetYaw = Math.atan2(-dir.x, -dir.z);
          const targetPitch = Math.asin(Math.max(-1, Math.min(1, dir.y)));
          const currentYaw = baseYaw + state.yawOffset;
          const currentPitch = basePitch + state.pitchOffset;
          g.key = sceneKey;
          g.yawAmp = shortestAngle(targetYaw - currentYaw) * 0.3;
          g.pitchAmp = (targetPitch - currentPitch) * 0.3;
          g.t = 0;
          g.active = true;
          g.yaw = 0;
          g.pitch = 0;
          break;
        }
      }
    }

    // 呼吸：静止（无移动/拖动/瞥视）超过 2 秒后，幅度极小的缓慢漂移。
    const moving = Math.abs(state.walkVel) > 0.0001 || Math.abs(state.strafeVel) > 0.01 ||
      state.keys.size > 0 || dragging || g.active;
    if (moving) state.idleTime = 0;
    else state.idleTime += dt;
    let breathYaw = 0;
    let breathPitch = 0;
    if (state.idleTime > 2) {
      const ramp = Math.min(1, (state.idleTime - 2) / 1.5);
      breathYaw = Math.sin(time * 0.15) * BREATH_YAW * ramp;
      breathPitch = Math.sin(time * 0.11) * BREATH_PITCH * ramp;
    }

    return { yaw: g.yaw + breathYaw, pitch: g.pitch + breathPitch };
  }

  function sampleCamera(progress) {
    let left = cameraKeys[0];
    let right = cameraKeys[cameraKeys.length - 1];
    for (let i = 0; i < cameraKeys.length - 1; i += 1) {
      if (progress >= cameraKeys[i].p && progress <= cameraKeys[i + 1].p) {
        left = cameraKeys[i];
        right = cameraKeys[i + 1];
        break;
      }
    }
    const range = right.p - left.p || 1;
    const t = smoothstep((progress - left.p) / range);
    return {
      pos: left.pos.clone().lerp(right.pos, t),
      look: left.look.clone().lerp(right.look, t)
    };
  }

  function showIntro(key, force) {
    const info = sceneInfo[key];
    if (!info) return;
    if (!force && key === state.currentScene) return;
    introNo.textContent = info.no;
    introName.textContent = info.name;
    introEn.textContent = info.en;
    sceneIntro.classList.add('is-visible');
    clearTimeout(state.introTimer);
    state.introTimer = setTimeout(() => sceneIntro.classList.remove('is-visible'), 1550);
  }

  function setSceneMenu(open) {
    if (!sceneMenuToggle || !chapterRail) return;
    chapterRail.classList.toggle('is-open', open);
    if (sceneMenuScrim) sceneMenuScrim.classList.toggle('is-open', open);
    sceneMenuToggle.setAttribute('aria-expanded', String(open));
  }

  function updateSceneUI(key, forceIntro) {
    const info = sceneInfo[key];
    if (!info) return;
    const sceneChanged = key !== state.currentScene;
    state.currentScene = key;
    // 进入新场景时重置瞥视记录，允许在新焦点处重新"看一眼"。
    if (sceneChanged) {
      state.glance.seen.clear();
      state.glance.active = false;
      state.glance.aborting = false;
      state.glance.yaw = 0;
      state.glance.pitch = 0;
      state.glance.cooldown = 0.5;
    }
    chapterNo.textContent = info.no;
    chapterName.textContent = info.name.slice(0, 1);
    navButtons.forEach((button) => button.classList.toggle('is-active', button.dataset.sceneNav === key));
    if (smtCurrent) {
      const cnNum = ['一', '二', '三', '四', '五'][Object.keys(sceneInfo).indexOf(key)] || '一';
      smtCurrent.textContent = `${cnNum} · ${info.name}`;
    }
    setSceneMenu(false);
    document.body.dataset.scene = key;

    // 环境音随场景交叉淡入淡出（未开启时静默无副作用）。
    if (window.GardenAudio) window.GardenAudio.setScene(key);

    if (isCoarse()) {
      // 触摸设备：底部说明只留两条——主动作 + 手势；不出现 WASD / 方向键 / R 键。
      promptMain.textContent = key === 'entry'
        ? (state.entered ? '上滑，继续入园' : '点门入园')
        : key === 'corridor' ? '点两侧门进入'
        : key === 'lantern' ? '点宫灯，看作品'
        : key === 'pond' ? '点水面月影' : '挂轴廊';
      promptSub.textContent = '按住拖动环视 · 上滑前进';
    } else if (key === 'entry') {
      promptMain.textContent = state.entered ? '回廊在前，继续移步' : '点击朱门，推门入园';
      promptSub.textContent = state.entered ? 'W A S D / 方向键移步 · 按住画面环视' : 'CLICK THE GATE / W 或 ↑ 亦可开门';
    } else if (key === 'corridor') {
      promptMain.textContent = '沿长廊前行，点击两侧门进入';
      promptSub.textContent = '挂轴廊门在左 · 灯阵门在右 · 月池门在左';
    } else if (key === 'lantern') {
      promptMain.textContent = '点击任意宫灯，打开作品位';
      promptSub.textContent = '按住画面环视灯阵 · 右下编号可直达';
    } else if (key === 'pond') {
      promptMain.textContent = '点击水面月影，入水联系';
      promptSub.textContent = '长按画面可环视月池 · R 键回正视角';
    } else {
      promptMain.textContent = '挂轴廊 · 风入长卷';
      promptSub.textContent = '长按画面环视卷轴 · 待后续填充作品';
    }

    enterButton.hidden = !(key === 'entry' && !state.entered);
    backButton.hidden = !(state.entered && (key === 'lantern' || key === 'pond' || key === 'gallery'));
    lanternShortcuts.classList.toggle('is-visible', key === 'lantern' && !state.workOpen);
    if (sceneChanged || forceIntro) showIntro(key, forceIntro);
  }

  // ===== 右上角月相 HUD：走动距离 / 场景序号 → 照明度 0~100% =====
  // 0 = 新月（朔，全暗）→ 100% = 望月（全亮），中间按八相前五相插值。
  // 走廊段按走动进度连续推进；门后三个房间按场景序号固定档位，保证入园→月池明显走向望月。
  const roomIllum = { gallery: 0.72, lantern: 0.93, pond: 1.0 };
  let lastMoonRatio = -1;
  function moonIllumination() {
    if (state.room && roomIllum[state.room] != null) return roomIllum[state.room];
    // 走廊 / 入园：progress 0→1 映射到照明度 0.04→0.66
    return 0.04 + Math.max(0, Math.min(1, state.progress)) * 0.62;
  }
  function updateMoonHud() {
    // 转场期间主月亮由月蚀时间线独占，HUD 不接管，避免清掉蚀口重绘。
    if (!state.ready || !window.MoonPhase) return;
    const ratio = moonIllumination();
    // 节流：照明度变化小于 0.008 时跳过，避免每帧重绘缩略图。
    if (Math.abs(ratio - lastMoonRatio) < 0.008) return;
    lastMoonRatio = ratio;
    const info = window.MoonPhase.setIllumination(ratio, hudMoonCanvas);
    if (hudMoonPhase) hudMoonPhase.textContent = `月相 ${String(info.index).padStart(2, '0')} / 08`;
    if (hudMoonName) hudMoonName.textContent = info.name;
    if (hudMoonCanvas) hudMoonCanvas.setAttribute('aria-label', `当前月相：${info.name}，照明度 ${Math.round(ratio * 100)}%`);
  }

  function enterGarden(thenProgress) {
    if (!state.entered) {
      state.entered = true;
      state.doorTarget = 1;
      state.targetProgress = 0.055;
      enterButton.hidden = true;
      promptMain.textContent = isCoarse() ? '门已开，上滑继续入园' : '门已开，按 W 或 ↑ 沿着回廊向前';
      promptSub.textContent = isCoarse() ? '按住拖动环视 · 上滑前进' : 'WALK INTO THE GARDEN / 按住画面环视';
    }
    if (typeof thenProgress === 'number') {
      setTimeout(() => {
        state.targetProgress = thenProgress;
      }, state.entered ? 100 : 900);
    }
  }

  // Use the corridor's actual hit mesh, not the standalone pond's entrance.
  const rooms={};
  function makePortal(portal){
  const key=portal.target, theatre=key==='lantern', side=portal.side;
  const scroll=key==='gallery',home=scroll?.255:theatre?.355:.66;
  const roomTitle=scroll?'风入长卷':theatre?'灯阵':'月池';
  const panel = portal.mesh;
  const originalFill = panel.material;
  // One tile of paper fibres, sampled in door-local metres. No noise loops per pixel.
  function paperField(){
    let seed=73;
    const tile=new Uint8Array(256*256*4), field=new Float32Array(256*256);
    for(let n=4;n<=256;n*=2){
      const v=Float32Array.from({length:n*n},()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)-.5);
      const sample=(x,y)=>v[(y%n)*n+x%n];
      for(let y=0;y<256;y++)for(let x=0;x<256;x++){
        const u=x*n/256,w=y*n/256,i=Math.floor(u),j=Math.floor(w),a=smoothstep(u-i),b=smoothstep(w-j);
        field[y*256+x]+=((sample(i,j)*(1-a)+sample(i+1,j)*a)*(1-b)+(sample(i,j+1)*(1-a)+sample(i+1,j+1)*a)*b)*Math.pow(4/n,.56);
      }
    }
    field.forEach((f,i)=>{tile[4*i]=clamp(128+137*f,0,255);tile[4*i+3]=255;});
    const t=new THREE.DataTexture(tile,256,256,THREE.RGBAFormat);
    t.wrapS=t.wrapT=THREE.RepeatWrapping;t.magFilter=t.minFilter=THREE.LinearFilter;t.needsUpdate=true;return t;
  }
  const inkMap={value:paperField()},touch={value:new THREE.Vector2(.54,.18)};
  const inkGLSL=`
    uniform sampler2D paperField;
    uniform vec2 touchPoint;
    float bleed(vec2 p,float time){
      vec2 q=p-touchPoint;
      float fibre=texture2D(paperField,p*.89).r-.5;
      float bloom=texture2D(paperField,p*.29+.052*fibre).r-.5;
      float r=length(q*vec2(.97,.84));
      float edge=(.59*bloom+.18*fibre+.055*(texture2D(paperField,p*3.7).r-.5))*smoothstep(.0,.44,r);
      return time*4.16-.075-r-edge;
    }`;
  // Reuse the native static vertices near the doorway. Keep long wall/floor triangles
  // that cross the region even if all three vertices lie outside it.
  const nearHall=new THREE.Scene();nearHall.background=scene.background;nearHall.fog=scene.fog;
  function nearDoor(mesh,stride){
    const source=mesh.geometry, a=source.attributes.position.array,indices=[];
    for(let k=0;k<a.length;k+=stride*3){
      let minZ=Infinity,maxZ=-Infinity,minX=Infinity,maxX=-Infinity,minY=Infinity;
      for(let j=k;j<k+stride*3;j+=3){
        minX=Math.min(minX,a[j]);maxX=Math.max(maxX,a[j]);minY=Math.min(minY,a[j+1]);
        minZ=Math.min(minZ,a[j+2]);maxZ=Math.max(maxZ,a[j+2]);
      }
      if(maxX< -5||minX>5||minY>6||maxZ<portal.z-18||minZ>portal.z+18)continue;
      for(let j=0;j<stride;j++)indices.push(k/3+j);
    }
    const geo=new THREE.BufferGeometry();
    for(const [name,attribute] of Object.entries(source.attributes))geo.setAttribute(name,attribute);
    geo.setIndex(indices);
    const part=mesh.isLine?new THREE.LineSegments(geo,mesh.material):new THREE.Mesh(geo,mesh.material);
    part.frustumCulled=false;part.renderOrder=mesh.renderOrder;nearHall.add(part);
  }

  const lacquer = new THREE.ShaderMaterial({
    uniforms: {paperField:inkMap,touchPoint:touch, dye: { value: 0 }, opening: { value: 0 } },
    vertexShader: `varying vec3 local;
      void main(){local=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `${inkGLSL}
varying vec3 local;uniform float dye,opening;
      void main(){
        float u=local.z/2.2+.5,v=local.y/3.2+.5;
        float grain=u*148.+sin(v*4.+u*21.)*.38+sin(v*9.+u*32.)*.09;
        float wood=.78+.08*sin(grain*6.)+.07*sin(grain*1.7)+.05*cos(grain*15.);
        float seam=smoothstep(.46,.5,abs(fract(u*7.)-.5));
        vec3 stain=vec3(.205,.101,.112)*wood*(1.-.52*seam);
        float spill=exp(-7.*(1.-u))*(.2+.8*opening);
        stain+=vec3(.13,.25,.32)*spill+vec3(.025,.047,.065)*v;
        float d=bleed(local.zy,dye);
        float wet=smoothstep(-.10,.19,d);
        float tide=exp(-abs(d-.08)*12.)+.34*exp(-abs(d-.27)*20.);
        float fog=texture2D(paperField,local.zy*.52).r;
        vec3 ink=mix(vec3(.008),stain,wet);
        ink+=${theatre?'vec3(.43,.23,.12)':'vec3(.21,.31,.37)'}*tide*(.37+.84*fog);
        ink+=vec3(.11,.14,.18)*smoothstep(-.22,.05,d)*(1.-smoothstep(.12,.69,d))*fog;
        gl_FragColor=vec4(ink,1.);
      }`
  });
  const marks=[];
  portal.pivot.traverse(o=>{
    if(!o.isLine)return;
    o.material=o.material.clone();
    marks.push({mat:o.material,base:o.material.color.clone()});
  });
  const wash = {value:0};
  const baseFill=baked.fillBatch.material;
  const hallFill = baseFill.clone();
  hallFill.customProgramCacheKey=()=>key;

  hallFill.onBeforeCompile=shader=>{
    shader.uniforms.moonWash=wash;shader.uniforms.paperField=inkMap;shader.uniforms.touchPoint=touch;
    shader.vertexShader='varying vec3 hallPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n hallPoint=position;');
    shader.fragmentShader=inkGLSL+'varying vec3 hallPoint;uniform float moonWash;\n'+shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      if(moonWash>0.){
        vec3 p=hallPoint-vec3(${side*4.12},1.76,${portal.z}.0);
        float spill=exp(-.74*abs(p.z)-.59*abs(p.x)-.25*abs(p.y));
        float rim=abs(max(abs(p.z)-1.17,abs(p.y)-1.64));
        vec3 pigment=vec3(.012,.023,.048)*spill+vec3(.067,.025,.012)*exp(-rim*14.)*spill;
        if(spill>.016){
          float d=bleed(vec2(p.z,p.y-.04),moonWash)-.57*abs(p.x);
          float edge=exp(-abs(d-.08)*7.)+.28*exp(-abs(d-.32)*16.);
          float clouds=texture2D(paperField,p.zy*.38).r;
          diffuseColor.rgb+=pigment*smoothstep(-.14,.46,d)*(.52+clouds)+${theatre?'vec3(.19,.074,.035)':'vec3(.053,.098,.15)'}*edge*spill*clouds;
        }
      }`);
  };
  nearDoor(baked.fillBatch,3);nearHall.children[0].material=hallFill;
  baked.batches.forEach(b=>nearDoor(b.mesh,2));
  const amber=new THREE.Color(0xd8a06b);

  const leafScene=new THREE.Scene();
  leafScene.fog=scene.fog;
  const pivotHome=portal.pivot.parent;

  // 按需构建房间 iframe，并缓存复用：同一房间只付一次初始化代价，之后进出瞬开。
  function buildFrame(){
    if(roomCache[key])return roomCache[key];
    const room=document.getElementById('pondRoom');
    if(!room.open)room.inert=true;
    // Compile the door material before the visitor touches it.
    const preview=new THREE.Mesh(panel.geometry,lacquer);
    leafScene.add(preview);renderer.compile(leafScene,camera);leafScene.remove(preview);
    const frame=document.createElement('iframe');
    journal.prepare(frame,key);frame.dataset.room=key;frame.title=roomTitle;frame.inert=true;
    // 多个房间 iframe 共用一个 dialog，必须绝对定位重叠，否则会按文档流上下排开被裁掉。
    frame.style.cssText='position:absolute;inset:0;display:block;width:100%;height:100%;border:0;opacity:0;visibility:hidden;pointer-events:none';
    frame.pondReady=()=>{frame.loaded=true;clearTimeout(frame.__watch);};
    frame.leavePond=failed=>{
      frame.failed=true;clearTimeout(frame.__watch);
      if(roomCache[key]===frame)delete roomCache[key];
      frame.remove();
    };
    // 预建看门狗：房间脚本 30 秒内既不报错也不就绪，就记为失败并移除，让加载页不被它拖住，进入时再重建。
    frame.__watch=setTimeout(()=>{ if(!frame.loaded&&!frame.failed){ frame.failed=true; if(roomCache[key]===frame)delete roomCache[key]; frame.remove(); } },30000);
    frame.setAttribute('srcdoc',scroll?room.dataset.scroll:theatre?room.dataset.theatre:room.dataset.page);
    room.appendChild(frame);
    roomCache[key]=frame;
    return frame;
  }

  let openPending = false;
  // 房间没就绪时绝不把空房间切给访客：先在回廊原地等它（必要时重建一次），就绪后再真正开门。
  function openPond(point) {
    if(point){const local=panel.worldToLocal(point.clone());touch.value.set(local.z,local.y);}
    else touch.value.set(.52,.16);
    if (pondFrame || openPending) return;
    let frame=roomCache[key]||null;
    if(frame && !frame.loaded && frame.failed){ delete roomCache[key]; frame.remove(); frame=null; }
    if(frame && frame.loaded){ beginOpen(point); return; }
    openPending=true;
    if(!frame) frame=buildFrame();
    const t0=performance.now();
    let rebuilt=false, cur=frame;
    const fail=()=>{
      openPending=false;
      if(roomCache[key]===cur)delete roomCache[key];
      cur.remove();
      promptMain.textContent=roomTitle+'加载失败，请重新进入';
    };
    (function poll(){
      if(!openPending)return;
      if(pondFrame || (!cur.failed && roomCache[key]!==cur)){openPending=false;return;}
      if(cur.loaded && !cur.failed){ openPending=false; beginOpen(point); return; }
      if(cur.failed){
        if(!rebuilt){
          rebuilt=true;
          // 重试前先释放其它房间占用的 WebGL 上下文，给新房间腾出资源（其它房间下次进入时按需重建）。
          for(const k of Object.keys(roomCache)){ if(k!==key){ try{ roomCache[k].remove(); }catch(e){} delete roomCache[k]; } }
          if(roomCache[key]===cur)delete roomCache[key];
          cur.remove();
          cur=buildFrame();
          setTimeout(poll,90);
          return;
        }
        fail();return;
      }
      if(performance.now()-t0>30000){ fail(); return; }
      setTimeout(poll,90);
    })();
    return;
  }
  function beginOpen(point) {
    if (pondFrame) return;
    const fromHall = !state.room && state.currentScene === 'corridor';
    if (!state.room) state.returnProgress = fromHall ? state.progress : home;
    clearLookHold();
    state.walkVel = state.strafeVel = 0;
    setSceneMenu(false);
    document.body.classList.add('pond-crossing');
    state.room=key;
    const room=document.getElementById('pondRoom');
    // 房间在首屏加载阶段已经预备好并缓存，这里直接复用；只有预备失败/未完成时才现建。
    let frame=roomCache[key]||buildFrame();
    let ready=!!frame.loaded, elapsed=0, opening=0;
    const session={frame:null,cross:null,leavePond:null};
    pondFrame=session;
    room.inert=false;
    for(const other of room.querySelectorAll('iframe')){
      other.inert=true;other.style.pointerEvents='none';
      other.style.visibility=other===frame?'visible':'hidden';
      other.style.zIndex=other===frame?'1':'0';
    }
    resetPerfSample();
    const timer=ready?null:setTimeout(()=>session.leavePond(true),60000);
    const reduced=matchMedia('(prefers-reduced-motion:reduce)').matches;
    const start=camera.position.clone(), rotation=camera.quaternion.clone();
    const centre=new THREE.Vector3(side*4.05,1.76,portal.z);
    const front=new THREE.Vector3(side*.12,1.76,portal.z);
    const facing=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),-side*Math.PI/2);
    // A navigation shortcut has no door in view. Start it at the same native doorway.
    if(!fromHall || Math.abs(start.z-portal.z)>17){start.copy(front);rotation.copy(facing);}
    applyRoomIsolation('');
    baked.fillBatch.material=hallFill;
    panel.material=lacquer;
    const scale=renderer.getPixelRatio();
    const gl=renderer.getContext(),debug=gl.getExtension('WEBGL_debug_renderer_info');
    const software=debug&&/swiftshader|llvmpipe|software rasterizer/i.test(gl.getParameter(debug.UNMASKED_RENDERER_WEBGL));
    const maxRatio=Math.sqrt((software?165000:1350000)/(innerWidth*innerHeight));
    if(scale>maxRatio)renderer.setPixelRatio(maxRatio);
    frame.pondReady=()=>{clearTimeout(timer);frame.loaded=true;ready=true;};
    frame.leavePond=failed=>session.leavePond(failed);
    const cross=dt=>{
      elapsed+=Math.min(dt,.20);
      if(!ready && elapsed>15){session.leavePond(true);return;}
      const turn=reduced?1:smoothstep(elapsed/1.32);
      const dye=reduced?1:clamp(elapsed/2.42,0,1);
      if(ready&&turn===1) opening=Math.max(0,Math.min(opening+Math.min(dt,.20),elapsed-1.32));
      const swing=reduced&&ready?1:smoothstep(opening/1.68);
      const walk=reduced&&ready?1:smoothstep((opening-.77)/1.94);
      camera.position.copy(start).lerp(front,turn).lerp(centre,walk*.94);
      camera.quaternion.copy(rotation).slerp(facing,turn);
      camera.updateMatrixWorld();
      portal.pivot.rotation.y=side*1.59*swing;
      wash.value=dye;
      lacquer.uniforms.dye.value=dye;
      lacquer.uniforms.opening.value=swing;
      marks.forEach(({mat,base})=>mat.color.copy(base).lerp(amber,dye));
      if(!swing && turn<.82){
        baked.update(dt,camera);
        renderer.render(scene,camera);
        return;
      }
      if(!swing&&ready===false&&dye===1&&turn===1&&frame&&frame.waiting)return;
      if(frame)frame.waiting=dye===1&&turn===1;
      renderer.render(nearHall,camera);
      // The original wall is a single baked occluder. Draw the hinged parts over it
      // in their own depth pass while the door recedes into the opening.
      if(portal.pivot.parent!==leafScene)leafScene.add(portal.pivot);
      renderer.autoClear=false;
      renderer.clearDepth();
      renderer.render(leafScene,camera);
      renderer.autoClear=true;
      if(!swing)return;
      // Project the moving latch edge and fixed jambs onto the viewport each frame.
      const latch=panel.localToWorld(new THREE.Vector3(-side*.07,0,1.1)).project(camera);
      const low=new THREE.Vector3(side*4,.18,portal.z+1.1).project(camera);
      const high=new THREE.Vector3(side*4,3.32,portal.z-1.1).project(camera);
      const across=clamp((latch.x-low.x)/(high.x-low.x),0,1);
      const right=low.x+(high.x-low.x)*across;
      const top=panel.localToWorld(new THREE.Vector3(-side*.07,1.6,1.1)).project(camera);
      const bottom=panel.localToWorld(new THREE.Vector3(-side*.07,-1.6,1.1)).project(camera);
      const at=(x,y)=>`${(1+x)*50}% ${(1-y)*50}%`;
      const outline=[at(low.x,high.y),at(high.x,high.y),at(right,top.y),at(right,bottom.y),at(high.x,low.y),at(low.x,low.y)];
      frame.style.clipPath='polygon('+outline.join(',')+')';
      frame.style.opacity=String(smoothstep(swing/.34));
      if(walk===1){
        session.cross=null;
        frame.style.clipPath='none';frame.style.pointerEvents='auto';
        session.frame=frame;frame.inert=false;
        frame.contentDocument.body.classList.add('arrived');
        frame.startLake();journal.enter(frame,key);
        frame.contentWindow.focus();frame.contentDocument.getElementById('view').focus({preventScroll:true});
        state.currentScene=key;document.body.dataset.scene=key;
      }
    };
    session.cross=cross;
    session.leavePond = failed => {
      if (pondFrame !== session) return;
      clearTimeout(timer);
      journal.leave();pondFrame = null;
      room.oncancel=null;
      portal.pivot.rotation.y=0;
      wash.value=0;
      if(portal.pivot.parent!==pivotHome)pivotHome.add(portal.pivot);
      baked.fillBatch.material=baseFill;
      panel.material=originalFill;
      applyPixelRatio();
      marks.forEach(({mat,base})=>mat.color.copy(base));
      document.body.classList.remove('pond-crossing');
      if(frame){
        if(typeof frame.pause==='function')frame.pause();
        frame.contentDocument?.body?.classList.remove('arrived');frame.style.visibility='hidden';frame.style.opacity='0';frame.style.clipPath='none';frame.style.pointerEvents='none';frame.inert=true;
        if(failed){if(roomCache[key]===frame)delete roomCache[key];frame.remove();frame=null;session.frame=null;}
      }
      room.close();room.inert=true;
      // 缓存的房间 iframe 被设为 inert 后仍可能留着焦点，必须显式移出，否则回廊里键盘全部失灵。
      if(document.activeElement && document.activeElement.tagName==='IFRAME')document.activeElement.blur();
      state.keys.clear();
      state.room = '';
      resetPerfSample();
      state.cameraSnap = true;
      state.progress = state.targetProgress = state.returnProgress;
      if (!fromHall) { state.lateral = state.lateralTarget = 0; resetView(); }
      updateSceneUI('corridor', true);
      if (soundToggle) {
        const enabled = GardenAudio.isEnabled();
        soundToggle.setAttribute('aria-pressed', String(enabled));
        soundToggle.textContent = enabled ? '声 · 开' : '声 · 关';
      }
      if(!failed&&key==='pond'&&frame&&frame.carriedPetal){falling=0;memoryPetal.visible=true;document.body.classList.add('petal-return');}
      if (failed) promptMain.textContent = roomTitle+'加载失败，请重新进入';
    };
    room.oncancel = e => { e.preventDefault(); session.leavePond(false); };

    room.showModal();room.focus();
  }
  // 首屏加载阶段（月相加载页仍亮着时）把三个房间提前建好，之后推门即入、不再有任何等待。
  return {open:openPond,prepare(){if(!roomCache[key])buildFrame();},ready(){const f=roomCache[key];return !f||!!f.loaded;}};
  }
  // One folded peach petal. The width profile tapers into a short, dark claw.
  const petalGeo=new THREE.PlaneGeometry(1,1,48,64);
  const petalPos=petalGeo.attributes.position,petalUV=petalGeo.attributes.uv;
  for(let i=0;i<petalPos.count;i++){
    const u=2*petalUV.getX(i)-1,v=petalUV.getY(i),e=Math.abs(u),rim=Math.pow(v,6);
    const width=.006+.354*Math.pow(Math.sin(Math.PI*v),.49)*(.55+.76*v);
    const x=width*u*(1+.065*u+.032*Math.sin(v*13+u))+.058*v*v;
    const y=v-.49-rim*(.057*Math.exp(-u*u*15)+.018*u)+.008*e**4*Math.sin(v*23+u*3);
    const z=.174*e*e*width*1.9+.055*Math.exp(-u*u*7)*(1-v)+.065*Math.sin(4.1*v-.56)+.092*u*(v-.45)+.028*rim*Math.sin(6*u)+.011*e**4*Math.sin(18*v+u);
    petalPos.setXYZ(i,x*.104,y*.104,z*.104);
  }
  petalGeo.computeVertexNormals();
  const petalUniforms={alpha:{value:0},flutter:{value:0}};
  const memoryPetal=new THREE.Mesh(petalGeo,new THREE.ShaderMaterial({
    side:THREE.DoubleSide,transparent:true,depthWrite:false,uniforms:petalUniforms,
    vertexShader:`varying vec2 st;varying vec3 n;uniform float flutter;
    void main(){st=uv;n=normalMatrix*normal;vec3 p=position;
      p.z+=flutter*.004*sin(uv.y*4.+uv.x*2.)*uv.y*uv.y;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
    fragmentShader:`varying vec2 st;varying vec3 n;uniform float alpha;
    void main(){float x=st.x*2.-1.,v=st.y;
      vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.);
      float light=.5+.5*dot(N,normalize(vec3(-.52,.72,.47)));
      float a=x*(.75+.38*v)+.028*sin(8.*v+4.*x)+.085*x*sin(4.*v);
      float fiber=abs(sin(a*16.+.22*sin(a*29.)));float fine=abs(sin(a*81.+v*3.));
      float veins=(1.-smoothstep(.025,.16+fwidth(fiber),fiber))*.14+(1.-smoothstep(.04,.27,fine))*.06;
      veins*=smoothstep(.02,.17,v)*(1.-smoothstep(.48,1.,v))*(1.-smoothstep(.015,.18,fwidth(a)));
      vec3 col=mix(vec3(.46,.092,.169),vec3(.92,.51,.55),smoothstep(.0,.61,v+.085*cos(a*14.)));
      col=mix(col,vec3(.99,.826,.78),smoothstep(.43,1.1,v+.16*abs(x)));
      col*=.63+.43*light-veins;col+=vec3(.105,.071,.048)*pow(1.-abs(N.z),2.);
      float edge=min(v*2.,min(1.-v,1.-abs(x)));
      col+=vec3(.115,.095,.074)*(1.-smoothstep(.0,.048,edge))*v;
      gl_FragColor=vec4(col,alpha*(.972+.027*abs(N.z)));
    }`}));
  memoryPetal.renderOrder=10000;memoryPetal.visible=false;scene.add(memoryPetal);let falling=0;
  const petalEye=new THREE.Vector3(),petalFacing=new THREE.Quaternion(),petalOffset=new THREE.Vector3(),petalEuler=new THREE.Euler(),petalTurn=new THREE.Quaternion();
  function returnPetal(dt){
    if(!memoryPetal.visible)return;
    if(!falling){petalEye.copy(camera.position);petalFacing.copy(camera.quaternion);}
    falling+=dt;const t=falling,d=smoothstep((t-1.15)/4.1),lift=Math.max(0,t-6.5),wind=Math.min(1,camera.aspect/.93);
    const drift=.13*Math.sin(2.15*t+.6)+.18*Math.sin(1.46*t)*d;
    petalOffset.set(wind*(drift-.115*(1-d)-.39*lift),(.24-.16*t)*(1-d),-.82+.106*Math.sin(2.1*t)-2.6*d-.32*lift);
    memoryPetal.position.copy(petalOffset.applyQuaternion(petalFacing)).add(petalEye);
    memoryPetal.position.y=Math.max(.018,memoryPetal.position.y*(1-d))+.105*lift*(1+.38*Math.sin(6*lift));
    petalEuler.set(.27+.55*Math.sin(3.36*t),.46*Math.sin(4.15*t)+.91*t*d,-.8+.83*t+.34*Math.sin(t*2.5));
    memoryPetal.quaternion.setFromEuler(petalEuler).premultiply(petalFacing);
    petalTurn.setFromEuler(petalEuler.set(-1.56+lift*1.9,.1,.86+lift*1.3));
    memoryPetal.quaternion.slerp(petalTurn,smoothstep((t-4.12)/1.12));
    petalUniforms.flutter.value=Math.sin(t*4.8)*(1-d);petalUniforms.alpha.value=smoothstep(t/.52)*(1-smoothstep((t-7.3)/1.4));
    if(t>=8.7){memoryPetal.visible=false;document.body.classList.remove('petal-return');}
  }

  let pondFrame=null;
  const roomCache={};   // key -> 已构建的房间 iframe（去重缓存，重复进出不再重建）
  const journal=GardenJournal({scene,camera,state,canvas,active:()=>pondFrame?(pondFrame.frame||pondFrame):null,
    stop(){clearLookHold();state.keys.clear();state.targetProgress=state.progress;state.walkVel=state.strafeVel=0;setSceneMenu(false)},
    invalidate(){for(const k of Object.keys(roomCache)){roomCache[k].remove();delete roomCache[k];}}
  });
  document.querySelectorAll('[data-round]').forEach(button=>button.addEventListener('click',()=>journal.setMode(Number(button.dataset.round))));
  for(const door of world.corridor.doors)if(door.pivot)rooms[door.target]=makePortal(door);

  function goToScene(key,point) {
    const info = sceneInfo[key];
    if (!info) return;
    if (!state.entered && key !== 'entry') enterGarden();
    state.keys.clear();

    if (rooms[key]) return rooms[key].open(point);
    const isRoom = roomCameras[key];
    if (isRoom) {
      // 进入门后房间：记住走廊进度，硬切到房间机位，不走进度条。
      if (!state.room) state.returnProgress = state.progress < 0.12 ? 0.4 : state.progress;
      state.room = key;
      state.cameraSnap = true;
      state.lateral = 0;
      resetView();
      updateSceneUI(key, true);
    } else if (key === 'corridor' || key === 'entry') {
      // 返回走廊：恢复进门前的进度，硬切回长廊，避免长距离飞行。
      state.room = '';
      state.cameraSnap = true;
      state.lateral = 0;
      state.targetProgress = key === 'entry' ? 0 : state.returnProgress;
      resetView();
      updateSceneUI(key, true);
    }
  }

  // 点击回廊侧墙的门：进对应房间。
  function enterDoor(target,point) {
    if (!rooms[target]) return;
    goToScene(target,point);
  }

  // 打开作品：填充字段 → 记录相机状态 → 展开纸面 → 显示 HTML 覆盖层（空间投影定位）。
  function fillWork(slot) {
    workNo.textContent = `宫灯 ${slot.no}`;
    workTitle.textContent = slot.title;
    workType.textContent = slot.type;
    workRole.textContent = slot.role || '待补';
    workYear.textContent = slot.year || '待补';
    workDesc.textContent = '';
    (slot.lines || []).forEach((line) => {
      const p = document.createElement('span');
      p.className = 'work-line';
      p.textContent = line;
      workDesc.appendChild(p);
    });
    if (slot.href) {
      workLink.style.display = '';
      workLink.href = slot.href;
      workLink.target = '_blank';
      workLink.rel = 'noopener noreferrer';
      workLink.textContent = slot.linkLabel || '查看项目';
      workLink.removeAttribute('aria-disabled');
    } else {
      workLink.removeAttribute('href');
      workLink.removeAttribute('target');
      workLink.setAttribute('aria-disabled', 'true');
      if (slot.linkLabel) {
        workLink.style.display = '';
        workLink.textContent = slot.linkLabel;
      } else {
        // 没有公开链接的作品不显示空的外链按钮，避免弹窗底部出现死链。
        workLink.style.display = 'none';
        workLink.textContent = '';
      }
    }
  }

  function openWork(index) {
    state.keys.clear();
    state.currentWork = (index + window.Garden.workSlots.length) % window.Garden.workSlots.length;
    const slot = window.Garden.workSlots[state.currentWork];
    fillWork(slot);
    if (!state.workOpen) {
      // 记录打开前的相机状态，关闭时精确复位。
      state.workSavedPos = camera.position.clone();
      state.workSavedYaw = state.yawOffset;
      state.workSavedPitch = state.pitchOffset;
      state.workOpen = true;
      state.workPaperPos.copy(camera.position).addScaledVector(
        new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion), PAPER_DIST
      );
    }
    workOverlay.hidden = false;
    workShade.hidden = false;
    // 下一帧再挂 is-visible，保证 transition 从初始态触发。
    requestAnimationFrame(() => {
      workOverlay.classList.add('is-visible');
      workShade.classList.add('is-visible');
    });
    lanternShortcuts.classList.remove('is-visible');
  }

  function closeWork() {
    if (!state.workOpen) return;
    workOverlay.classList.remove('is-visible');
    workShade.classList.remove('is-visible');
    state.workOpen = false;
    // 等收起动画结束再真正隐藏 DOM（由 animate 里 workAnim 归零时处理）。
  }

  navButtons.forEach((button) => {
    button.addEventListener('click', () => goToScene(button.dataset.sceneNav));
  });
  if (sceneMenuToggle) {
    sceneMenuToggle.addEventListener('click', () => {
      setSceneMenu(sceneMenuToggle.getAttribute('aria-expanded') !== 'true');
    });
  }
  if (sceneMenuScrim) {
    sceneMenuScrim.addEventListener('click', () => setSceneMenu(false));
  }
  shortcutButtons.forEach((button) => {
    button.addEventListener('click', () => openWork(Number(button.dataset.work)));
  });
  enterButton.addEventListener('click', () => enterGarden());
  backButton.addEventListener('click', () => goToScene('corridor'));
  nextWork.addEventListener('click', () => openWork(state.currentWork + 1));
  if (prevWork) prevWork.addEventListener('click', () => openWork(state.currentWork - 1));
  closeWorkButtons.forEach((button) => button.addEventListener('click', closeWork));
  // 点击纸面以外的压暗区关闭；点击纸面本身不关闭（文字需可选中）。
  workShade.addEventListener('click', closeWork);
  function setPointerFromEvent(event) {
    state.pointerX = (event.clientX / window.innerWidth) * 2 - 1;
    state.pointerY = -(event.clientY / window.innerHeight) * 2 + 1;
    state.mouseX = state.pointerX;
    state.mouseY = state.pointerY;
    pointer.set(state.pointerX, state.pointerY);
    raycaster.setFromCamera(pointer, camera);
  }

  function firstHit(objects) {
    if (!objects || !objects.length) return null;
    // Only the door slabs carry targets; never let their decorative children swallow a hit.
    const hits = raycaster.intersectObjects(objects, objects!==world.corridor.doorHits);
    // 线框子对象阈值大、会抢在实体前面被命中；跳过它们，只取实体命中，
    // 否则门板/宫灯/水面上的 lineArt 会让 userData.doorTarget 等读不到，点击失效。
    for (let i = 0; i < hits.length; i += 1) {
      const data = hits[i].object.userData;
      if (data && data.lineArt === true) continue;
      return hits[i];
    }
    return null;
  }

  function handlePick(event) {
    setPointerFromEvent(event);
    if (!state.entered) {
      const gateHit = firstHit(world.gate.hitMeshes);
      if (gateHit) enterGarden();
      return;
    }
    if (state.currentScene === 'corridor') {
      const doorHit = firstHit(world.corridor.doorHits);
      if (doorHit && doorHit.object.userData.doorTarget) {
        enterDoor(doorHit.object.userData.doorTarget,doorHit.point);
        return;
      }
    }
    if (state.currentScene === 'lantern') {
      const hit = firstHit(lanternSwarm.interactive);
      if (hit && hit.object.userData.workIndex !== undefined) openWork(hit.object.userData.workIndex);
    }
  }

  function clearLookHold() {
    clearTimeout(state.lookTimer);
    state.lookHeld = false;
    state.lookHoldArmed = false;
    state.lookDragging = false;
  }

  canvas.addEventListener('pointermove', (event) => {
    setPointerFromEvent(event);
    if (!state.lookHeld) return;
    const moved = Math.hypot(event.clientX - state.pointerDownX, event.clientY - state.pointerDownY);
    if (!state.lookDragging && moved > 7) {
      clearTimeout(state.lookTimer);
      state.lookDragging = true;
      state.lookHoldArmed = false;
      state.dragStartX = event.clientX;
      state.dragStartY = event.clientY;
      state.dragStartYaw = state.yawOffset;
      state.dragStartPitch = state.pitchOffset;
    }
    if (state.lookDragging) {
      state.yawOffset = clamp(state.dragStartYaw - (event.clientX - state.dragStartX) * 0.0032, -2.85, 2.85);
      state.pitchOffset = clamp(state.dragStartPitch - (event.clientY - state.dragStartY) * 0.00245, -0.72, 0.72);
    }
  });

  canvas.addEventListener('pointerdown', (event) => {
    if (!state.ready || state.workOpen) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    setPointerFromEvent(event);
    state.lookHeld = true;
    state.lookHoldArmed = false;
    state.lookDragging = false;
    state.pointerDownX = event.clientX;
    state.pointerDownY = event.clientY;
    state.pointerDownTime = performance.now();
    state.dragStartX = event.clientX;
    state.dragStartY = event.clientY;
    state.dragStartYaw = state.yawOffset;
    state.dragStartPitch = state.pitchOffset;
    clearTimeout(state.lookTimer);
    state.lookTimer = window.setTimeout(() => {
      if (state.lookHeld && !state.lookDragging) state.lookHoldArmed = true;
    }, 320);
    try {
      canvas.setPointerCapture(event.pointerId);
    } catch (_) {
      // Pointer capture is optional on older browsers.
    }
  });

  canvas.addEventListener('pointerup', (event) => {
    if (!state.lookHeld) return;
    const elapsedDown = performance.now() - state.pointerDownTime;
    const moved = Math.hypot(event.clientX - state.pointerDownX, event.clientY - state.pointerDownY);
    const shouldPick = !state.lookDragging && !state.lookHoldArmed && moved < 8 && elapsedDown < 430;
    if(shouldPick && journal.point(event)){clearLookHold();journal.pick();return;}
    // 回廊的门在侧墙，必须先按住转头才能看到；这种「拖着视角对准门再松手」会被上面的
    // shouldPick 判为拖动而吞掉点击。松手时若射线正对门，直接进房间，不看拖动/长按标记。
    if (state.entered && state.currentScene === 'corridor' && !state.workOpen) {
      setPointerFromEvent(event);
      const doorHit = firstHit(world.corridor.doorHits);
      if (doorHit && doorHit.object.userData.doorTarget) {
        clearLookHold();
        enterDoor(doorHit.object.userData.doorTarget,doorHit.point);
        return;
      }
    }
    clearLookHold();
    if (shouldPick) handlePick(event);
  });

  canvas.addEventListener('pointercancel', clearLookHold);
  canvas.addEventListener('lostpointercapture', clearLookHold);

  if (soundToggle && window.GardenAudio) {
    soundToggle.addEventListener('click', () => {
      const on = window.GardenAudio.toggle();
      soundToggle.setAttribute('aria-pressed', String(on));
      soundToggle.textContent = on ? '声 · 开' : '声 · 关';
    });
  }

  window.addEventListener('wheel', (event) => {
    if (journal.open || state.workOpen || state.room) return;
    const step = Math.max(-0.022, Math.min(0.022, event.deltaY * 0.00042));
    if (!state.entered && step > 0) return;
    state.targetProgress = Math.max(0, Math.min(1, state.targetProgress + step));
  }, { passive: true });

  window.addEventListener('keydown', (event) => {
    if (pondFrame) { if (event.key === 'Escape') pondFrame.leavePond(false); return; }
    if (state.workOpen) {
      // ESC 收起作品；左右方向键翻盏。
      if (event.key === 'Escape') { event.preventDefault(); closeWork(); }
      else if (event.key === 'ArrowRight') { event.preventDefault(); openWork(state.currentWork + 1); }
      else if (event.key === 'ArrowLeft') { event.preventDefault(); openWork(state.currentWork - 1); }
      return;
    }
    if (event.key === 'Escape' && chapterRail && chapterRail.classList.contains('is-open')) {
      setSceneMenu(false);
      event.preventDefault();
      return;
    }
    if (event.shiftKey && /^Digit[012]$/.test(event.code) && !event.ctrlKey && !event.metaKey && !event.altKey) { journal.setMode(Number(event.code.slice(-1))); event.preventDefault(); return; }
    if (!state.ready) return;
    const key = event.key.toLowerCase();
    if(key==='e' && state.currentScene==='corridor' && !event.repeat){
      const door=world.corridor.doors.find(d=>Math.abs(d.z-camera.position.z)<=5.5);
      if(door){event.preventDefault();clearLookHold();enterDoor(door.target);}
      return;
    }
    if (moveKeys.has(key)) {
      if (!state.entered) {
        if (key === 'w' || key === 'arrowup') {
          enterGarden();
          state.keys.add(key);
        }
      } else {
        state.keys.add(key);
      }
      event.preventDefault();
      return;
    }
    if (event.key === ' ') {
      if (!state.entered) enterGarden();
      event.preventDefault();
      return;
    }
    if (event.key === 'PageDown') {
      state.targetProgress = Math.min(1, state.targetProgress + 0.038);
      event.preventDefault();
      return;
    }
    if (event.key === 'PageUp') {
      state.targetProgress = Math.max(0, state.targetProgress - 0.038);
      event.preventDefault();
      return;
    }
    if (key === 'r') {
      resetView();
      event.preventDefault();
      return;
    }
    if (event.key === 'Home') {
      state.targetProgress = 0;
      resetView();
      event.preventDefault();
    }
    if (event.key === 'End') {
      state.targetProgress = 1;
      resetView();
      event.preventDefault();
    }
  });

  window.addEventListener('keyup', (event) => {
    state.keys.delete(event.key.toLowerCase());
  });
  window.addEventListener('blur', () => {
    state.keys.clear();
    clearLookHold();
  });

  function updateHover(now) {
    if (now - state.lastHoverCheck < 110) return;
    state.lastHoverCheck = now;
    let hovering = false;
    if (!state.workOpen) {
      if (!state.entered) {
        hovering = !!firstHit(world.gate.hitMeshes);
      } else if (state.currentScene === 'corridor') {
        hovering = !!firstHit(world.corridor.doorHits);
      } else if (state.currentScene === 'lantern') {
        hovering = !!firstHit(lanternSwarm.interactive);
      }
    }
    if (journal.point({clientX:state.mouseX*innerWidth/2+innerWidth/2,clientY:(1-state.mouseY)*innerHeight/2}))hovering=true;
    if (state.lookHeld) canvas.style.cursor = state.lookDragging || state.lookHoldArmed ? 'grabbing' : 'crosshair';
    else canvas.style.cursor = hovering ? 'pointer' : 'grab';
  }

  // ===== 性能自适应：像素预算 + 多档分辨率 + 静止降频 =====
  // 基准倍率同时受设备 dpr、上限、像素预算三重约束：高分屏上 1.55 倍会摊出
  // 三四百万像素，最容易把核显压到掉帧；按 CSS 面积给预算（桌面 ~2.0M、窄屏 ~0.92M），
  // 超出就把倍率压回来，画面构图与清晰度基本不受影响。
  const PIXEL_BUDGET = () => (window.innerWidth < 720 ? 920000 : 2000000);
  function basePixelRatio() {
    const dpr = window.devicePixelRatio || 1;
    const w = window.innerWidth;
    const h = window.innerHeight;
    // 原生 1x 屏保持 1:1 像素映射，避免非整数缩放带来的轻微发虚；
    // 帧率不够时由下面的降级阶梯逐档减轻负载。
    if (dpr <= 1) return 1;
    const narrow = w < 720;
    const budgetCap = Math.sqrt(PIXEL_BUDGET() / Math.max(1, w * h));
    return Math.max(0.72, Math.min(dpr, narrow ? 1.25 : 1.55, budgetCap));
  }
  // 降级阶梯：基准 × [1, 0.86, 0.74, 0.62]，每档约减 25%–30% 像素
  const RES_LADDER = [1, 0.86, 0.74, 0.62];
  const perf = {
    level: 0,               // 0=基准，越大分辨率越低
    bad: 0,                 // 连续低帧窗口计数（42–52fps 需连续两次才降档）
    good: 0,                // 连续高帧窗口计数（持续流畅时缓慢回升画质）
    frames: 0,
    sampleStart: 0,
    lastFrame: 0,           // 上一帧时间，用于识别长停顿（主线程被其它任务占住）
    lastInput: performance.now(),
    idle: false,
    lastRender: 0,
    logged: false
  };
  function resetPerfSample() {
    perf.frames = 0; perf.sampleStart = 0; perf.lastFrame = 0; perf.bad = 0; perf.good = 0;
  }
  function applyPixelRatio() {
    const ratio = Math.max(0.5, basePixelRatio() * RES_LADDER[perf.level]);
    renderer.setPixelRatio(ratio);
  }
  function noteInput() {
    perf.lastInput = performance.now();
    if (perf.idle) {
      perf.idle = false;
      perf.sampleStart = perf.lastInput;   // 恢复后重新起算 fps 采样，避免降频期污染
      perf.frames = 0;
    }
  }

  function resize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    applyPixelRatio();
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.fov = width < 720 ? 62 : 48;
    camera.updateProjectionMatrix();
    layoutSilhouettes();
  }
  window.addEventListener('resize', resize);
  resize();
  // 任何输入立刻退出静止降频（capture 阶段，早于各控件自身 handler）
  ['pointerdown', 'pointermove', 'wheel', 'keydown', 'touchstart'].forEach((type) => {
    window.addEventListener(type, noteInput, { capture: true, passive: true });
  });

  // ===== 作品纸面：展开动画 + HTML 覆盖层投影定位 =====
  const projectedCorners = [new THREE.Vector2(), new THREE.Vector2(), new THREE.Vector2(), new THREE.Vector2()];
  function updateWorkPaper(dt) {
    const target = state.workOpen ? 1 : 0;
    const tau = state.workOpen ? 0.16 : 0.13;
    state.workAnim += (target - state.workAnim) * (1 - Math.exp(-dt / tau));
    if (Math.abs(target - state.workAnim) < 0.001) state.workAnim = target;

    const narrow = window.innerWidth < 720;
    const active = state.workAnim > 0.001;
    // 窄屏用 CSS 底部面板，3D 纸面收起，避免文字被透视压缩。
    workPaper.visible = active && !narrow;
    if (active && !narrow) {
      const e = state.workAnim * state.workAnim * (3 - 2 * state.workAnim); // smoothstep 展开
      workPaper.scale.set(state.paperW * e, state.paperH * e, 1);
      paperMat.opacity = 0.9 * Math.min(1, state.workAnim * 1.35);
    }

    // 覆盖层可见/隐藏：展开动画走完且确认关闭才真正 hidden。
    if (!active && !state.workOpen && !workOverlay.hidden) {
      workOverlay.hidden = true;
      workShade.hidden = true;
      lanternShortcuts.classList.toggle('is-visible', state.currentScene === 'lantern');
    }

    if (state.workOpen && !narrow) {
      // 把 3D 纸面四角投影到屏幕，取轴对齐包围盒定位 HTML 覆盖层（文字清晰、可选中）。
      camera.updateMatrixWorld();
      workPaper.updateMatrixWorld();
      let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
      for (let i = 0; i < 4; i += 1) {
        const world = workPaper.localToWorld(paperCorners[i].clone());
        world.project(camera);
        const sx = (world.x * 0.5 + 0.5) * window.innerWidth;
        const sy = (-world.y * 0.5 + 0.5) * window.innerHeight;
        projectedCorners[i].set(sx, sy);
        minX = Math.min(minX, sx); maxX = Math.max(maxX, sx);
        minY = Math.min(minY, sy); maxY = Math.max(maxY, sy);
      }
      const pad = 2;
      const left = clamp(minX - pad, 8, window.innerWidth - 16);
      const top = clamp(minY - pad, 8, window.innerHeight - 16);
      const width = Math.max(120, Math.min(maxX - minX + pad * 2, window.innerWidth - left - 8));
      const height = Math.max(90, Math.min(maxY - minY + pad * 2, window.innerHeight - top - 8));
      workOverlay.style.left = `${left}px`;
      workOverlay.style.top = `${top}px`;
      workOverlay.style.width = `${width}px`;
      workOverlay.style.height = `${height}px`;
    } else if (narrow) {
      // 交给 CSS 的底部面板，清掉桌面内联定位。
      workOverlay.style.left = '';
      workOverlay.style.top = '';
      workOverlay.style.width = '';
      workOverlay.style.height = '';
    }
  }

  // ===== 雾外剔除：整件物体完全沉进雾里时不提交绘制 =====
  // 雾色与背景同为 0x030303，线性雾在 fog.far 之外因子恰为 1，物体最终像素就是背景色，
  // 跳过这些绘制不改变任何画面，只省下它们本会产生的 draw call。
  const fogFar = scene.fog.far;
  const fogCullList = [];
  const fogHidden = [];
  // 透明材质也一并纳入：雾因子到 1 后它们的贡献就是雾色本身，叠在背景（同色）上等于没有。
  // 只排除不参与雾计算的（fog:false / 自定义着色器）与精灵。
  scene.traverse((o) => {
    if (!(o.isMesh || o.isLine || o.isLineSegments || o.isPoints) || o.isSprite) return;
    const m = o.material;
    if (!m || Array.isArray(m) || m.isShaderMaterial) return;
    if (m.fog === false) return;
    if (o.geometry && !o.geometry.boundingSphere) o.geometry.computeBoundingSphere();
    if (o.geometry && o.geometry.boundingSphere) fogCullList.push(o);
  });
  if (window.__gardenDebug) {
    window.__gardenDebug.fogCullList = fogCullList;
    window.__gardenDebug.fogHidden = fogHidden;
  }
  function renderWithFogCull() {
    const cx = camera.position.x, cy = camera.position.y, cz = camera.position.z;
    fogHidden.length = 0;
    for (let i = 0; i < fogCullList.length; i += 1) {
      const o = fogCullList[i];
      if (!o.visible) continue;
      const bs = o.geometry.boundingSphere;
      const e = o.matrixWorld.elements;
      const c = bs.center;
      const wx = e[0] * c.x + e[4] * c.y + e[8] * c.z + e[12];
      const wy = e[1] * c.x + e[5] * c.y + e[9] * c.z + e[13];
      const wz = e[2] * c.x + e[6] * c.y + e[10] * c.z + e[14];
      const r = bs.radius * o.matrixWorld.getMaxScaleOnAxis();
      const dx = wx - cx, dy = wy - cy, dz = wz - cz;
      if (Math.sqrt(dx * dx + dy * dy + dz * dz) - r > fogFar) {
        o.visible = false;
        fogHidden.push(o);
      }
    }
    renderer.render(scene, camera);
    for (let i = 0; i < fogHidden.length; i += 1) fogHidden[i].visible = true;
  }

  const cameraBasePos = camera.position.clone(); // 不含作品前推偏移的纯机位基准
  const clock = new THREE.Clock();
  let elapsed = 0;
  function animate() {
    requestAnimationFrame(animate);
    const delta=clock.getDelta();
    const dt = Math.min(delta, 0.05);
    if(journal.open)return;
    if (pondFrame) { if(pondFrame.cross) pondFrame.cross(delta); return; }
    elapsed += dt;
    journal.update(elapsed);

    if (state.lookHoldArmed) {
      const deadZone = 0.08;
      const xAmount = Math.max(0, Math.abs(state.pointerX) - deadZone) / (1 - deadZone);
      const yAmount = Math.max(0, Math.abs(state.pointerY) - deadZone) / (1 - deadZone);
      state.yawOffset = clamp(state.yawOffset - Math.sign(state.pointerX) * xAmount * 1.05 * dt, -2.85, 2.85);
      state.pitchOffset = clamp(state.pitchOffset + Math.sign(state.pointerY) * yAmount * 0.68 * dt, -0.72, 0.72);
    }

    const canMove = state.ready && state.entered && !state.workOpen;
    if (canMove && !state.room) {
      const forward = (state.keys.has('w') || state.keys.has('arrowup') ? 1 : 0) - (state.keys.has('s') || state.keys.has('arrowdown') ? 1 : 0);
      const strafe = (state.keys.has('d') || state.keys.has('arrowright') ? 1 : 0) - (state.keys.has('a') || state.keys.has('arrowleft') ? 1 : 0);
      // 前进：按住 0.25s ease-out 加速到目标速度；松手后指数衰减滑行约 0.35m 再停。
      const fwdTarget = forward * WALK_SPEED;
      const fwdTau = forward !== 0 ? WALK_ACCEL_TAU : WALK_GLIDE_TAU;
      state.walkVel += (fwdTarget - state.walkVel) * (1 - Math.exp(-dt / fwdTau));
      if (Math.abs(state.walkVel) < 0.0004) state.walkVel = 0;
      state.targetProgress = clamp(state.targetProgress + state.walkVel * dt, 0, 1);
      // 横移：同样的加减速模型，速度减半；再加惯性滑行。
      const latTarget = strafe * LAT_SPEED;
      const latTau = strafe !== 0 ? WALK_ACCEL_TAU : WALK_GLIDE_TAU;
      state.strafeVel += (latTarget - state.strafeVel) * (1 - Math.exp(-dt / latTau));
      if (Math.abs(state.strafeVel) < 0.02) state.strafeVel = 0;
      state.lateralTarget += state.strafeVel * dt;
    } else {
      // 房间/弹窗/转场时立即停住，避免残留惯性漂移。
      state.walkVel = 0;
      state.strafeVel = 0;
    }
    const limit = lateralLimit(state.progress);
    state.lateralTarget = clamp(state.lateralTarget, -limit, limit);
    state.lateral += (state.lateralTarget - state.lateral) * (1 - Math.exp(-dt * 8.5));

    state.progress += (state.targetProgress - state.progress) * (1 - Math.exp(-dt * 12));
    if (Math.abs(state.targetProgress - state.progress) < 0.0003) state.progress = state.targetProgress;

    state.doorAngle += (state.doorTarget - state.doorAngle) * (1 - Math.exp(-dt * 2.5));
    world.gate.leftPivot.rotation.y = -state.doorAngle * 1.24;
    world.gate.rightPivot.rotation.y = state.doorAngle * 1.24;

    if (state.introCamera) {
      // 月蚀转场：相机由统一时间线接管，从蚀口中心推镜到朱门正面。
      camera.position.copy(state.introCamera.pos);
      camera.lookAt(state.introCamera.look);
    } else {
      const room = roomCameras[state.room];
      const base = room || sampleCamera(state.progress);
      const direction = base.look.clone().sub(base.pos).normalize();
      const baseYaw = Math.atan2(-direction.x, -direction.z);
      const basePitch = Math.asin(clamp(direction.y, -1, 1));
      const targetPosition = base.pos.clone();
      targetPosition.x += room ? state.lateral * 0.4 : state.lateral;
      // 纯机位基准在 cameraBasePos 上 lerp，绝不让作品前推偏移混进 lerp 起点。
      // 切换房间/回廊时硬切，避免相机沿走廊长距离飞行。
      if (state.cameraSnap) {
        cameraBasePos.copy(targetPosition);
        state.cameraSnap = false;
      } else {
        cameraBasePos.lerp(targetPosition, 1 - Math.exp(-dt * 5.4));
      }
      camera.position.copy(cameraBasePos);
      const attention = updateAttention(dt, elapsed, baseYaw, basePitch);
      camera.rotation.order = 'YXZ';
      camera.rotation.set(
        clamp(basePitch + state.pitchOffset + attention.pitch, -0.82, 0.82),
        baseYaw + state.yawOffset + attention.yaw,
        0
      );
      // 打开作品：相机沿视线前推 0.8m + 轻微下压。偏移在纯机位之上一次性应用，
      // 关闭时 workAnim→0，偏移严格为 0，camera.position 精确回到 cameraBasePos。
      if (state.workAnim > 0.0001) {
        camera.position.addScaledVector(direction, 0.8 * state.workAnim);
        camera.rotation.x = clamp(camera.rotation.x - 0.045 * state.workAnim, -0.82, 0.82);
      }
    }

    // 门洞黑屏：入园后（相机已越过门板）隐藏，避免贴脸整屏黑。
    if (world.gate.doorScreen) world.gate.doorScreen.visible = !state.entered;

    // 房间隔离：按当前房间切换 z 裁剪平面与动态对象可见性。
    applyRoomIsolation(state.room);

    const key = currentSceneKey();
    if (key !== state.currentScene) updateSceneUI(key, false);
    pageProgress.style.width = `${(state.progress * 100).toFixed(3)}%`;
    updateMoonHud();

    returnPetal(dt);
    world.update(elapsed, dt, camera, key);
    baked.update(dt, camera);
    lanternSwarm.update(elapsed, dt);
    updateHover(performance.now());
    updateWorkPaper(dt);

    // ---- fps 采样（每秒一次）与动态分辨率 ----
    const now = performance.now();
    // 单帧间隔异常大 = 主线程被别的任务占住（房间初始化、切页等），这个窗口的帧率不作数。
    if (perf.lastFrame && now - perf.lastFrame > 180) resetPerfSample();
    perf.lastFrame = now;
    perf.frames += 1;
    if (!perf.sampleStart) perf.sampleStart = now;
    const span = now - perf.sampleStart;
    if (span >= 1000) {
      const fps = perf.frames * 1000 / span;
      // 房间打开时回廊画面被盖住，不参与降档判断。
      if (!perf.idle && !state.room) {
        // 持续低帧才降档；低于 42fps 立刻降一档，低于 28fps 降两档。
        if (fps < 52) {
          perf.good = 0;
          perf.bad = (perf.bad || 0) + 1;
          if (fps < 42 || perf.bad >= 2) {
            const drop = fps < 28 ? 2 : 1;
            const next = Math.min(RES_LADDER.length - 1, perf.level + drop);
            if (next !== perf.level) {
              perf.level = next;
              applyPixelRatio();
            }
            perf.bad = 0;
          }
        } else {
          perf.bad = 0;
          // 连续 5 个窗口都在 57fps 以上，才回升一档（避免边界抖动/来回切换）。
          if (fps >= 57) {
            perf.good += 1;
            if (perf.good >= 5 && perf.level > 0) {
              perf.level -= 1;
              applyPixelRatio();
              perf.good = 2;
            }
          } else {
            perf.good = 0;
          }
        }
      }
      perf.frames = 0;
      perf.sampleStart = now;
    }

    // ---- 静止降频：3 秒无输入且无进行中的动画 → 30fps 节流 ----
    const animated = state.lookHoldArmed || state.workAnim > 0.001 ||
      state.introCamera || !state.ready || Math.abs(state.walkVel) > 0.001 ||
      Math.abs(state.strafeVel) > 0.02 || Math.abs(state.progress - state.targetProgress) > 0.0003 ||
      Math.abs(state.doorAngle - state.doorTarget) > 0.001;
    if (!animated && now - perf.lastInput > 3000) perf.idle = true;
    let skipRender = false;
    if (perf.idle && !animated) {
      if (now - perf.lastRender < 1000 / 30) skipRender = true;
    }
    if (!skipRender) {
      renderWithFogCull();
      perf.lastRender = now;
      if (!perf.logged) {
        perf.logged = true;
        // eslint-disable-next-line no-console
        console.log('[园林性能] renderer.info.render.calls =', renderer.info.render.calls,
          '| 静态线批次 =', baked.batches.length, '| 合并线 =', baked.stats.sourceLines,
          '| 合并填充面 =', baked.stats.mergedFills);
      }
    }
    state.firstFrameDone = true;
  }
  animate();

  // ===== 月蚀转场：真实就绪 + 最短1.8s/最长8s + 连续动画（自身 rAF，无新依赖） =====
  const loadStarted = performance.now();
  const INTRO_MIN = 1800;
  const INTRO_MAX = 8000;
  const ECLIPSE_MS = 900;   // 月蚀咬合
  const PUSH_MS = 800;      // 推镜 + 园林透出（与月蚀尾段重叠）
  const holeStyle = document.createElement('style');
  holeStyle.textContent = '.loader{--hole:0%;-webkit-mask-image:radial-gradient(circle at 50% 46%,transparent 0,transparent var(--hole),#000 calc(var(--hole) + 10%));mask-image:radial-gradient(circle at 50% 46%,transparent 0,transparent var(--hole),#000 calc(var(--hole) + 10%))}';
  document.head.appendChild(holeStyle);

  // 就绪 = WebGL 首帧已渲染 + 五段场景几何体均构建完成
  function geometryReady() {
    return !!(world && world.gate && world.corridor && world.pavilion && world.gallery && lanternSwarm);
  }

  const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
  const easeInOut = (t) => t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

  // 推镜：从更远更高的"蚀口中的剪影"推进到正常入园机位 cameraKeys[0]，
  // 终点与入园机位完全一致，转场结束时不会跳变。
  const INTRO_FROM_POS = new THREE.Vector3(0, 8.6, 66);
  const INTRO_FROM_LOOK = new THREE.Vector3(0, 6.4, 18);
  const INTRO_TO_POS = cameraKeys[0].pos.clone();
  const INTRO_TO_LOOK = cameraKeys[0].look.clone();
  const tmpIntroLook = new THREE.Vector3();

  function setLightScale(scale) {
    // 线稿用曝光压暗成剪影，实体灯光同步淡入淡出，二者一起"亮起"。
    renderer.toneMappingExposure = 0.16 + (1.08 - 0.16) * scale;
    for (let i = 0; i < sceneLights.length; i += 1) {
      sceneLights[i].intensity = lightBase[i] * scale;
    }
  }

  let introStarted = false;
  let revealStart = 0;

  function finishIntro() {
    state.introCamera = null;
    state.introActive = false;
    loader.style.setProperty('--hole', '100%');
    loader.classList.add('is-hidden');
    if (skipHint) skipHint.hidden = true;
    setLightScale(1);
    state.ready = true;
    // 加载阶段帧率不作数：进入可操作状态后重置采样（不清零降档档位以外的东西）。
    resetPerfSample();
    applyPixelRatio();
    updateSceneUI('entry', true);
    if(new URLSearchParams(location.search).has('journal')){
      state.entered=true;state.progress=state.targetProgress=.106;
      state.doorAngle=state.doorTarget=1;state.cameraSnap=true;
      updateSceneUI('entry', true);
    }
  }

  function runTransition(now) {
    if (!introStarted) {
      revealStart = now;
      introStarted = true;
      state.introActive = true;
      loader.classList.add('is-revealing');
      if (window.MoonReveal) window.MoonReveal.begin();
      setLightScale(0.12); // 压暗成月夜剪影
    }
    const t = now - revealStart;

    // 月面咬合 0..0.9s（蚀口方向右上，与挖洞中心衔接）
    const eclipse = Math.min(1, t / ECLIPSE_MS);
    if (window.MoonReveal) window.MoonReveal.setEclipse(easeInOut(eclipse));

    // 透出 + 推镜 0.6..1.4s：洞从中心扩大，园林由剪影渐亮，相机推近朱门
    const push = Math.min(1, Math.max(0, (t - 600) / PUSH_MS));
    if (push > 0) {
      const e = easeInOut(push);
      // 洞半径从 0 扩到 130%（覆盖全屏），保证无黑屏断层
      loader.style.setProperty('--hole', `${(e * 130).toFixed(2)}%`);
      setLightScale(0.12 + 0.88 * e);

      state.introCamera = {
        pos: new THREE.Vector3().lerpVectors(INTRO_FROM_POS, INTRO_TO_POS, easeOutCubic(push)),
        look: tmpIntroLook.copy(INTRO_FROM_LOOK).lerp(INTRO_TO_LOOK, easeOutCubic(push)).clone()
      };
    }

    if (skipRequested || t >= 600 + PUSH_MS + 260) {
      finishIntro();
      return;
    }
    requestAnimationFrame(runTransition);
  }

  // 首屏加载阶段把三个房间一次性建好（仍由月相加载页盖着），之后推门进房即开即用。
  let prewarmStarted = false;
  function startPrewarm() {
    if (prewarmStarted) return;
    prewarmStarted = true;
    const veil = document.getElementById('warmVeil');
    if (veil) veil.classList.add('is-on');
    for (const k of ['gallery', 'lantern', 'pond']) {
      try { if (rooms[k] && typeof rooms[k].prepare === 'function') rooms[k].prepare(); } catch (e) { /* 单个房间预备失败不阻塞其余 */ }
    }
  }
  function prewarmCount() {
    let n = 0;
    for (const k of ['gallery', 'lantern', 'pond']) if (rooms[k] && rooms[k].ready()) n += 1;
    return n;
  }
  function waitReady(now) {
    if (introStarted) return;
    const elapsed = now - loadStarted;
    const geo = state.firstFrameDone && geometryReady();
    if (geo) startPrewarm();
    const warmed = prewarmCount() === 3;
    const ready = geo && elapsed >= INTRO_MIN && warmed;
    // 房间构建比原本的 8 秒上限长：等到三个房间全部就绪（或判失败）才离开加载页，兜底上限 120 秒，避免未建好的房间被带入园中。
    const maxWait = prewarmStarted ? 120000 : INTRO_MAX;
    if ((skipRequested && (warmed || elapsed >= maxWait)) || ready || elapsed >= maxWait) {
      const veil = document.getElementById('warmVeil');
      if (veil) veil.classList.remove('is-on');
      runTransition(now);
    } else {
      requestAnimationFrame(waitReady);
    }
  }

  // 点击 / 空格 / Enter 直接跳过：未开始则立即起转场并开始，进行中则标记跳过。
  function requestSkip() {
    skipRequested = true;
  }

  requestAnimationFrame(waitReady);
})();
