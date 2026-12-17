'use strict';

function updateSimulation(dt) {
  if (useThreeJS) updateExtras(dt);
  updateFieldcraft(dt);
  if (state.fireCooldown > 0) state.fireCooldown = Math.max(0, state.fireCooldown - dt);
  if (state.recoilKick > 0) state.recoilKick = Math.max(0, state.recoilKick - dt * 1.15);

  updateHitmarkerVisuals(dt);

  const spec = getActiveWeaponSpec();
  if (spec.isBow && state.bowDrawing) {
    state.bowCharge = Math.min(1, state.bowCharge + dt * 1.55);
  }

  if (state.isReloading) {
    state.reloadTimer -= dt;
    const wId = getActiveWeaponId();
    if (wId === 'mossberg500' || wId === 'remington700') {
      const total = Math.max(0.1, state.reloadDuration);
      const p = Math.min(1, Math.max(0, 1 - state.reloadTimer / total));
      if (p > 0.14 && p < 0.88) {
        const targetAmmo = Math.min(spec.magSize, spec.magSize - state.reloadShellsToLoad + Math.floor(((p - 0.14) / 0.74) * state.reloadShellsToLoad));
        if (targetAmmo > state.ammo[wId]) {
          state.ammo[wId] = targetAmmo;
          playSound('shell');
        }
      }
    }
    if (state.reloadTimer <= 0) {
      state.isReloading = false;
      state.ammo[wId] = spec.magSize;
    }
  }

  const moveMag = Math.hypot(input.joyX, input.joyY);
  const nowSec = performance.now() * 0.001;

  if (swayTrees.length > 0) {
    for (let i = 0; i < swayTrees.length; i++) {
      const st = swayTrees[i];
      st.canopy.rotation.z = Math.sin(nowSec * 1.15 + st.phase) * 0.022;
    }
  }

  // Керування квадроциклом ATV з синхронним поворотом камери гравця разом з кермом
  if (state.ridingAtv) {
    const throttle = -input.joyY;
    const steer = -input.joyX;
    const maxAtvSpeed = 23.5;

    if (Math.abs(throttle) > 0.05) {
      atv.speed += throttle * 20.0 * dt;
    } else {
      atv.speed *= Math.pow(0.18, dt);
    }
    atv.speed = Math.max(-9.0, Math.min(maxAtvSpeed, atv.speed));

    if (Math.abs(atv.speed) > 0.25 && Math.abs(steer) > 0.04) {
      const dirSign = atv.speed >= 0 ? 1 : -1;
      const dYaw = steer * 1.85 * dirSign * dt;
      atv.yaw += dYaw;
      // Камера гравця автоматично довертається в бік повороту квадроцикла!
      player.yaw += dYaw;
    }

    const nextAx = atv.pos.x - Math.sin(atv.yaw) * atv.speed * dt;
    const nextAz = atv.pos.z - Math.cos(atv.yaw) * atv.speed * dt;
    const clampedAx = Math.max(-PLAYER_BORDER, Math.min(PLAYER_BORDER, nextAx));
    const clampedAz = Math.max(-PLAYER_BORDER, Math.min(PLAYER_BORDER, nextAz));

    const colA = resolveHorizontalCollisions(clampedAx, clampedAz, 1.3);
    atv.pos.x = colA.x;
    atv.pos.z = colA.z;
    atv.pos.y = getTerrainHeight(atv.pos.x, atv.pos.z);

    player.pos.x = atv.pos.x + Math.sin(atv.yaw) * 0.18;
    player.pos.z = atv.pos.z + Math.cos(atv.yaw) * 0.18;
    player.pos.y = atv.pos.y + 0.56;
    player.currentEyeOffset = 1.15;
    player.currentNoise = Math.min(1, 0.35 + (Math.abs(atv.speed) / maxAtvSpeed) * 0.65);

    if (atv.mesh) {
      atv.mesh.position.set(atv.pos.x, atv.pos.y, atv.pos.z);
      atv.mesh.rotation.y = atv.yaw;
      atv.wheelSpin -= atv.speed * dt * 2.6;
      atv.wheels.forEach((w, idx) => {
        w.rotation.x = atv.wheelSpin;
        if (idx < 2) w.rotation.y = steer * 0.36;
      });
    }

    if (atvEngineOsc && atvEngineGain && audioCtx && settings.soundEnabled) {
      atvEngineOsc.frequency.setTargetAtTime(42 + Math.abs(atv.speed) * 4.2, audioCtx.currentTime, 0.08);
      atvEngineGain.gain.setTargetAtTime(0.045 + (Math.abs(atv.speed) / maxAtvSpeed) * 0.05, audioCtx.currentTime, 0.08);
    }
  } else {
    if (atvEngineGain && audioCtx) {
      atvEngineGain.gain.setTargetAtTime(0.0001, audioCtx.currentTime, 0.08);
    }

    const forwardX = -Math.sin(player.yaw);
    const forwardZ = -Math.cos(player.yaw);
    const rightX = Math.cos(player.yaw);
    const rightZ = -Math.sin(player.yaw);

    const isSprinting = moveMag > 0.86 && !state.isCrouching && !state.isAiming && !state.binocularsActive && player.stamina > 6;
    const speed = prone ? 1.1 : state.isCrouching ? 2.8 : (state.isAiming || state.binocularsActive ? 3.5 : (isSprinting ? 8.0 : 5.4));

    if (isSprinting) {
      player.stamina = Math.max(0, player.stamina - 16 * dt);
    } else {
      player.stamina = Math.min(100, player.stamina + 20 * dt);
    }

    const moveForward = -input.joyY;
    const moveRight = input.joyX;

    const nextX = player.pos.x + (forwardX * moveForward + rightX * moveRight) * speed * dt;
    const nextZ = player.pos.z + (forwardZ * moveForward + rightZ * moveRight) * speed * dt;

    const clampedX = Math.max(-PLAYER_BORDER, Math.min(PLAYER_BORDER, nextX));
    const clampedZ = Math.max(-PLAYER_BORDER, Math.min(PLAYER_BORDER, nextZ));

    const colP = heli ? { x: clampedX, z: clampedZ } : resolveHorizontalCollisions(clampedX, clampedZ, 0.45);
    player.pos.x = colP.x;
    player.pos.z = colP.z;

    const targetNoise = moveMag < 0.08 ? 0.05 : (state.isCrouching ? 0.16 : (isSprinting ? 0.78 : 0.42));
    player.currentNoise += (targetNoise - player.currentNoise) * Math.min(1, dt * 6);

    if (moveMag > 0.15 && player.onGround) {
      player.stepTimer -= dt * (isSprinting ? 1.55 : 1.0);
      if (player.stepTimer <= 0) {
        player.stepTimer = 0.46;
        playSound('step');
      }
    }

    const terrainY = getTerrainHeight(player.pos.x, player.pos.z);
    const tankY = getTankSurfaceHeight(player.pos.x, player.pos.z);
    const towerWalk = getTowerWalkHeight(player.pos.x, player.pos.z);
    const towerSurfaceY = towerWalk && towerWalk.y <= player.pos.y + 0.7 ? towerWalk.y : -999;
    const floorY = Math.max(terrainY, tankY, towerSurfaceY);

    if (towerWalk && towerWalk.onDeck && Math.abs(player.pos.y - towerWalk.y) < 0.5) {
      state.activeTowerId = towerWalk.tower.id;
    } else if (state.activeTowerId !== null && (!towerWalk || Math.abs(player.pos.y - towerWalk.y) > 0.7)) {
      state.activeTowerId = null;
    }

    if (heli) { player.pos.y += (terrainY + 22 - player.pos.y) * Math.min(1, dt); player.vel.y = 0; } else {
    player.vel.y -= 23.0 * dt;
    player.pos.y += player.vel.y * dt;
    if (player.pos.y <= floorY) {
      player.pos.y = floorY;
      player.vel.y = 0;
      player.onGround = true;
    } else {
      player.onGround = false;
    }
    }

    const targetEye = prone ? 0.42 : player.eyeHeight;
    player.currentEyeOffset += (targetEye - player.currentEyeOffset) * Math.min(1, dt * 12);
  }

  if (useThreeJS && camera) {
    const recoilPitch = state.recoilKick * 0.11;
    camera.position.set(player.pos.x, player.pos.y + player.currentEyeOffset, player.pos.z);
    camera.rotation.y = player.yaw;
    camera.rotation.x = player.pitch + recoilPitch;

    let targetFov = 72;
    if (state.binocularsActive) {
      targetFov = 72 / state.binoZoom;
    } else if (state.isAiming && !(state.upgrades[getActiveWeaponId()] && state.upgrades[getActiveWeaponId()].scope)) {
      targetFov = 58;
    }
    camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 16);
    camera.updateProjectionMatrix();

    if (scopeCamera) {
      scopeCamera.position.copy(camera.position);
      scopeCamera.rotation.set(camera.rotation.x, camera.rotation.y, 0, 'YXZ');
      const scopedFov = Math.max(2.5, spec.scopeFov / state.pipZoomMult);
      if (Math.abs(scopeCamera.fov - scopedFov) > 0.05) {
        scopeCamera.fov = scopedFov;
        scopeCamera.updateProjectionMatrix();
      }
    }

    if (sunLight) {
      sunLight.position.set(player.pos.x + 62, player.pos.y + (state.timeOfDay === 'day' ? 48 : 28), player.pos.z + 44);
      if (skyDome) skyDome.material.uniforms.time.value = nowSec;
      sunLight.target.position.set(player.pos.x, player.pos.y, player.pos.z);
      sunLight.target.updateMatrixWorld();
    }
    if (skyDome) {
      skyDome.position.set(player.pos.x, 0, player.pos.z);
    }

    if (!state.ridingAtv && !state.binocularsActive) {
      animateFirstPersonWeaponAndHands(dt, moveMag);
      updateWeaponFeel(dt, moveMag);
      updateCasings(dt);
      document.getElementById('center-dot').style.display = state.isAiming ? 'none' : 'block';
    }

    if (state.weather === 'rain') {
      for (let i = 0; i < rainDrops.length; i++) {
        const d = rainDrops[i];
        if (d.position.y < player.pos.y - 1 || Math.hypot(d.position.x - player.pos.x, d.position.z - player.pos.z) > 26) {
          d.position.set(
            player.pos.x + (Math.random() - 0.5) * 34,
            player.pos.y + 10 + Math.random() * 12,
            player.pos.z + (Math.random() - 0.5) * 34
          );
        } else {
          d.position.y -= 28 * dt;
        }
      }
    }
  }

  if (state.binocularsActive && useThreeJS && window.THREE) {
    const distEl = document.getElementById('bino-dist-readout');
    if (distEl) {
      const cosP = Math.cos(player.pitch);
      const dx = -Math.sin(player.yaw) * cosP;
      const dy = Math.sin(player.pitch);
      const dz = -Math.cos(player.yaw) * cosP;
      let foundDist = null;
      animals.forEach((a) => {
        if (a.collected) return;
        const vx = a.pos.x - player.pos.x;
        const vy = (a.pos.y + 0.8) - (player.pos.y + player.currentEyeOffset);
        const vz = a.pos.z - player.pos.z;
        const proj = vx * dx + vy * dy + vz * dz;
        if (proj > 2 && proj < 350) {
          const perp = Math.hypot(vx - dx * proj, vy - dy * proj, vz - dz * proj);
          if (perp < a.spec.hitRadius * 2.2 && (foundDist === null || proj < foundDist)) {
            foundDist = Math.round(proj);
          }
        }
      });
      distEl.textContent = foundDist ? `${foundDist} м` : '--- м';
    }
  }

  for (let i = bloodDecals.length - 1; i >= 0; i--) {
    bloodDecals[i].timer -= dt;
    if (bloodDecals[i].timer <= 0) {
      if (bloodDecals[i].mesh && scene) scene.remove(bloodDecals[i].mesh);
      bloodDecals.splice(i, 1);
    }
  }

  for (let i = projectiles.length - 1; i >= 0; i--) {
    const p = projectiles[i];
    p.life -= dt;
    const prevX = p.pos.x;
    const prevY = p.pos.y;
    const prevZ = p.pos.z;

    p.vel.y -= p.gravity * dt;
    p.pos.x += p.vel.x * dt;
    p.pos.y += p.vel.y * dt;
    p.pos.z += p.vel.z * dt;

    if (p.mesh) {
      p.mesh.position.set(p.pos.x, p.pos.y, p.pos.z);
      p.mesh.lookAt(p.pos.x + p.vel.x, p.pos.y + p.vel.y, p.pos.z + p.vel.z);
    }

    let hitSomething = false;
    if (!p.splashed && prevY > -0.65 && p.pos.y <= -0.65 && CANALS.some((c) => Math.abs(p.pos.x - canalX(c, p.pos.z)) < 7)) {
      p.splashed = true;
      splash(p.pos.x, p.pos.z);
    }

    for (let j = 0; j < animals.length; j++) {
      const a = animals[j];
      if (!a.alive) continue;
      const sc = a.spec.scale;
      const rBody = a.spec.hitRadius * 1.15;
      const dChest = distPointToSegment3D(a.pos.x, a.pos.y + 0.65 * sc, a.pos.z, prevX, prevY, prevZ, p.pos.x, p.pos.y, p.pos.z);
      const fwdX = Math.sin(a.yaw) * 0.55 * sc;
      const fwdZ = Math.cos(a.yaw) * 0.55 * sc;
      const dHead = distPointToSegment3D(a.pos.x + fwdX, a.pos.y + 0.85 * sc, a.pos.z + fwdZ, prevX, prevY, prevZ, p.pos.x, p.pos.y, p.pos.z);

      if (dChest <= rBody || dHead <= rBody * 0.85) {
        const organs = traceOrgans(a, prevX, prevY, prevZ, p.pos.x, p.pos.y, p.pos.z);
        const fatal = organs.includes('brain') || organs.includes('spine');
        const share = getActiveWeaponSpec().pellets > 1 ? 0.35 : 1;
        a.shot = organs.includes('brain') ? 'head' : (organs.includes('heart') || organs.includes('lungs') ? 'vital' : 'body');
        a.hp -= fatal ? a.maxHp * 2 : p.damage * 0.3;
        a.bleeding += a.maxHp * share * organs.reduce((sum, o) => sum + ORGANS[o].bleed, 0);
        hitSomething = true;
        spawnBloodSplatterOnGround(a.pos.x, a.pos.z);
        if (a.hp <= 0) {
          killAnimal(a, fatal ? 'миттєва смерть' : 'важкі травми');
        } else {
          a.aiState = (a.spec.aggressive && !organs.includes('lungs')) ? 'charge' : 'flee';
          a.aiTimer = 8;
          showToast('Є влучання');
        }
        break;
      }
    }

    if (!hitSomething) {
      for (let k = 0; k < birds.length; k++) {
        const b = birds[k];
        if (!b.alive) continue;
        const dBird = distPointToSegment3D(b.pos.x, b.pos.y, b.pos.z, prevX, prevY, prevZ, p.pos.x, p.pos.y, p.pos.z);
        if (dBird <= b.spec.hitRadius) {
          b.hp -= p.damage;
          if (b.spec.type === 'duck') flushDuckFlock(b.flockId);
          hitSomething = true;
          if (b.hp <= 0) {
            b.hp = 0;
            b.alive = false;
            if (b.mesh) b.mesh.rotation.z = Math.PI;
            triggerStandoffHitmarker(true);
          } else {
            triggerStandoffHitmarker(false);
          }
          break;
        }
      }
    }

    const groundY = getTerrainHeight(p.pos.x, p.pos.z);
    if (hitSomething || p.pos.y <= groundY || p.life <= 0) {
      if (p.mesh && scene) scene.remove(p.mesh);
      projectiles.splice(i, 1);
    }
  }

  for (let i = baits.length - 1; i >= 0; i--) {
    baits[i].timer -= dt;
    if (baits[i].timer <= 0) {
      if (baits[i].mesh && scene) scene.remove(baits[i].mesh);
      baits.splice(i, 1);
    }
  }

  birds.forEach((b) => {
    if (!b.alive) {
      const gy = getTerrainHeight(b.pos.x, b.pos.z) + 0.14;
      if (b.pos.y > gy) {
        b.pos.y = Math.max(gy, b.pos.y - 11.5 * dt);
        if (b.mesh) {
          b.mesh.position.set(b.pos.x, b.pos.y, b.pos.z);
          b.mesh.rotation.x += dt * 4.5;
        }
      }
      return;
    }

    if (b.swim) {
      const dist = Math.hypot(b.pos.x - player.pos.x, b.pos.z - player.pos.z);
      // підхід близько — вся зграя злітає
      if (dist < 10) {
        flushDuckFlock(b.flockId);
      } else if (false) {
        // у радіусі 20 м будь-який гучний шум (ходьба / постріл) — зліт зграї
        flushDuckFlock(b.flockId);
      }
      if (b.swim) {
        b.pos.y = -0.55;
        if (b.mesh) {
          b.mesh.position.set(b.pos.x, b.pos.y, b.pos.z);
          if (b.wingL) b.wingL.rotation.z = 0;
          if (b.wingR) b.wingR.rotation.z = 0;
        }
        return;
      }
    }
    b.turnTimer -= dt;
    if (b.turnTimer <= 0) {
      b.turnTimer = 3.5 + Math.random() * 5;
      b.yaw += (Math.random() - 0.5) * 1.1;
    }
    if (Math.abs(b.pos.x) > SOFT_BORDER - 25 || Math.abs(b.pos.z) > SOFT_BORDER - 25) {
      const toCenter = Math.atan2(-b.pos.x, -b.pos.z);
      b.yaw += Math.atan2(Math.sin(toCenter - b.yaw), Math.cos(toCenter - b.yaw)) * Math.min(1, dt * 1.8);
    }

    b.pos.x += Math.sin(b.yaw) * b.spec.speed * dt;
    b.pos.z += Math.cos(b.yaw) * b.spec.speed * dt;
    const desiredY = getTerrainHeight(b.pos.x, b.pos.z) + b.targetAlt;
    b.pos.y += (desiredY - b.pos.y) * Math.min(1, dt * 2.5);

    b.wingPhase += dt * 14.5;
    if (b.mesh) {
      b.mesh.position.set(b.pos.x, b.pos.y, b.pos.z);
      b.mesh.rotation.y = b.yaw;
      const flap = Math.sin(b.wingPhase) * 0.58;
      if (b.wingL) b.wingL.rotation.z = flap;
      if (b.wingR) b.wingR.rotation.z = -flap;
    }
  });

  animals.forEach((a) => {
    if (!a.alive) return;

    if (a.bleeding > 0) {
      a.hp -= a.bleeding * dt;
      a.bleedTimer -= dt;
      if (a.bleedTimer <= 0) {
        a.bleedTimer = 0.7;
        spawnBloodSplatterOnGround(a.pos.x, a.pos.z);
      }
      if (a.hp <= 0) {
        killAnimal(a, 'крововтрата');
        return;
      }
    }

    const dxP = player.pos.x - a.pos.x;
    const dzP = player.pos.z - a.pos.z;
    const distToPlayer = Math.hypot(dxP, dzP);
    const effectiveDetect = a.spec.detectRadius * (0.42 + player.currentNoise * 0.95) * (prone ? 0.25 : 1);

    if (distToPlayer < effectiveDetect && a.aiState !== 'charge' && state.activeTowerId === null) {
      a.aiState = 'flee';
      a.aiTimer = 5.5;
    }

    if (a.aiState === 'wander' && baits.length > 0) {
      for (let b = 0; b < baits.length; b++) {
        const dBait = Math.hypot(baits[b].pos.x - a.pos.x, baits[b].pos.z - a.pos.z);
        if (dBait < 72) {
          a.aiState = 'lured';
          a.lureTarget = baits[b].pos;
          a.aiTimer = 15;
          break;
        }
      }
    }

    a.aiTimer -= dt;
    let moveSpeed = 0;

    if (a.aiState === 'flee') {
      a.yaw = Math.atan2(a.pos.x - player.pos.x, a.pos.z - player.pos.z);
      moveSpeed = a.spec.runSpeed * (a.bleeding > 0 ? 0.76 : 1.0);
      if (a.aiTimer <= 0 && distToPlayer > 52) a.aiState = 'wander';
    } else if (a.aiState === 'charge') {
      if (state.activeTowerId !== null || state.ridingAtv) {
        a.aiState = 'flee';
        a.aiTimer = 4;
      } else {
        a.yaw = Math.atan2(dxP, dzP);
        moveSpeed = a.spec.runSpeed * 0.92;
        if (distToPlayer < 2.2) {
          a.aiState = 'flee';
          a.aiTimer = 3.5;
        }
      }
    } else if (a.aiState === 'lured' && a.lureTarget) {
      const dTarget = Math.hypot(a.lureTarget.x - a.pos.x, a.lureTarget.z - a.pos.z);
      if (dTarget > 2.5) {
        a.yaw = Math.atan2(a.lureTarget.x - a.pos.x, a.lureTarget.z - a.pos.z);
        moveSpeed = a.spec.walkSpeed * 1.15;
      } else {
        moveSpeed = 0;
      }
      if (a.aiTimer <= 0) a.aiState = 'wander';
    } else {
      if (a.aiTimer <= 0) {
        a.aiTimer = 2.5 + Math.random() * 4.5;
        if (Math.random() < 0.35) {
          a.aiState = 'idle';
        } else {
          a.aiState = 'wander';
          a.yaw += (Math.random() - 0.5) * 2.2;
        }
      }
      moveSpeed = a.aiState === 'idle' ? 0 : a.spec.walkSpeed;
    }

    if (moveSpeed > 0) {
      let nx = a.pos.x + Math.sin(a.yaw) * moveSpeed * dt;
      let nz = a.pos.z + Math.cos(a.yaw) * moveSpeed * dt;

      if (Math.abs(nx) > SOFT_BORDER || Math.abs(nz) > SOFT_BORDER) {
        a.yaw = Math.atan2(-a.pos.x, -a.pos.z);
        nx = a.pos.x + Math.sin(a.yaw) * moveSpeed * dt;
        nz = a.pos.z + Math.cos(a.yaw) * moveSpeed * dt;
      }

      if (Math.hypot(nx - BASE_POS.x, nz - BASE_POS.z) < 12) {
        a.yaw += 1.6;
      } else {
        a.pos.x = nx;
        a.pos.z = nz;
      }
      a.pos.y = getTerrainHeight(a.pos.x, a.pos.z);
      a.animPhase += dt * moveSpeed * 2.3;
    }

    if (a.mesh) {
      a.mesh.position.set(a.pos.x, a.pos.y, a.pos.z);
      a.mesh.rotation.y = a.yaw;
      const swing = moveSpeed > 0 ? Math.sin(a.animPhase) * 0.48 : 0;
      if (a.legs.length === 4) {
        a.legs[0].rotation.x = swing;
        a.legs[1].rotation.x = -swing;
        a.legs[2].rotation.x = -swing;
        a.legs[3].rotation.x = swing;
      }
      if (a.headGroup) {
        a.headGroup.rotation.x = moveSpeed === 0 && a.aiState === 'lured'
          ? 0.38
          : Math.sin(a.animPhase * 0.5) * 0.06;
      }
    }
  });
}

