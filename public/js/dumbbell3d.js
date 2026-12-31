/* ============================================================================
   IRONFORGE FITNESS — Photorealistic PBR 3D Dumbbell (Three.js)
   Features: Procedural Studio Environment Map (PMREM), Ergonomic Lathe Chrome
   Shaft, Diamond Knurl Bump/Roughness Map, Beveled Extruded Urethane Hex Heads,
   and Engraved Anodized End-Caps.
   ============================================================================ */

window.IronForgeDumbbell3D = (() => {
  function createStudioEnvironment(renderer) {
    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();

    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x09090d);

    // Overhead softbox panels for crisp metallic chrome highlights
    const topStrip = new THREE.Mesh(
      new THREE.PlaneGeometry(18, 4),
      new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide })
    );
    topStrip.position.set(0, 7, 1);
    topStrip.rotation.x = Math.PI / 2;
    envScene.add(topStrip);

    // Side warm neon-orange architectural strip reflection
    const orangeStrip = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 2.2),
      new THREE.MeshBasicMaterial({ color: 0xff6a2b, side: THREE.DoubleSide })
    );
    orangeStrip.position.set(-7, 1.5, 3);
    orangeStrip.rotation.y = Math.PI / 2;
    envScene.add(orangeStrip);

    // Right cool steel fill panel
    const coolStrip = new THREE.Mesh(
      new THREE.PlaneGeometry(12, 5),
      new THREE.MeshBasicMaterial({ color: 0x9cb4d8, side: THREE.DoubleSide })
    );
    coolStrip.position.set(7.5, 2, 2);
    coolStrip.rotation.y = -Math.PI / 2;
    envScene.add(coolStrip);

    // Subtle floor bounce
    const floorBounce = new THREE.Mesh(
      new THREE.PlaneGeometry(20, 20),
      new THREE.MeshBasicMaterial({ color: 0x1a1a22, side: THREE.DoubleSide })
    );
    floorBounce.position.set(0, -6, 0);
    floorBounce.rotation.x = -Math.PI / 2;
    envScene.add(floorBounce);

    const envRT = pmrem.fromScene(envScene, 0.035);
    pmrem.dispose();
    return envRT.texture;
  }

  function createKnurlTextures() {
    const size = 256;
    const bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = size;
    bumpCanvas.height = size;
    const bctx = bumpCanvas.getContext('2d');

    bctx.fillStyle = '#555';
    bctx.fillRect(0, 0, size, size);

    const step = 16;
    bctx.strokeStyle = '#e8e8e8';
    bctx.lineWidth = 3;
    for (let i = -size; i < size * 2; i += step) {
      bctx.beginPath();
      bctx.moveTo(i, 0);
      bctx.lineTo(i + size, size);
      bctx.stroke();

      bctx.beginPath();
      bctx.moveTo(i, size);
      bctx.lineTo(i + size, 0);
      bctx.stroke();
    }

    // Subtle groove shadow lines
    bctx.strokeStyle = '#181818';
    bctx.lineWidth = 1.2;
    for (let i = -size; i < size * 2; i += step) {
      bctx.beginPath();
      bctx.moveTo(i + step / 2, 0);
      bctx.lineTo(i + size + step / 2, size);
      bctx.stroke();
    }

    const bumpMap = new THREE.CanvasTexture(bumpCanvas);
    bumpMap.wrapS = THREE.RepeatWrapping;
    bumpMap.wrapT = THREE.RepeatWrapping;
    bumpMap.repeat.set(6, 3);
    return bumpMap;
  }

  function createRubberGrainTexture() {
    const size = 256;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    const imgData = ctx.createImageData(size, size);
    for (let i = 0; i < imgData.data.length; i += 4) {
      const v = 110 + Math.floor(Math.random() * 55);
      imgData.data[i] = v;
      imgData.data[i + 1] = v;
      imgData.data[i + 2] = v + 4;
      imgData.data[i + 3] = 255;
    }
    ctx.putImageData(imgData, 0, 0);
    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 3);
    return tex;
  }

  function createEndCapTexture() {
    const size = 512;
    const c = document.createElement('canvas');
    c.width = size;
    c.height = size;
    const ctx = c.getContext('2d');
    const cx = size / 2;
    const cy = size / 2;

    // Brushed gunmetal radial base
    const grad = ctx.createRadialGradient(cx, cy, 20, cx, cy, cx);
    grad.addColorStop(0, '#23252d');
    grad.addColorStop(0.72, '#14151a');
    grad.addColorStop(1, '#0b0b0e');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Machined anodized orange ring
    ctx.beginPath();
    ctx.arc(cx, cy, 198, 0, Math.PI * 2);
    ctx.strokeStyle = '#ff5a1f';
    ctx.lineWidth = 10;
    ctx.stroke();

    // Inner subtle metallic ring
    ctx.beginPath();
    ctx.arc(cx, cy, 166, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Weight Marking
    ctx.fillStyle = '#f2f2f5';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 112px Arial, sans-serif';
    ctx.fillText('45', cx, cy - 16);

    ctx.fillStyle = '#ff5a1f';
    ctx.font = 'bold 34px Arial, sans-serif';
    ctx.fillText('LBS', cx, cy + 62);

    ctx.fillStyle = '#8b8d9c';
    ctx.font = 'bold 22px Arial, sans-serif';
    ctx.fillText('IRONFORGE PRO', cx, cy - 115);

    const tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    return tex;
  }

  function createBeveledHexPlate(radius, depth, bevelSize = 0.08) {
    const shape = new THREE.Shape();
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2 + Math.PI / 6;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      if (i === 0) shape.moveTo(x, y);
      else shape.lineTo(x, y);
    }
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: true,
      bevelThickness: bevelSize,
      bevelSize,
      bevelSegments: 4,
      curveSegments: 1
    });
    // Center geometry at origin and orient extrusion along X-axis
    geo.center();
    geo.rotateY(Math.PI / 2);
    return geo;
  }

  function init(containerId = 'dumbbell-stage') {
    const container = document.getElementById(containerId);
    if (!container || typeof THREE === 'undefined') return;

    const width = container.clientWidth || 440;
    const height = container.clientHeight || 340;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 100);
    camera.position.set(0, 0.4, 7.6);

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.outputEncoding = THREE.sRGBEncoding;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Real PBR Studio Reflections
    scene.environment = createStudioEnvironment(renderer);

    // Focused Key + Rim Lights
    const keyLight = new THREE.DirectionalLight(0xfff8f0, 1.8);
    keyLight.position.set(5, 7, 6);
    scene.add(keyLight);

    const orangeRim = new THREE.PointLight(0xff5a1f, 2.8, 15);
    orangeRim.position.set(-4.5, 1.5, 3.2);
    scene.add(orangeRim);

    const coolBack = new THREE.DirectionalLight(0xaec8ff, 1.1);
    coolBack.position.set(4, -2, -5);
    scene.add(coolBack);

    const knurlBump = createKnurlTextures();
    const rubberGrain = createRubberGrainTexture();
    const endCapTex = createEndCapTexture();

    // PBR Materials
    const chromeSteelMat = new THREE.MeshStandardMaterial({
      color: 0xdde2ea,
      metalness: 0.96,
      roughness: 0.14,
      envMapIntensity: 1.45
    });

    const knurledSteelMat = new THREE.MeshStandardMaterial({
      color: 0xbac2cf,
      metalness: 0.92,
      roughness: 0.34,
      bumpMap: knurlBump,
      bumpScale: 0.032,
      envMapIntensity: 1.25
    });

    const urethaneRubberMat = new THREE.MeshStandardMaterial({
      color: 0x16171d,
      metalness: 0.08,
      roughness: 0.68,
      bumpMap: rubberGrain,
      bumpScale: 0.015,
      roughnessMap: rubberGrain,
      envMapIntensity: 0.75
    });

    const anodizedOrangeMat = new THREE.MeshStandardMaterial({
      color: 0xff5a1f,
      metalness: 0.78,
      roughness: 0.24,
      emissive: 0xff3b00,
      emissiveIntensity: 0.18,
      envMapIntensity: 1.3
    });

    const endCapMat = new THREE.MeshStandardMaterial({
      map: endCapTex,
      metalness: 0.72,
      roughness: 0.32,
      envMapIntensity: 1.1
    });

    const dumbbell = new THREE.Group();

    // 1. Ergonomic Contoured Chrome Handle (LatheGeometry rotated onto X-axis)
    const lathePts = [];
    const halfSpan = 1.18;
    const steps = 32;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const y = -halfSpan + t * (halfSpan * 2);
      // Slight ergonomic palm swell in the middle, tapered neck near collars
      const swell = Math.cos((t - 0.5) * Math.PI) * 0.038;
      const collarFlare = Math.pow(Math.abs(t - 0.5) * 2, 6) * 0.14;
      const r = 0.155 + swell + collarFlare;
      lathePts.push(new THREE.Vector2(r, y));
    }
    const handleGeo = new THREE.LatheGeometry(lathePts, 40);
    handleGeo.rotateZ(Math.PI / 2);
    const handleMesh = new THREE.Mesh(handleGeo, chromeSteelMat);
    dumbbell.add(handleMesh);

    // 2. Central Diamond-Knurled Grip Sleeve
    const knurlPts = [];
    const kHalf = 0.66;
    for (let i = 0; i <= 20; i++) {
      const t = i / 20;
      const y = -kHalf + t * (kHalf * 2);
      const r = 0.168 + Math.cos((t - 0.5) * Math.PI) * 0.036;
      knurlPts.push(new THREE.Vector2(r, y));
    }
    const knurlGeo = new THREE.LatheGeometry(knurlPts, 40);
    knurlGeo.rotateZ(Math.PI / 2);
    const knurlMesh = new THREE.Mesh(knurlGeo, knurledSteelMat);
    dumbbell.add(knurlMesh);

    // Machined chamfered grip divider rings
    [-0.68, 0.68].forEach(x => {
      const divGeo = new THREE.TorusGeometry(0.172, 0.015, 16, 40);
      divGeo.rotateY(Math.PI / 2);
      const div = new THREE.Mesh(divGeo, anodizedOrangeMat);
      div.position.x = x;
      dumbbell.add(div);
    });

    // 3. Build Realistic Beveled Hex Heads on Both Sides
    function buildHexHead(sign) {
      const head = new THREE.Group();

      // Machined steel shoulder collar
      const collarGeo = new THREE.CylinderGeometry(0.38, 0.31, 0.16, 36);
      collarGeo.rotateZ(Math.PI / 2);
      const collar = new THREE.Mesh(collarGeo, chromeSteelMat);
      collar.position.x = sign * 1.18;
      head.add(collar);

      // Thin anodized orange precision washer
      const trimGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.035, 36);
      trimGeo.rotateZ(Math.PI / 2);
      const trim = new THREE.Mesh(trimGeo, anodizedOrangeMat);
      trim.position.x = sign * 1.27;
      head.add(trim);

      // Heavy Beveled Rubber Hex Block
      const hexGeo = createBeveledHexPlate(0.94, 0.72, 0.09);
      const hexMesh = new THREE.Mesh(hexGeo, urethaneRubberMat);
      hexMesh.position.x = sign * 1.72;
      head.add(hexMesh);

      // Recessed Circular End-Cap with Engraved 45 LBS Badge
      const capRimGeo = new THREE.CylinderGeometry(0.56, 0.62, 0.05, 40);
      capRimGeo.rotateZ(Math.PI / 2);
      const capRim = new THREE.Mesh(capRimGeo, chromeSteelMat);
      capRim.position.x = sign * 2.16;
      head.add(capRim);

      const faceGeo = new THREE.CircleGeometry(0.53, 40);
      faceGeo.rotateY(sign > 0 ? Math.PI / 2 : -Math.PI / 2);
      const faceMesh = new THREE.Mesh(faceGeo, endCapMat);
      faceMesh.position.x = sign * 2.188;
      head.add(faceMesh);

      return head;
    }

    dumbbell.add(buildHexHead(1));
    dumbbell.add(buildHexHead(-1));

    // Initial poised studio angle
    dumbbell.rotation.set(0.32, -0.58, 0.14);
    scene.add(dumbbell);

    // Interactive Drag & Hover Physics
    let isDragging = false;
    let isHovering = false;
    let prevX = 0;
    let prevY = 0;
    let velX = 0;
    let velY = 0.0065;
    let targetScale = 1;
    let mouseNormX = 0;
    let mouseNormY = 0;

    const dom = renderer.domElement;
    dom.style.cursor = 'grab';

    dom.addEventListener('pointerdown', e => {
      isDragging = true;
      prevX = e.clientX;
      prevY = e.clientY;
      dom.style.cursor = 'grabbing';
    });

    window.addEventListener('pointerup', () => {
      isDragging = false;
      dom.style.cursor = 'grab';
    });

    window.addEventListener('pointermove', e => {
      const rect = dom.getBoundingClientRect();
      mouseNormX = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
      mouseNormY = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;

      if (isDragging) {
        const dx = e.clientX - prevX;
        const dy = e.clientY - prevY;
        velY = dx * 0.0085;
        velX = dy * 0.0065;
        prevX = e.clientX;
        prevY = e.clientY;
      }
    });

    dom.addEventListener('mouseenter', () => {
      isHovering = true;
      targetScale = 1.05;
    });
    dom.addEventListener('mouseleave', () => {
      isHovering = false;
      targetScale = 1;
    });

    window.addEventListener('resize', () => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (!w || !h) return;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });

    let t = 0;
    function animate() {
      requestAnimationFrame(animate);
      if (document.hidden) return;
      t += 0.022;

      dumbbell.position.y = Math.sin(t) * 0.11;
      dumbbell.rotation.y += velY;
      dumbbell.rotation.x += velX;

      if (!isDragging) {
        velY = velY * 0.96 + 0.0055 * 0.04;
        velX *= 0.92;
        if (isHovering) {
          dumbbell.rotation.x += (0.32 + mouseNormY * 0.32 - dumbbell.rotation.x) * 0.04;
          dumbbell.rotation.z += (0.14 - mouseNormX * 0.14 - dumbbell.rotation.z) * 0.04;
        }
      }

      const s = dumbbell.scale.x + (targetScale - dumbbell.scale.x) * 0.1;
      dumbbell.scale.setScalar(s);
      orangeRim.intensity = isHovering ? 3.8 : 2.8;

      renderer.render(scene, camera);
    }
    animate();
  }

  return { init };
})();
