/* ==========================================================================
   EDORA WEBGL BACKGROUND ENGINE (THREE.JS + SHADERS + SCROLL FLYTHROUGH)
   ========================================================================== */

class EdoraWebGLBackground {
  constructor() {
    this.canvas = document.getElementById('webgl-canvas');
    if (!this.canvas || typeof THREE === 'undefined') return;

    this.init();
    this.createGrid();
    this.createParticleNetwork();
    this.createDustParticles();
    this.createVolumetricLights();
    this.create3DLiquidGlassMesh();

    this.bindEvents();
    this.animate();
  }

  init() {
    // 1. Scene setup
    this.scene = new THREE.Scene();
    this.fogColor = this.getThemeFogColor();
    this.scene.fog = new THREE.FogExp2(this.fogColor, 0.015);

    // 2. Camera setup
    this.camera = new THREE.PerspectiveCamera(
      60,
      window.innerWidth / window.innerHeight,
      0.1,
      1000
    );
    this.camera.position.set(0, 5, 45);

    // Target positions for smooth lerping
    this.targetCamZ = 45;
    this.targetCamY = 5;
    this.targetRotX = 0;
    this.targetRotY = 0;

    this.mouseX = 0;
    this.mouseY = 0;

    // 3. Renderer setup
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    // Performance detection
    this.isMobile = window.innerWidth < 768;
    this.particleCount = this.isMobile ? 120 : 280;

    // Listen to theme mutations
    this.observeThemeChanges();
  }

  getThemeFogColor() {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    return isDark ? 0x07120e : 0xfbf9f5;
  }

  observeThemeChanges() {
    const observer = new MutationObserver(() => {
      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      this.fogColor = isDark ? 0x07120e : 0xfbf9f5;
      if (this.scene && this.scene.fog) {
        this.scene.fog.color.setHex(this.fogColor);
      }
      if (this.particleMat) {
        this.particleMat.opacity = isDark ? 0.35 : 0.65;
        this.particleMat.color.setHex(isDark ? 0xebbe75 : 0xd99b36);
      }
      if (this.lineMat) {
        this.lineMat.opacity = isDark ? 0.10 : 0.16;
      }
      if (this.liquidGlassMesh) {
        this.liquidGlassMesh.visible = isDark; // 3D Liquid Glass active ONLY in Dark Mode!
      }
    });

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['data-theme']
    });
  }

  // 3D Liquid Glass Mesh (Active ONLY in Dark Mode)
  create3DLiquidGlassMesh() {
    this.glassGeo = new THREE.IcosahedronGeometry(14, 32);
    
    // Store original vertex coordinates for liquid wave calculation
    const posAttr = this.glassGeo.attributes.position;
    this.originalGlassVertices = new Float32Array(posAttr.array.length);
    this.originalGlassVertices.set(posAttr.array);

    this.glassMaterial = new THREE.MeshPhysicalMaterial({
      color: 0x163b2f,
      emissive: 0x071e16,
      roughness: 0.15,
      metalness: 0.1,
      transmission: 0.85,
      transparent: true,
      opacity: 0.85,
      ior: 1.5,
      thickness: 3.0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.1,
      wireframe: false
    });

    this.liquidGlassMesh = new THREE.Mesh(this.glassGeo, this.glassMaterial);
    this.liquidGlassMesh.position.set(0, 0, -15);
    
    // Only visible in Dark Mode! Light mode graphics remain untouched.
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    this.liquidGlassMesh.visible = isDark;

    this.scene.add(this.liquidGlassMesh);
  }

  // 1. Perspective Bending Grid Floor
  createGrid() {
    const gridHelper = new THREE.GridHelper(300, 60, 0xd99b36, 0x163b2f);
    gridHelper.position.y = -15;
    gridHelper.position.z = -50;
    
    if (gridHelper.material) {
      gridHelper.material.opacity = 0.22;
      gridHelper.material.transparent = true;
    }

    this.grid = gridHelper;
    this.scene.add(this.grid);
  }

  // 2. Neural Network Particle Constellation
  createParticleNetwork() {
    this.particleGeo = new THREE.BufferGeometry();
    const positions = new Float32Array(this.particleCount * 3);
    this.particleVelocities = [];

    for (let i = 0; i < this.particleCount; i++) {
      const x = (Math.random() - 0.5) * 120;
      const y = (Math.random() - 0.5) * 80;
      const z = (Math.random() - 0.5) * 120;

      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;

      this.particleVelocities.push({
        x: (Math.random() - 0.5) * 0.04,
        y: (Math.random() - 0.5) * 0.04,
        z: (Math.random() - 0.5) * 0.04
      });
    }

    this.particleGeo.setAttribute(
      'position',
      new THREE.BufferAttribute(positions, 3)
    );

    // Particle Texture / Shader material
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    this.particleMat = new THREE.PointsMaterial({
      color: isDark ? 0xebbe75 : 0xd99b36,
      size: this.isMobile ? 1.5 : 2.0,
      transparent: true,
      opacity: isDark ? 0.35 : 0.65,
      blending: THREE.AdditiveBlending
    });

    this.particleSystem = new THREE.Points(this.particleGeo, this.particleMat);
    this.scene.add(this.particleSystem);

    // Neural Network Line Connections
    this.maxConnections = this.isMobile ? 150 : 400;
    const linePositions = new Float32Array(this.maxConnections * 6);
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));

    this.lineMat = new THREE.LineBasicMaterial({
      color: 0x3c987b,
      transparent: true,
      opacity: isDark ? 0.10 : 0.16,
      blending: THREE.AdditiveBlending
    });

    this.networkLines = new THREE.LineSegments(lineGeo, lineMat);
    this.scene.add(this.networkLines);
  }

  // 3. Floating Atmospheric Dust
  createDustParticles() {
    const dustCount = this.isMobile ? 150 : 400;
    const dustGeo = new THREE.BufferGeometry();
    const dustPos = new Float32Array(dustCount * 3);

    for (let i = 0; i < dustCount; i++) {
      dustPos[i * 3] = (Math.random() - 0.5) * 160;
      dustPos[i * 3 + 1] = (Math.random() - 0.5) * 120;
      dustPos[i * 3 + 2] = (Math.random() - 0.5) * 160;
    }

    dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));

    const dustMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.8,
      transparent: true,
      opacity: 0.25,
      blending: THREE.AdditiveBlending
    });

    this.dustSystem = new THREE.Points(dustGeo, dustMat);
    this.scene.add(this.dustSystem);
  }

  // 4. Soft Volumetric Glowing Light Orbs
  createVolumetricLights() {
    this.amberLight = new THREE.PointLight(0xd99b36, 2.5, 90);
    this.amberLight.position.set(20, 20, -10);
    this.scene.add(this.amberLight);

    this.greenLight = new THREE.PointLight(0x1f5040, 3.0, 110);
    this.greenLight.position.set(-25, -15, -20);
    this.scene.add(this.greenLight);
  }

  bindEvents() {
    window.addEventListener('resize', () => this.onResize());

    // Mouse movement parallax
    window.addEventListener('mousemove', (e) => {
      this.mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
      this.mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
    });

    // Scroll camera flight & environment transformation
    window.addEventListener('scroll', () => {
      const scrollPercent = window.scrollY / (document.documentElement.scrollHeight - window.innerHeight);

      // Camera flies deeper into scene on scroll
      this.targetCamZ = 45 - scrollPercent * 35;
      this.targetCamY = 5 + scrollPercent * 12;

      // Lights shift color & position
      if (this.amberLight && this.greenLight) {
        this.amberLight.position.x = 20 + Math.sin(scrollPercent * Math.PI * 2) * 30;
        this.greenLight.position.y = -15 + Math.cos(scrollPercent * Math.PI * 2) * 25;
      }

      // Grid rotates/tilts with scroll position
      if (this.grid) {
        this.grid.rotation.y = scrollPercent * 0.4;
      }
    }, { passive: true });
  }

  onResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }

  animate() {
    requestAnimationFrame(() => this.animate());

    // 1. Smooth Camera Interpolation (Parallax + Scroll)
    this.targetRotY = this.mouseX * 0.08;
    this.targetRotX = -this.mouseY * 0.08;

    this.camera.position.z += (this.targetCamZ - this.camera.position.z) * 0.05;
    this.camera.position.y += (this.targetCamY - this.camera.position.y) * 0.05;
    this.camera.rotation.y += (this.targetRotY - this.camera.rotation.y) * 0.05;
    this.camera.rotation.x += (this.targetRotX - this.camera.rotation.x) * 0.05;

    // 2. Animate Particles & Neural Network
    const positions = this.particleGeo.attributes.position.array;
    let lineIdx = 0;
    const linePositions = this.networkLines.geometry.attributes.position.array;

    for (let i = 0; i < this.particleCount; i++) {
      positions[i * 3] += this.particleVelocities[i].x;
      positions[i * 3 + 1] += this.particleVelocities[i].y;
      positions[i * 3 + 2] += this.particleVelocities[i].z;

      // Bounce boundaries
      if (Math.abs(positions[i * 3]) > 60) this.particleVelocities[i].x *= -1;
      if (Math.abs(positions[i * 3 + 1]) > 40) this.particleVelocities[i].y *= -1;
      if (Math.abs(positions[i * 3 + 2]) > 60) this.particleVelocities[i].z *= -1;

      // Draw neural connections to nearby particles
      for (let j = i + 1; j < this.particleCount; j++) {
        const dx = positions[i * 3] - positions[j * 3];
        const dy = positions[i * 3 + 1] - positions[j * 3 + 1];
        const dz = positions[i * 3 + 2] - positions[j * 3 + 2];
        const distSq = dx * dx + dy * dy + dz * dz;

        if (distSq < 320 && lineIdx < this.maxConnections * 6) {
          linePositions[lineIdx++] = positions[i * 3];
          linePositions[lineIdx++] = positions[i * 3 + 1];
          linePositions[lineIdx++] = positions[i * 3 + 2];

          linePositions[lineIdx++] = positions[j * 3];
          linePositions[lineIdx++] = positions[j * 3 + 1];
          linePositions[lineIdx++] = positions[j * 3 + 2];
        }
      }
    }

    this.particleGeo.attributes.position.needsUpdate = true;
    this.networkLines.geometry.attributes.position.needsUpdate = true;

    // 3. Slow Grid & Dust Movement
    if (this.grid) this.grid.position.z += 0.05;
    if (this.grid && this.grid.position.z > 0) this.grid.position.z = -50;

    if (this.dustSystem) this.dustSystem.rotation.y += 0.0006;

    // 4. Animate 3D Liquid Glass mesh (Active ONLY in Dark Mode)
    if (this.liquidGlassMesh && this.liquidGlassMesh.visible) {
      const time = Date.now() * 0.0015;
      const posAttr = this.glassGeo.attributes.position;
      const originalPos = this.originalGlassVertices;

      for (let i = 0; i < posAttr.count; i++) {
        const u = originalPos[i * 3];
        const v = originalPos[i * 3 + 1];
        const w = originalPos[i * 3 + 2];

        // 3D Liquid wave displacement formula
        const wave = Math.sin(time * 1.5 + u * 0.22) * Math.cos(time * 1.2 + v * 0.22) * 2.2;
        
        posAttr.setXYZ(i, u + (u / 14) * wave, v + (v / 14) * wave, w + (w / 14) * wave);
      }

      posAttr.needsUpdate = true;
      this.glassGeo.computeVertexNormals();
      this.liquidGlassMesh.rotation.x += 0.003;
      this.liquidGlassMesh.rotation.y += 0.005;
    }

    this.renderer.render(this.scene, this.camera);
  }
}

// Initialize on DOM load
document.addEventListener('DOMContentLoaded', () => {
  window.edoraBackground = new EdoraWebGLBackground();
});
