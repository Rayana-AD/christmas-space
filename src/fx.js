import * as THREE from 'three';

export function createBurst(scene, color = 0xffe7a3) {
  const count = 28;
  const positions = new Float32Array(count * 3);
  const velocities = [];
  for (let i = 0; i < count; i += 1) {
    velocities.push(new THREE.Vector3((Math.random() - 0.5) * 1.6, Math.random() * 1.8, (Math.random() - 0.5) * 1.6));
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const points = new THREE.Points(
    geometry,
    new THREE.PointsMaterial({ color, size: 0.12, transparent: true, opacity: 0.95, depthWrite: false })
  );
  scene.add(points);
  return {
    points,
    life: 0.8,
    play(x, y, z) {
      this.life = 0.8;
      points.visible = true;
      points.position.set(x, y, z);
      for (let i = 0; i < count; i += 1) {
        positions[i * 3] = 0;
        positions[i * 3 + 1] = 0;
        positions[i * 3 + 2] = 0;
      }
    },
    tick(dt) {
      if (this.life <= 0) {
        points.visible = false;
        return;
      }
      this.life -= dt;
      for (let i = 0; i < count; i += 1) {
        positions[i * 3] += velocities[i].x * dt;
        positions[i * 3 + 1] += velocities[i].y * dt;
        positions[i * 3 + 2] += velocities[i].z * dt;
      }
      geometry.attributes.position.needsUpdate = true;
      points.material.opacity = Math.max(this.life, 0);
    }
  };
}

export function createMagicCircle(color) {
  const group = new THREE.Group();
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.7, 0.045, 10, 32),
    new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 1.6,
      roughness: 0.3
    })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.04;
  group.add(ring);
  const glow = new THREE.PointLight(color, 0.8, 4, 2);
  glow.position.y = 0.4;
  group.add(glow);
  group.userData.ring = ring;
  return group;
}

export function createGuideMarker() {
  const marker = new THREE.Mesh(
    new THREE.ConeGeometry(0.16, 0.36, 10),
    new THREE.MeshStandardMaterial({
      color: 0xffe7a3,
      emissive: 0xffd27a,
      emissiveIntensity: 2.2,
      roughness: 0.3
    })
  );
  marker.rotation.x = Math.PI;
  marker.visible = false;
  return marker;
}
