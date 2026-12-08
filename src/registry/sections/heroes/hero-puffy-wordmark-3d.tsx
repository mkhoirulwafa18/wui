"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

export type PuffyMaterialFinish = "silicone" | "foil" | "corduroy" | "gummy";
export type PuffyColorway = "atelier" | "monochrome" | "blueprint" | "candy";

export interface HeroPuffyWordmark3DProps {
  /** Custom 1-2 line wordmark text (use space or newline to split rows, e.g. "WUI STUDIO") */
  text?: string;
  /** Tactile surface finish for the inflatable 3D letters */
  finish?: PuffyMaterialFinish;
  /** Curated palette for letter finishes */
  colorway?: PuffyColorway;
  /** Soft-body shape-matching stiffness (0.14 = extra squishy, 0.4 = firmer foam) */
  stiffness?: number;
  /** Editorial subtitle displayed in the bottom-left hero bar */
  subtitle?: string;
  /** Primary CTA label in the hero footer bar */
  ctaLabel?: string;
  /** Enable procedural Web Audio tactile thuds & magnetic alignment chimes */
  enableAudio?: boolean;
  /** Show top & bottom editorial hero overlays */
  showOverlay?: boolean;
  /** Optional wrapper class name */
  className?: string;
}

// ============================================================================
// 1. POLAR-DECOMPOSITION SOFT-BODY PHYSICS + MAGNETIC WORDMARK ALIGNMENT
// ============================================================================

const MAX_SPEED = 24;
const MAX_RELEASE_SPEED = 14;
const GRAB_RADIUS_MULT = 2.4;
const GRAB_STIFFNESS = 0.72;
const GRAB_MAX_STEP = 0.07;
const IMPACT_THRESHOLD = 1.25;
const IMPACT_COOLDOWN = 0.1;
const COLLISION_ITERS = 2;
const WALL_SLOPE = 1;
const WALL_EPS = 0.001;
const TEMP_MAT = new Float64Array(9);

function nextPow2(v: number): number {
  let n = 1;
  while (n < v) n <<= 1;
  return n;
}

interface Vec3Like {
  x: number;
  y: number;
  z: number;
}

interface SoftLetterBody {
  id: number;
  n: number;
  radius: number;
  pos: Float32Array;
  vel: Float32Array;
  rest: Float32Array;
  center: THREE.Vector3;
  velocity: THREE.Vector3;
  home: THREE.Vector3;
  M: THREE.Matrix3;
  R: THREE.Matrix3;
  restScale: THREE.Vector3;
  stiffness: number;
  beta: number;
  damping: number;
  impact: number;
  grounded: boolean;
  _old: Float32Array;
  _inv: Float64Array;
  _q: Float64Array;
  _inner: Uint8Array;
  _cool: number;
  _i: number;
  letterRef?: LetterInstance;
}

interface GrabHandle {
  body: SoftLetterBody;
  target: THREE.Vector3;
  count: number;
  ids: Int32Array;
  w: Float32Array;
  off: Float32Array;
}

interface PickHit {
  body: SoftLetterBody;
  index: number;
  distance: number;
  point: THREE.Vector3;
}

class SoftLetterWorld {
  halfX: number;
  halfZ: number;
  floorY: number;
  wallHeight: number;
  wallThickness: number;
  gravity: THREE.Vector3;
  substeps: number;
  friction: number;
  bodies: SoftLetterBody[] = [];
  onImpact: ((body: SoftLetterBody, strength: number) => void) | null = null;
  alignStrength = 0;

  private _nextId = 1;
  private _grab: GrabHandle | null = null;
  private _sCap = 0;
  private _impSum = new Float32Array(0);
  private _impCnt = new Int32Array(0);
  private _impMax = new Float32Array(0);
  private _floorCnt = new Int32Array(0);
  private _posArrs: Float32Array[] = [];
  private _oldArrs: Float32Array[] = [];
  private _innerArrs: Uint8Array[] = [];
  private _cenArrs: THREE.Vector3[] = [];
  private _rad = new Float32Array(0);
  private _ks = new Float64Array(0);
  private _fireB: SoftLetterBody[] = [];
  private _fireS: number[] = [];
  private _rCap = 0;
  private _tSize = 0;
  private _refBody = new Int32Array(0);
  private _refIdx = new Int32Array(0);
  private _refKey = new Int32Array(0);
  private _sorted = new Int32Array(0);
  private _cellStart = new Int32Array(0);
  private _fillPos = new Int32Array(0);
  private _box = new Float32Array(0);
  private _near: number[] = [];
  private _refCount = 0;
  private _cellInv = 1;
  private _ff = 0.14;

  constructor({
    halfX = 3.45,
    halfZ = 2.05,
    floorY = 0,
    wallHeight = 0.56,
    wallThickness = 0.24,
    gravity = -12.5,
    substeps = 6,
    friction = 0.52,
  } = {}) {
    this.halfX = halfX;
    this.halfZ = halfZ;
    this.floorY = floorY;
    this.wallHeight = wallHeight;
    this.wallThickness = wallThickness;
    this.gravity = new THREE.Vector3(0, gravity, 0);
    this.substeps = substeps;
    this.friction = friction;
  }

  addBody({
    rest,
    radius,
    stiffness = 0.26,
    beta = 0.32,
    damping = 0.994,
    position = { x: 0, y: 1.2, z: 0 },
    home = { x: 0, y: 0.2, z: 0 },
    yaw = 0,
    velocity = { x: 0, y: 0, z: 0 },
  }: {
    rest: Float32Array;
    radius: number;
    stiffness?: number;
    beta?: number;
    damping?: number;
    position?: Vec3Like;
    home?: Vec3Like;
    yaw?: number;
    velocity?: Vec3Like;
  }): SoftLetterBody {
    const n = (rest.length / 3) | 0;
    const body: SoftLetterBody = {
      id: this._nextId++,
      n,
      radius,
      pos: new Float32Array(n * 3),
      vel: new Float32Array(n * 3),
      rest: Float32Array.from(rest),
      center: new THREE.Vector3(),
      velocity: new THREE.Vector3(),
      home: new THREE.Vector3(home.x, home.y, home.z),
      M: new THREE.Matrix3(),
      R: new THREE.Matrix3(),
      restScale: new THREE.Vector3(1, 1, 1),
      stiffness,
      beta,
      damping,
      impact: 0,
      grounded: false,
      _old: new Float32Array(n * 3),
      _inv: new Float64Array(6),
      _q: new Float64Array([0, 0, 0, 1]),
      _inner: new Uint8Array(n),
      _cool: 0,
      _i: 0,
    };

    const u = body.rest;
    let d = 0,
      f = 0,
      p = 0,
      m = 0,
      h = 0,
      g = 0;
    for (let i = 0; i < n * 3; i += 3) {
      const x = u[i],
        y = u[i + 1],
        z = u[i + 2];
      d += x * x;
      f += x * y;
      p += x * z;
      m += y * y;
      h += y * z;
      g += z * z;
    }
    const reg = (1e-6 * (d + m + g)) / 3 + 1e-12;
    d += reg;
    m += reg;
    g += reg;
    const c00 = m * g - h * h;
    const c01 = p * h - f * g;
    const c02 = f * h - p * m;
    const invDet = 1 / (d * c00 + f * c01 + p * c02);
    body._inv.set([
      c00 * invDet,
      c01 * invDet,
      c02 * invDet,
      (d * g - p * p) * invDet,
      (f * p - d * h) * invDet,
      (d * m - f * f) * invDet,
    ]);

    const innerDistSq = (2 * radius * 1.2) ** 2;
    for (let i = 0; i < n; i++) {
      let neighbors = 0;
      for (let j = 0; j < n; j++) {
        if (j === i) continue;
        const dx = u[j * 3] - u[i * 3];
        const dy = u[j * 3 + 1] - u[i * 3 + 1];
        const dz = u[j * 3 + 2] - u[i * 3 + 2];
        if (dx * dx + dy * dy + dz * dz < innerDistSq) neighbors++;
      }
      body._inner[i] = neighbors >= 6 ? 1 : 0;
    }

    this._place(body, position, yaw, velocity);
    this.bodies.push(body);
    return body;
  }

  clear(): void {
    this._grab = null;
    this.bodies.length = 0;
  }

  private _place(body: SoftLetterBody, pos: Vec3Like, yaw: number, vel: Vec3Like): void {
    const { n, rest, pos: pArr, vel: vArr } = body;
    const c = Math.cos(yaw);
    const s = Math.sin(yaw);
    for (let i = 0; i < n * 3; i += 3) {
      const rx = rest[i],
        ry = rest[i + 1],
        rz = rest[i + 2];
      pArr[i] = pos.x + c * rx + s * rz;
      pArr[i + 1] = pos.y + ry;
      pArr[i + 2] = pos.z - s * rx + c * rz;
      vArr[i] = vel.x;
      vArr[i + 1] = vel.y;
      vArr[i + 2] = vel.z;
    }
    body._old.set(pArr);
    body._q[0] = 0;
    body._q[1] = Math.sin(yaw * 0.5);
    body._q[2] = 0;
    body._q[3] = Math.cos(yaw * 0.5);
    const R = body.R.elements;
    const M = body.M.elements;
    const sc = body.restScale;
    R[0] = c;
    R[1] = 0;
    R[2] = -s;
    R[3] = 0;
    R[4] = 1;
    R[5] = 0;
    R[6] = s;
    R[7] = 0;
    R[8] = c;
    for (let col = 0; col < 3; col++) {
      const k = col === 0 ? sc.x : col === 1 ? sc.y : sc.z;
      for (let row = 0; row < 3; row++) M[col * 3 + row] = R[col * 3 + row] * k;
    }
    body.center.set(pos.x, pos.y, pos.z);
    body.velocity.set(vel.x, vel.y, vel.z);
    body.impact = 0;
    body.grounded = false;
  }

  place(body: SoftLetterBody, pos: Vec3Like, yaw = 0, vel: Vec3Like = { x: 0, y: 0, z: 0 }): void {
    if (this._grab && this._grab.body === body) this._grab = null;
    body.restScale.set(1, 1, 1);
    this._place(body, pos, yaw, vel);
  }

  step(dt: number): void {
    dt = Math.min(dt, 1 / 30);
    const bodies = this.bodies;
    const count = bodies.length;
    if (!(dt > 0) || count === 0) return;

    const sub = this.substeps;
    const h = dt / sub;
    this._ensureStats(count);

    let maxRad = 0;
    for (let i = 0; i < count; i++) {
      const b = bodies[i];
      b._i = i;
      b._cool -= dt;
      this._posArrs[i] = b.pos;
      this._oldArrs[i] = b._old;
      this._innerArrs[i] = b._inner;
      this._cenArrs[i] = b.center;
      this._rad[i] = b.radius;
      if (b.radius > maxRad) maxRad = b.radius;
      this._ks[i] = 1 - (1 - b.stiffness) ** (1 / sub);
      this._impMax[i] = 0;
    }

    this._cellInv = 1 / Math.max(0.05, 2 * maxRad);
    this._ff = Math.min(0.9, this.friction * 0.25);

    const align = this.alignStrength;
    const gx = this.gravity.x * h * (1 - 0.65 * align);
    const gy = this.gravity.y * h * (1 - 0.65 * align);
    const gz = this.gravity.z * h * (1 - 0.65 * align);

    for (let sIdx = 0; sIdx < sub; sIdx++) {
      for (let i = 0; i < count; i++) {
        const b = bodies[i];
        const pos = b.pos;
        const vel = b.vel;
        const old = b._old;
        const rest = b.rest;
        const home = b.home;
        const len = b.n * 3;
        const magK = align > 0.001 ? align * 0.24 : 0;

        // Weighted-bottom self-righting torque (keeps flat cushion letters readable face-up while preserving free yaw & position)
        const isGrabbed = this._grab?.body === b;
        const R = b.R.elements;
        const upDot = R[4];
        const rightK = !isGrabbed && magK === 0 && upDot < 0.992 ? (b.grounded ? 0.048 : 0.012) : 0;
        let fx = R[0],
          fz = R[2];
        if (rightK > 0) {
          const fLen = Math.hypot(fx, fz);
          if (fLen > 1e-4) {
            fx /= fLen;
            fz /= fLen;
          } else {
            fx = 1;
            fz = 0;
          }
        }
        const cx = b.center.x,
          cy = b.center.y,
          cz = b.center.z;

        for (let j = 0; j < len; j += 3) {
          vel[j] += gx;
          vel[j + 1] += gy;
          vel[j + 2] += gz;
          const x = pos[j],
            y = pos[j + 1],
            z = pos[j + 2];
          old[j] = x;
          old[j + 1] = y;
          old[j + 2] = z;
          let nx = x + vel[j] * h;
          let ny = y + vel[j + 1] * h;
          let nz = z + vel[j + 2] * h;

          // Magnetic Snap-Back to upright readable wordmark formation
          if (magK > 0) {
            const tx = home.x + rest[j];
            const ty = home.y + rest[j + 1] + 0.16 * align;
            const tz = home.z + rest[j + 2];
            nx += (tx - nx) * magK;
            ny += (ty - ny) * magK;
            nz += (tz - nz) * magK;
          } else if (rightK > 0) {
            const rx = rest[j],
              ry = rest[j + 1],
              rz = rest[j + 2];
            const ux = cx + fx * rx - fz * rz;
            const uy = cy + ry;
            const uz = cz + fz * rx + fx * rz;
            nx += (ux - nx) * rightK;
            ny += (uy - ny) * rightK;
            nz += (uz - nz) * rightK;
          }

          pos[j] = nx;
          pos[j + 1] = ny;
          pos[j + 2] = nz;
        }
      }

      this._applyGrab();
      for (let i = 0; i < count; i++) this._shapeMatch(bodies[i], this._ks[i]);

      this._impSum.fill(0);
      this._impCnt.fill(0);
      this._floorCnt.fill(0);

      for (let iter = 0; iter < COLLISION_ITERS; iter++) {
        const first = iter === 0;
        if (count > 1 && align < 0.45) {
          if (first) this._buildHash();
          this._collide(h, first);
        }
        for (let i = 0; i < count; i++) this._bounds(bodies[i], i, h, first);
      }

      for (let i = 0; i < count; i++) {
        const b = bodies[i];
        if (!this._updateVel(b, h)) {
          this.place(b, { x: b.home.x, y: 2.2, z: b.home.z });
        }
        if (this._impCnt[i] >= 3) {
          const avg = this._impSum[i] / this._impCnt[i];
          if (avg > this._impMax[i]) this._impMax[i] = avg;
        }
        b.grounded = this._floorCnt[i] > 0;
      }
    }

    const impDecay = Math.exp(-dt * 3);
    this._fireB.length = 0;
    this._fireS.length = 0;
    for (let i = 0; i < count; i++) {
      const b = bodies[i];
      const pos = b.pos;
      const vel = b.vel;
      const len = b.n * 3;
      let cx = 0,
        cy = 0,
        cz = 0,
        vx = 0,
        vy = 0,
        vz = 0;
      for (let j = 0; j < len; j += 3) {
        cx += pos[j];
        cy += pos[j + 1];
        cz += pos[j + 2];
        vx += vel[j];
        vy += vel[j + 1];
        vz += vel[j + 2];
      }
      const invN = 1 / b.n;
      b.center.set(cx * invN, cy * invN, cz * invN);
      b.velocity.set(vx * invN, vy * invN, vz * invN);
      if (b.center.y < -1.8) {
        this.place(b, { x: b.home.x, y: 1.8, z: b.home.z });
      }
      const imp = this._impMax[i];
      b.impact *= impDecay;
      if (imp > b.impact) b.impact = imp;
      if (imp > IMPACT_THRESHOLD && b._cool <= 0) {
        b._cool = IMPACT_COOLDOWN;
        this._fireB.push(b);
        this._fireS.push(imp);
      }
    }

    if (this.onImpact) {
      for (let i = 0; i < this._fireB.length; i++) this.onImpact(this._fireB[i], this._fireS[i]);
    }
  }

  private _ensureStats(count: number): void {
    if (this._sCap >= count) return;
    const cap = Math.max(count, 32);
    this._sCap = cap;
    this._impSum = new Float32Array(cap);
    this._impCnt = new Int32Array(cap);
    this._impMax = new Float32Array(cap);
    this._floorCnt = new Int32Array(cap);
    this._rad = new Float32Array(cap);
    this._ks = new Float64Array(cap);
  }

  private _applyGrab(): void {
    const g = this._grab;
    if (!g) return;
    const pos = g.body.pos;
    const R = g.body.R.elements;
    const tgt = g.target;
    const maxStepSq = GRAB_MAX_STEP * GRAB_MAX_STEP;

    for (let i = 0; i < g.count; i++) {
      const p3 = g.ids[i] * 3;
      const ox = g.off[i * 3],
        oy = g.off[i * 3 + 1],
        oz = g.off[i * 3 + 2];
      const k = GRAB_STIFFNESS * g.w[i];
      let dx = (tgt.x + R[0] * ox + R[3] * oy + R[6] * oz - pos[p3]) * k;
      let dy = (tgt.y + R[1] * ox + R[4] * oy + R[7] * oz - pos[p3 + 1]) * k;
      let dz = (tgt.z + R[2] * ox + R[5] * oy + R[8] * oz - pos[p3 + 2]) * k;
      const dSq = dx * dx + dy * dy + dz * dz;
      if (dSq > maxStepSq) {
        const s = GRAB_MAX_STEP / Math.sqrt(dSq);
        dx *= s;
        dy *= s;
        dz *= s;
      }
      pos[p3] += dx;
      pos[p3 + 1] += dy;
      pos[p3 + 2] += dz;
    }
  }

  private _shapeMatch(body: SoftLetterBody, ks: number): void {
    const n = body.n;
    const len = n * 3;
    const pos = body.pos;
    const rest = body.rest;
    const inv = body._inv;
    const sc = body.restScale;
    const q = body._q;

    let cx = 0,
      cy = 0,
      cz = 0;
    for (let i = 0; i < len; i += 3) {
      cx += pos[i];
      cy += pos[i + 1];
      cz += pos[i + 2];
    }
    const invN = 1 / n;
    cx *= invN;
    cy *= invN;
    cz *= invN;

    let a00 = 0,
      a01 = 0,
      a02 = 0,
      a10 = 0,
      a11 = 0,
      a12 = 0,
      a20 = 0,
      a21 = 0,
      a22 = 0;
    for (let i = 0; i < len; i += 3) {
      const px = pos[i] - cx,
        py = pos[i + 1] - cy,
        pz = pos[i + 2] - cz;
      const qx = rest[i],
        qy = rest[i + 1],
        qz = rest[i + 2];
      a00 += px * qx;
      a01 += px * qy;
      a02 += px * qz;
      a10 += py * qx;
      a11 += py * qy;
      a12 += py * qz;
      a20 += pz * qx;
      a21 += pz * qy;
      a22 += pz * qz;
    }

    const i0 = inv[0],
      i1 = inv[1],
      i2 = inv[2],
      i3 = inv[3],
      i4 = inv[4],
      i5 = inv[5];
    const isx = 1 / Math.max(sc.x, 0.2);
    const isy = 1 / Math.max(sc.y, 0.2);
    const isz = 1 / Math.max(sc.z, 0.2);

    const A = TEMP_MAT;
    A[0] = (a00 * i0 + a01 * i1 + a02 * i2) * isx;
    A[1] = (a00 * i1 + a01 * i3 + a02 * i4) * isy;
    A[2] = (a00 * i2 + a01 * i4 + a02 * i5) * isz;
    A[3] = (a10 * i0 + a11 * i1 + a12 * i2) * isx;
    A[4] = (a10 * i1 + a11 * i3 + a12 * i4) * isy;
    A[5] = (a10 * i2 + a11 * i4 + a12 * i5) * isz;
    A[6] = (a20 * i0 + a21 * i1 + a22 * i2) * isx;
    A[7] = (a20 * i1 + a21 * i3 + a22 * i4) * isy;
    A[8] = (a20 * i2 + a21 * i4 + a22 * i5) * isz;

    const m00 = A[0],
      m01 = A[1],
      m02 = A[2];
    const m10 = A[3],
      m11 = A[4],
      m12 = A[5];
    const m20 = A[6],
      m21 = A[7],
      m22 = A[8];

    let qx = q[0],
      qy = q[1],
      qz = q[2],
      qw = q[3];
    let r00 = 1,
      r01 = 0,
      r02 = 0,
      r10 = 0,
      r11 = 1,
      r12 = 0,
      r20 = 0,
      r21 = 0,
      r22 = 1;

    for (let iter = 0; iter < 4; iter++) {
      const xx = qx * qx,
        yy = qy * qy,
        zz = qz * qz;
      r00 = 1 - 2 * (yy + zz);
      r01 = 2 * (qx * qy - qz * qw);
      r02 = 2 * (qx * qz + qy * qw);
      r10 = 2 * (qx * qy + qz * qw);
      r11 = 1 - 2 * (xx + zz);
      r12 = 2 * (qy * qz - qx * qw);
      r20 = 2 * (qx * qz - qy * qw);
      r21 = 2 * (qy * qz + qx * qw);
      r22 = 1 - 2 * (xx + yy);

      let ox = r10 * m20 - r20 * m10 + (r11 * m21 - r21 * m11) + (r12 * m22 - r22 * m12);
      let oy = r20 * m00 - r00 * m20 + (r21 * m01 - r01 * m21) + (r22 * m02 - r02 * m22);
      let oz = r00 * m10 - r10 * m00 + (r01 * m11 - r11 * m01) + (r02 * m12 - r12 * m02);
      const denom =
        Math.abs(
          r00 * m00 +
            r10 * m10 +
            r20 * m20 +
            r01 * m01 +
            r11 * m11 +
            r21 * m21 +
            r02 * m02 +
            r12 * m12 +
            r22 * m22
        ) + 1e-9;
      ox /= denom;
      oy /= denom;
      oz /= denom;
      const omega = Math.sqrt(ox * ox + oy * oy + oz * oz);
      if (omega < 1e-9) break;
      const hs = Math.sin(omega * 0.5) / omega;
      const dx = ox * hs,
        dy = oy * hs,
        dz = oz * hs,
        dw = Math.cos(omega * 0.5);
      const nw = dw * qw - dx * qx - dy * qy - dz * qz;
      const nx = dw * qx + dx * qw + dy * qz - dz * qy;
      const ny = dw * qy - dx * qz + dy * qw + dz * qx;
      const nz = dw * qz + dx * qy - dy * qx + dz * qw;
      const invL = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz + nw * nw);
      qx = nx * invL;
      qy = ny * invL;
      qz = nz * invL;
      qw = nw * invL;
    }

    q[0] = qx;
    q[1] = qy;
    q[2] = qz;
    q[3] = qw;

    const xx = qx * qx,
      yy = qy * qy,
      zz = qz * qz;
    r00 = 1 - 2 * (yy + zz);
    r01 = 2 * (qx * qy - qz * qw);
    r02 = 2 * (qx * qz + qy * qw);
    r10 = 2 * (qx * qy + qz * qw);
    r11 = 1 - 2 * (xx + zz);
    r12 = 2 * (qy * qz - qx * qw);
    r20 = 2 * (qx * qz - qy * qw);
    r21 = 2 * (qy * qz + qx * qw);
    r22 = 1 - 2 * (xx + yy);

    const det =
      m00 * (m11 * m22 - m12 * m21) -
      m01 * (m10 * m22 - m12 * m20) +
      m02 * (m10 * m21 - m11 * m20);
    let vp00: number,
      vp01: number,
      vp02: number,
      vp10: number,
      vp11: number,
      vp12: number,
      vp20: number,
      vp21: number,
      vp22: number;
    if (det > 1e-6) {
      const k = 1 / Math.cbrt(det);
      vp00 = m00 * k;
      vp01 = m01 * k;
      vp02 = m02 * k;
      vp10 = m10 * k;
      vp11 = m11 * k;
      vp12 = m12 * k;
      vp20 = m20 * k;
      vp21 = m21 * k;
      vp22 = m22 * k;
    } else {
      vp00 = r00;
      vp01 = r01;
      vp02 = r02;
      vp10 = r10;
      vp11 = r11;
      vp12 = r12;
      vp20 = r20;
      vp21 = r21;
      vp22 = r22;
    }

    const beta = body.beta;
    const ob = 1 - beta;
    const sx = Math.max(sc.x, 0.2),
      sy = Math.max(sc.y, 0.2),
      sz = Math.max(sc.z, 0.2);

    const g00 = (beta * vp00 + ob * r00) * sx;
    const g01 = (beta * vp01 + ob * r01) * sy;
    const g02 = (beta * vp02 + ob * r02) * sz;
    const g10 = (beta * vp10 + ob * r10) * sx;
    const g11 = (beta * vp11 + ob * r11) * sy;
    const g12 = (beta * vp12 + ob * r12) * sz;
    const g20 = (beta * vp20 + ob * r20) * sx;
    const g21 = (beta * vp21 + ob * r21) * sy;
    const g22 = (beta * vp22 + ob * r22) * sz;

    const Me = body.M.elements;
    const Re = body.R.elements;
    Me[0] = g00;
    Me[1] = g10;
    Me[2] = g20;
    Me[3] = g01;
    Me[4] = g11;
    Me[5] = g21;
    Me[6] = g02;
    Me[7] = g12;
    Me[8] = g22;
    Re[0] = r00;
    Re[1] = r10;
    Re[2] = r20;
    Re[3] = r01;
    Re[4] = r11;
    Re[5] = r21;
    Re[6] = r02;
    Re[7] = r12;
    Re[8] = r22;
    body.center.set(cx, cy, cz);

    for (let i = 0; i < len; i += 3) {
      const rx = rest[i],
        ry = rest[i + 1],
        rz = rest[i + 2];
      pos[i] += ks * (cx + g00 * rx + g01 * ry + g02 * rz - pos[i]);
      pos[i + 1] += ks * (cy + g10 * rx + g11 * ry + g12 * rz - pos[i + 1]);
      pos[i + 2] += ks * (cz + g20 * rx + g21 * ry + g22 * rz - pos[i + 2]);
    }
  }

  private _updateVel(body: SoftLetterBody, h: number): boolean {
    const pos = body.pos;
    const old = body._old;
    const vel = body.vel;
    const len = body.n * 3;
    const invH = 1 / h;
    const damp = body.damping;
    for (let i = 0; i < len; i += 3) {
      const x = pos[i],
        y = pos[i + 1],
        z = pos[i + 2];
      if (!(x > -20 && x < 20 && z > -20 && z < 20 && y > -30 && y < 60)) return false;
      let vx = (x - old[i]) * invH * damp;
      let vy = (y - old[i + 1]) * invH * damp;
      let vz = (z - old[i + 2]) * invH * damp;
      const vSq = vx * vx + vy * vy + vz * vz;
      if (vSq > 576) {
        const s = MAX_SPEED / Math.sqrt(vSq);
        vx *= s;
        vy *= s;
        vz *= s;
      }
      vel[i] = vx;
      vel[i + 1] = vy;
      vel[i + 2] = vz;
    }
    return true;
  }

  private _bounds(body: SoftLetterBody, bIdx: number, h: number, record: boolean): void {
    const pos = body.pos;
    const old = body._old;
    const len = body.n * 3;
    const rad = body.radius;
    const ff = this._ff;
    const invH = 1 / h;
    const hx = this.halfX;
    const hz = this.halfZ;
    const inX = hx - rad;
    const inZ = hz - rad;
    const minY = this.floorY + rad;
    const wt = this.wallThickness;
    const outX = hx + wt + rad;
    const outZ = hz + wt + rad;
    const midX = hx + wt / 2;
    const midZ = hz + wt / 2;
    const topY = this.floorY + this.wallHeight + rad;
    let impSum = 0,
      impCnt = 0,
      floorCnt = 0;

    for (let i = 0; i < len; i += 3) {
      let x = pos[i],
        y = pos[i + 1],
        z = pos[i + 2];
      const ox = old[i],
        oz = old[i + 2];
      if (y < minY && x >= -hx && x <= hx && z >= -hz && z <= hz) {
        const vy = (y - old[i + 1]) * invH;
        if (record) {
          floorCnt++;
          if (vy < -0.5) {
            impSum -= vy;
            impCnt++;
          }
        }
        y = minY;
        x -= (x - ox) * ff;
        z -= (z - oz) * ff;
      }
      if (y < topY + WALL_SLOPE * (wt + 2 * rad)) {
        const ax = Math.abs(x);
        if (ax > inX && ax < outX && Math.abs(z) < outZ) {
          const sx = x < 0 ? -1 : 1;
          const oy = old[i + 1];
          if (oy >= topY + WALL_SLOPE * Math.max(0, Math.abs(ox) - inX) - WALL_EPS) {
            y = Math.max(y, topY + WALL_SLOPE * (ax - inX));
            x -= (x - ox) * ff;
            z -= (z - oz) * ff;
          } else {
            const vn = (x - ox) * invH * -sx;
            if (record && vn < -0.5) {
              impSum -= vn;
              impCnt++;
            }
            x = Math.abs(ox) < midX ? sx * inX : sx * outX;
            y -= (y - oy) * ff;
            z -= (z - oz) * ff;
          }
        }
        const az = Math.abs(z);
        if (az > inZ && az < outZ && Math.abs(x) < outX) {
          const sz = z < 0 ? -1 : 1;
          const oy = old[i + 1];
          if (oy >= topY + WALL_SLOPE * Math.max(0, Math.abs(oz) - inZ) - WALL_EPS) {
            y = Math.max(y, topY + WALL_SLOPE * (az - inZ));
            x -= (x - ox) * ff;
            z -= (z - oz) * ff;
          } else {
            const vn = (z - oz) * invH * -sz;
            if (record && vn < -0.5) {
              impSum -= vn;
              impCnt++;
            }
            z = Math.abs(oz) < midZ ? sz * inZ : sz * outZ;
            y -= (y - oy) * ff;
            x -= (x - ox) * ff;
          }
        }
      }
      if (y < minY && x >= -hx && x <= hx && z >= -hz && z <= hz) y = minY;
      pos[i] = x;
      pos[i + 1] = y;
      pos[i + 2] = z;
    }
    if (record) {
      this._impSum[bIdx] += impSum;
      this._impCnt[bIdx] += impCnt;
      this._floorCnt[bIdx] += floorCnt;
    }
  }

  private _buildHash(): void {
    const bodies = this.bodies;
    const count = bodies.length;
    let total = 0;
    for (let i = 0; i < count; i++) total += bodies[i].n;

    if (total > this._rCap) {
      const cap = nextPow2(total);
      const tSize = Math.max(16384, nextPow2(cap * 16));
      this._rCap = cap;
      this._tSize = tSize;
      this._refBody = new Int32Array(cap);
      this._refIdx = new Int32Array(cap);
      this._refKey = new Int32Array(cap);
      this._sorted = new Int32Array(cap);
      this._cellStart = new Int32Array(tSize + 1);
      this._fillPos = new Int32Array(tSize);
    }

    const tSize = this._tSize;
    const mask = tSize - 1;
    const cInv = this._cellInv;
    const refBody = this._refBody;
    const refIdx = this._refIdx;
    const refKey = this._refKey;
    const sorted = this._sorted;
    const cellStart = this._cellStart;
    const fillPos = this._fillPos;

    cellStart.fill(0);
    if (this._box.length < count * 6) this._box = new Float32Array(count * 6);
    const box = this._box;
    const pad = 2 / cInv;

    for (let i = 0; i < count; i++) {
      const pos = bodies[i].pos;
      const len = bodies[i].n * 3;
      let minX = Infinity,
        minY = Infinity,
        minZ = Infinity;
      let maxX = -Infinity,
        maxY = -Infinity,
        maxZ = -Infinity;
      for (let j = 0; j < len; j += 3) {
        const x = pos[j],
          y = pos[j + 1],
          z = pos[j + 2];
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
        if (z < minZ) minZ = z;
        if (z > maxZ) maxZ = z;
      }
      box.set([minX - pad, minY - pad, minZ - pad, maxX + pad, maxY + pad, maxZ + pad], i * 6);
    }

    let m = 0;
    const near = this._near;
    for (let i = 0; i < count; i++) {
      const b = bodies[i];
      const pos = b.pos;
      near.length = 0;
      for (let j = 0; j < count; j++) {
        if (j === i) continue;
        if (
          box[j * 6] > box[i * 6 + 3] ||
          box[j * 6 + 3] < box[i * 6] ||
          box[j * 6 + 1] > box[i * 6 + 4] ||
          box[j * 6 + 4] < box[i * 6 + 1] ||
          box[j * 6 + 2] > box[i * 6 + 5] ||
          box[j * 6 + 5] < box[i * 6 + 2]
        ) {
          continue;
        }
        near.push(j * 6);
      }
      if (!near.length) continue;
      for (let p = 0; p < b.n; p++) {
        const x = pos[p * 3],
          y = pos[p * 3 + 1],
          z = pos[p * 3 + 2];
        let hit = false;
        for (let k = 0; k < near.length; k++) {
          const nb = near[k];
          if (
            x >= box[nb] &&
            x <= box[nb + 3] &&
            y >= box[nb + 1] &&
            y <= box[nb + 4] &&
            z >= box[nb + 2] &&
            z <= box[nb + 5]
          ) {
            hit = true;
            break;
          }
        }
        if (!hit) continue;
        const key =
          (Math.imul(Math.floor(x * cInv), 73856093) ^
            Math.imul(Math.floor(y * cInv), 19349663) ^
            Math.imul(Math.floor(z * cInv), 83492791)) &
          mask;
        refBody[m] = i;
        refIdx[m] = p;
        refKey[m] = key;
        cellStart[key + 1]++;
        m++;
      }
    }

    for (let i = 0; i < tSize; i++) cellStart[i + 1] += cellStart[i];
    fillPos.set(cellStart.subarray(0, tSize));
    for (let i = 0; i < m; i++) sorted[fillPos[refKey[i]]++] = i;
    this._refCount = m;
  }

  private _collide(h: number, record: boolean): void {
    const count = this._refCount;
    const mask = this._tSize - 1;
    const cInv = this._cellInv;
    const invH = 1 / h;
    const refBody = this._refBody;
    const refIdx = this._refIdx;
    const sorted = this._sorted;
    const cellStart = this._cellStart;
    const posArrs = this._posArrs;
    const oldArrs = this._oldArrs;
    const rads = this._rad;
    const innerArrs = this._innerArrs;
    const cenArrs = this._cenArrs;
    const impSum = this._impSum;
    const impCnt = this._impCnt;
    const ffHalf = this._ff * 0.5;

    for (let i = 0; i < count; i++) {
      const bi = refBody[i];
      const piArr = posArrs[bi];
      const oiArr = oldArrs[bi];
      const pi3 = refIdx[i] * 3;
      const ri = rads[bi];
      let xi = piArr[pi3],
        yi = piArr[pi3 + 1],
        zi = piArr[pi3 + 2];
      const cx = Math.floor(xi * cInv),
        cy = Math.floor(yi * cInv),
        cz = Math.floor(zi * cInv);

      for (let dz = -1; dz <= 1; dz++) {
        const hz = Math.imul(cz + dz, 83492791);
        for (let dy = -1; dy <= 1; dy++) {
          const hyz = Math.imul(cy + dy, 19349663) ^ hz;
          for (let dx = -1; dx <= 1; dx++) {
            const key = (Math.imul(cx + dx, 73856093) ^ hyz) & mask;
            const end = cellStart[key + 1];
            for (let s = cellStart[key]; s < end; s++) {
              const j = sorted[s];
              if (j <= i) continue;
              const bj = refBody[j];
              if (bj === bi) continue;
              const pjArr = posArrs[bj];
              const pj3 = refIdx[j] * 3;
              const rx = xi - pjArr[pj3];
              const ry = yi - pjArr[pj3 + 1];
              const rz = zi - pjArr[pj3 + 2];
              const minD = ri + rads[bj];
              const dSq = rx * rx + ry * ry + rz * rz;
              if (dSq >= minD * minD) continue;

              const dist = Math.sqrt(dSq);
              let nx = 0,
                ny = 1,
                nz = 0;
              if (innerArrs[bi][refIdx[i]] || innerArrs[bj][refIdx[j]]) {
                const c1 = cenArrs[bi],
                  c2 = cenArrs[bj];
                const dcx = c1.x - c2.x,
                  dcy = c1.y - c2.y,
                  dcz = c1.z - c2.z;
                const dcl = Math.sqrt(dcx * dcx + dcy * dcy + dcz * dcz);
                if (dcl > 1e-6) {
                  nx = dcx / dcl;
                  ny = dcy / dcl;
                  nz = dcz / dcl;
                }
              } else if (dist > 1e-6) {
                const invD = 1 / dist;
                nx = rx * invD;
                ny = ry * invD;
                nz = rz * invD;
              }

              const ojArr = oldArrs[bj];
              if (record) {
                const vn =
                  ((xi - oiArr[pi3] - pjArr[pj3] + ojArr[pj3]) * nx +
                    (yi - oiArr[pi3 + 1] - pjArr[pj3 + 1] + ojArr[pj3 + 1]) * ny +
                    (zi - oiArr[pi3 + 2] - pjArr[pj3 + 2] + ojArr[pj3 + 2]) * nz) *
                  invH;
                if (vn < -0.5) {
                  impSum[bi] -= vn;
                  impCnt[bi]++;
                  impSum[bj] -= vn;
                  impCnt[bj]++;
                }
              }

              const push = 0.5 * (minD - dist);
              xi += nx * push;
              yi += ny * push;
              zi += nz * push;
              pjArr[pj3] -= nx * push;
              pjArr[pj3 + 1] -= ny * push;
              pjArr[pj3 + 2] -= nz * push;

              const rvx = xi - oiArr[pi3] - pjArr[pj3] + ojArr[pj3];
              const rvy = yi - oiArr[pi3 + 1] - pjArr[pj3 + 1] + ojArr[pj3 + 1];
              const rvz = zi - oiArr[pi3 + 2] - pjArr[pj3 + 2] + ojArr[pj3 + 2];
              const rvn = rvx * nx + rvy * ny + rvz * nz;
              const tx = (rvx - rvn * nx) * ffHalf;
              const ty = (rvy - rvn * ny) * ffHalf;
              const tz = (rvz - rvn * nz) * ffHalf;
              xi -= tx;
              yi -= ty;
              zi -= tz;
              pjArr[pj3] += tx;
              pjArr[pj3 + 1] += ty;
              pjArr[pj3 + 2] += tz;
            }
          }
        }
      }

      piArr[pi3] = xi;
      piArr[pi3 + 1] = yi;
      piArr[pi3 + 2] = zi;
    }
  }

  pick(origin: THREE.Vector3, dir: THREE.Vector3): PickHit | null {
    let dx = dir.x,
      dy = dir.y,
      dz = dir.z;
    const len = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
    dx /= len;
    dy /= len;
    dz /= len;

    let bestDist = Infinity;
    let bestBody: SoftLetterBody | null = null;
    let bestIdx = -1;

    for (const body of this.bodies) {
      const pos = body.pos;
      const r = body.radius * 1.65;
      const rSq = r * r;
      for (let i = 0; i < body.n; i++) {
        const px = pos[i * 3] - origin.x;
        const py = pos[i * 3 + 1] - origin.y;
        const pz = pos[i * 3 + 2] - origin.z;
        const proj = px * dx + py * dy + pz * dz;
        if (proj < -r) continue;
        const perpSq = px * px + py * py + pz * pz - proj * proj;
        if (perpSq > rSq) continue;
        const hitD = Math.max(0, proj - Math.sqrt(rSq - perpSq));
        if (hitD < bestDist) {
          bestDist = hitD;
          bestBody = body;
          bestIdx = i;
        }
      }
    }

    return bestBody
      ? {
          body: bestBody,
          index: bestIdx,
          distance: bestDist,
          point: new THREE.Vector3(
            origin.x + dx * bestDist,
            origin.y + dy * bestDist,
            origin.z + dz * bestDist
          ),
        }
      : null;
  }

  grab(body: SoftLetterBody, particleIdx: number, targetPoint: THREE.Vector3): void {
    this.release();
    const pos = body.pos;
    const R = body.R.elements;
    const p3 = particleIdx * 3;
    const bx = pos[p3],
      by = pos[p3 + 1],
      bz = pos[p3 + 2];
    const maxR = GRAB_RADIUS_MULT * 2 * body.radius;
    const maxRSq = maxR * maxR;
    const ids: number[] = [];
    const w: number[] = [];
    const off: number[] = [];

    for (let i = 0; i < body.n; i++) {
      const dx = pos[i * 3] - bx;
      const dy = pos[i * 3 + 1] - by;
      const dz = pos[i * 3 + 2] - bz;
      const dSq = dx * dx + dy * dy + dz * dz;
      if (dSq >= maxRSq) continue;
      const t = 1 - Math.sqrt(dSq) / maxR;
      ids.push(i);
      w.push(t * t * (3 - 2 * t));
      off.push(
        R[0] * dx + R[1] * dy + R[2] * dz,
        R[3] * dx + R[4] * dy + R[5] * dz,
        R[6] * dx + R[7] * dy + R[8] * dz
      );
    }

    this._grab = {
      body,
      target: targetPoint.clone(),
      count: ids.length,
      ids: Int32Array.from(ids),
      w: Float32Array.from(w),
      off: Float32Array.from(off),
    };
  }

  moveGrab(target: THREE.Vector3): void {
    if (this._grab) this._grab.target.copy(target);
  }

  release(): void {
    const g = this._grab;
    if (!g) return;
    this._grab = null;
    const vel = g.body.vel;
    const len = g.body.n * 3;
    for (let i = 0; i < len; i += 3) {
      const vSq = vel[i] * vel[i] + vel[i + 1] * vel[i + 1] + vel[i + 2] * vel[i + 2];
      if (vSq > 196) {
        const s = MAX_RELEASE_SPEED / Math.sqrt(vSq);
        vel[i] *= s;
        vel[i + 1] *= s;
        vel[i + 2] *= s;
      }
    }
  }

  poke(body: SoftLetterBody, point: THREE.Vector3, dir: THREE.Vector3, strength: number): void {
    const pos = body.pos;
    const vel = body.vel;
    const rad = 0.55;
    for (let i = 0; i < body.n * 3; i += 3) {
      const dx = pos[i] - point.x;
      const dy = pos[i + 1] - point.y;
      const dz = pos[i + 2] - point.z;
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (d >= rad) continue;
      const t = 1 - d / rad;
      const f = t * t * (3 - 2 * t) * strength;
      vel[i] += dir.x * f;
      vel[i + 1] += dir.y * f;
      vel[i + 2] += dir.z * f;
    }
  }

  shake(impulse: THREE.Vector3): void {
    const jitter = 0.35 * impulse.length();
    for (const body of this.bodies) {
      const jx = (Math.random() - 0.5) * jitter;
      const jy = Math.random() * jitter * 0.5;
      const jz = (Math.random() - 0.5) * jitter;
      const vel = body.vel;
      for (let i = 0; i < body.n * 3; i += 3) {
        vel[i] += impulse.x + jx;
        vel[i + 1] += impulse.y + jy;
        vel[i + 2] += impulse.z + jz;
      }
    }
  }
}

// ============================================================================
// 2. 4-NEIGHBOR IDW SOFT-BODY MESH SKINNING
// ============================================================================

const SKIN_K = 4;

function bindLetterSkin(body: SoftLetterBody, geo: THREE.BufferGeometry) {
  const posAttr = geo.attributes.position as THREE.BufferAttribute;
  posAttr.setUsage(THREE.DynamicDrawUsage);
  const posArr = posAttr.array as Float32Array;
  const vCount = posAttr.count;
  const rest = body.rest;
  const rCount = body.n;

  const idx = new Uint16Array(vCount * SKIN_K);
  const w = new Float32Array(vCount * SKIN_K);
  const off = new Float32Array(vCount * 3);
  const bestIdx = new Int32Array(SKIN_K);
  const bestDist = new Float64Array(SKIN_K);

  for (let v = 0; v < vCount; v++) {
    const vx = posArr[v * 3],
      vy = posArr[v * 3 + 1],
      vz = posArr[v * 3 + 2];
    bestDist.fill(Infinity);
    bestIdx.fill(0);
    for (let r = 0; r < rCount; r++) {
      const dx = vx - rest[r * 3];
      const dy = vy - rest[r * 3 + 1];
      const dz = vz - rest[r * 3 + 2];
      const dSq = dx * dx + dy * dy + dz * dz;
      if (dSq >= bestDist[3]) continue;
      let k = 3;
      while (k > 0 && bestDist[k - 1] > dSq) {
        bestDist[k] = bestDist[k - 1];
        bestIdx[k] = bestIdx[k - 1];
        k--;
      }
      bestDist[k] = dSq;
      bestIdx[k] = r;
    }
    let wSum = 0;
    const rw = [0, 0, 0, 0];
    for (let k = 0; k < SKIN_K; k++) {
      if (bestDist[k] === Infinity) {
        bestIdx[k] = bestIdx[0];
        bestDist[k] = bestDist[0];
      }
      const d = Math.sqrt(bestDist[k]) + 0.025;
      rw[k] = 1 / (d * d);
      wSum += rw[k];
    }
    let ox = 0,
      oy = 0,
      oz = 0;
    for (let k = 0; k < SKIN_K; k++) {
      const r = bestIdx[k];
      const wk = rw[k] / wSum;
      idx[v * SKIN_K + k] = r;
      w[v * SKIN_K + k] = wk;
      ox += wk * (vx - rest[r * 3]);
      oy += wk * (vy - rest[r * 3 + 1]);
      oz += wk * (vz - rest[r * 3 + 2]);
    }
    off[v * 3] = ox;
    off[v * 3 + 1] = oy;
    off[v * 3 + 2] = oz;
  }

  const triIdx = geo.index!.array;
  if (!geo.attributes.normal) {
    geo.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(vCount * 3), 3));
  }
  const normAttr = geo.attributes.normal as THREE.BufferAttribute;
  normAttr.setUsage(THREE.DynamicDrawUsage);
  const normArr = normAttr.array as Float32Array;

  let maxR2 = 0;
  for (let i = 0; i < vCount * 3; i += 3) {
    maxR2 = Math.max(maxR2, posArr[i] ** 2 + posArr[i + 1] ** 2 + posArr[i + 2] ** 2);
  }
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Math.sqrt(maxR2) * 2.2);

  function update() {
    const p = body.pos;
    const M = body.M.elements;
    const m00 = M[0],
      m10 = M[1],
      m20 = M[2];
    const m01 = M[3],
      m11 = M[4],
      m21 = M[5];
    const m02 = M[6],
      m12 = M[7],
      m22 = M[8];

    for (let v = 0; v < vCount; v++) {
      const k4 = v * SKIN_K;
      const p0 = idx[k4] * 3,
        p1 = idx[k4 + 1] * 3,
        p2 = idx[k4 + 2] * 3,
        p3 = idx[k4 + 3] * 3;
      const w0 = w[k4],
        w1 = w[k4 + 1],
        w2 = w[k4 + 2],
        w3 = w[k4 + 3];
      const ox = off[v * 3],
        oy = off[v * 3 + 1],
        oz = off[v * 3 + 2];
      posArr[v * 3] =
        w0 * p[p0] + w1 * p[p1] + w2 * p[p2] + w3 * p[p3] + m00 * ox + m01 * oy + m02 * oz;
      posArr[v * 3 + 1] =
        w0 * p[p0 + 1] +
        w1 * p[p1 + 1] +
        w2 * p[p2 + 1] +
        w3 * p[p3 + 1] +
        m10 * ox +
        m11 * oy +
        m12 * oz;
      posArr[v * 3 + 2] =
        w0 * p[p0 + 2] +
        w1 * p[p1 + 2] +
        w2 * p[p2 + 2] +
        w3 * p[p3 + 2] +
        m20 * ox +
        m21 * oy +
        m22 * oz;
    }
    posAttr.needsUpdate = true;

    normArr.fill(0);
    for (let i = 0; i < triIdx.length; i += 3) {
      const a = triIdx[i] * 3,
        b = triIdx[i + 1] * 3,
        c = triIdx[i + 2] * 3;
      const e1x = posArr[b] - posArr[a],
        e1y = posArr[b + 1] - posArr[a + 1],
        e1z = posArr[b + 2] - posArr[a + 2];
      const e2x = posArr[c] - posArr[a],
        e2y = posArr[c + 1] - posArr[a + 1],
        e2z = posArr[c + 2] - posArr[a + 2];
      const nx = e1y * e2z - e1z * e2y;
      const ny = e1z * e2x - e1x * e2z;
      const nz = e1x * e2y - e1y * e2x;
      normArr[a] += nx;
      normArr[a + 1] += ny;
      normArr[a + 2] += nz;
      normArr[b] += nx;
      normArr[b + 1] += ny;
      normArr[b + 2] += nz;
      normArr[c] += nx;
      normArr[c + 1] += ny;
      normArr[c + 2] += nz;
    }
    for (let i = 0; i < vCount * 3; i += 3) {
      const invL = 1 / (Math.hypot(normArr[i], normArr[i + 1], normArr[i + 2]) || 1);
      normArr[i] *= invL;
      normArr[i + 1] *= invL;
      normArr[i + 2] *= invL;
    }
    normAttr.needsUpdate = true;
    geo.boundingSphere!.center.copy(body.center);
  }

  update();
  return { update };
}

// ============================================================================
// 3. PROCEDURAL 3D INFLATABLE / PUFFY SDF GLYPH ENGINE (A-Z, 0-9, SYMBOLS)
// ============================================================================

/**
 * 2D stroke segments in normalized glyph coordinates:
 * x in [-0.34, 0.34] (left -> right), z in [-0.44, 0.44] (top -> bottom on tray floor).
 * Each tuple is [x0, z0, x1, z1].
 */
type Stroke2D = [number, number, number, number];

const GLYPH_STROKES: Record<string, Stroke2D[]> = {
  A: [
    [-0.32, 0.42, 0, -0.42],
    [0.32, 0.42, 0, -0.42],
    [-0.18, 0.14, 0.18, 0.14],
  ],
  B: [
    [-0.26, -0.42, -0.26, 0.42],
    [-0.26, -0.42, 0.14, -0.42],
    [0.14, -0.42, 0.24, -0.22],
    [0.24, -0.22, 0.1, -0.02],
    [-0.26, -0.02, 0.14, -0.02],
    [0.14, -0.02, 0.28, 0.2],
    [0.28, 0.2, 0.14, 0.42],
    [0.14, 0.42, -0.26, 0.42],
  ],
  C: [
    [0.26, -0.28, 0.04, -0.42],
    [0.04, -0.42, -0.2, -0.28],
    [-0.2, -0.28, -0.28, 0],
    [-0.28, 0, -0.2, 0.28],
    [-0.2, 0.28, 0.04, 0.42],
    [0.04, 0.42, 0.26, 0.28],
  ],
  D: [
    [-0.26, -0.42, -0.26, 0.42],
    [-0.26, -0.42, 0.08, -0.42],
    [0.08, -0.42, 0.28, -0.2],
    [0.28, -0.2, 0.28, 0.2],
    [0.28, 0.2, 0.08, 0.42],
    [0.08, 0.42, -0.26, 0.42],
  ],
  E: [
    [-0.24, -0.42, -0.24, 0.42],
    [-0.24, -0.42, 0.26, -0.42],
    [-0.24, 0, 0.18, 0],
    [-0.24, 0.42, 0.26, 0.42],
  ],
  F: [
    [-0.24, -0.42, -0.24, 0.42],
    [-0.24, -0.42, 0.26, -0.42],
    [-0.24, 0.02, 0.18, 0.02],
  ],
  G: [
    [0.26, -0.28, 0.02, -0.42],
    [0.02, -0.42, -0.22, -0.26],
    [-0.22, -0.26, -0.28, 0],
    [-0.28, 0, -0.22, 0.28],
    [-0.22, 0.28, 0.04, 0.42],
    [0.04, 0.42, 0.26, 0.28],
    [0.26, 0.28, 0.26, 0.04],
    [0.26, 0.04, 0.04, 0.04],
  ],
  H: [
    [-0.26, -0.42, -0.26, 0.42],
    [0.26, -0.42, 0.26, 0.42],
    [-0.26, 0, 0.26, 0],
  ],
  I: [
    [0, -0.42, 0, 0.42],
    [-0.18, -0.42, 0.18, -0.42],
    [-0.18, 0.42, 0.18, 0.42],
  ],
  J: [
    [0.2, -0.42, 0.2, 0.18],
    [0.2, 0.18, 0.02, 0.42],
    [0.02, 0.42, -0.22, 0.26],
    [-0.08, -0.42, 0.26, -0.42],
  ],
  K: [
    [-0.24, -0.42, -0.24, 0.42],
    [0.28, -0.42, -0.2, 0.04],
    [-0.08, -0.06, 0.28, 0.42],
  ],
  L: [
    [-0.24, -0.42, -0.24, 0.42],
    [-0.24, 0.42, 0.26, 0.42],
  ],
  M: [
    [-0.32, 0.42, -0.3, -0.42],
    [-0.3, -0.42, 0, 0.12],
    [0, 0.12, 0.3, -0.42],
    [0.3, -0.42, 0.32, 0.42],
  ],
  N: [
    [-0.26, 0.42, -0.26, -0.42],
    [-0.26, -0.42, 0.26, 0.42],
    [0.26, 0.42, 0.26, -0.42],
  ],
  O: [
    [0, -0.42, 0.24, -0.26],
    [0.24, -0.26, 0.28, 0],
    [0.28, 0, 0.24, 0.26],
    [0.24, 0.26, 0, 0.42],
    [0, 0.42, -0.24, 0.26],
    [-0.24, 0.26, -0.28, 0],
    [-0.28, 0, -0.24, -0.26],
    [-0.24, -0.26, 0, -0.42],
  ],
  P: [
    [-0.24, -0.42, -0.24, 0.42],
    [-0.24, -0.42, 0.14, -0.42],
    [0.14, -0.42, 0.26, -0.2],
    [0.26, -0.2, 0.14, 0.02],
    [0.14, 0.02, -0.24, 0.02],
  ],
  Q: [
    [0, -0.42, 0.24, -0.26],
    [0.24, -0.26, 0.28, 0],
    [0.28, 0, 0.24, 0.26],
    [0.24, 0.26, 0, 0.42],
    [0, 0.42, -0.24, 0.26],
    [-0.24, 0.26, -0.28, 0],
    [-0.28, 0, -0.24, -0.26],
    [-0.24, -0.26, 0, -0.42],
    [0.08, 0.16, 0.34, 0.44],
  ],
  R: [
    [-0.24, -0.42, -0.24, 0.42],
    [-0.24, -0.42, 0.14, -0.42],
    [0.14, -0.42, 0.26, -0.2],
    [0.26, -0.2, 0.14, 0.02],
    [0.14, 0.02, -0.24, 0.02],
    [0.04, 0.02, 0.28, 0.42],
  ],
  S: [
    [0.24, -0.3, 0.02, -0.42],
    [0.02, -0.42, -0.22, -0.3],
    [-0.22, -0.3, -0.22, -0.1],
    [-0.22, -0.1, 0.22, 0.1],
    [0.22, 0.1, 0.24, 0.3],
    [0.24, 0.3, 0, 0.42],
    [0, 0.42, -0.24, 0.28],
  ],
  T: [
    [-0.3, -0.42, 0.3, -0.42],
    [0, -0.42, 0, 0.42],
  ],
  U: [
    [-0.26, -0.42, -0.26, 0.16],
    [-0.26, 0.16, -0.14, 0.38],
    [-0.14, 0.38, 0.14, 0.38],
    [0.14, 0.38, 0.26, 0.16],
    [0.26, 0.16, 0.26, -0.42],
  ],
  V: [
    [-0.3, -0.42, 0, 0.42],
    [0, 0.42, 0.3, -0.42],
  ],
  W: [
    [-0.34, -0.42, -0.2, 0.42],
    [-0.2, 0.42, 0, -0.1],
    [0, -0.1, 0.2, 0.42],
    [0.2, 0.42, 0.34, -0.42],
  ],
  X: [
    [-0.28, -0.42, 0.28, 0.42],
    [0.28, -0.42, -0.28, 0.42],
  ],
  Y: [
    [-0.28, -0.42, 0, 0],
    [0.28, -0.42, 0, 0],
    [0, 0, 0, 0.42],
  ],
  Z: [
    [-0.26, -0.42, 0.26, -0.42],
    [0.26, -0.42, -0.26, 0.42],
    [-0.26, 0.42, 0.26, 0.42],
  ],
  "0": [
    [0, -0.42, 0.24, -0.24],
    [0.24, -0.24, 0.24, 0.24],
    [0.24, 0.24, 0, 0.42],
    [0, 0.42, -0.24, 0.24],
    [-0.24, 0.24, -0.24, -0.24],
    [-0.24, -0.24, 0, -0.42],
    [-0.16, 0.22, 0.16, -0.22],
  ],
  "1": [
    [-0.14, -0.26, 0.04, -0.42],
    [0.04, -0.42, 0.04, 0.42],
    [-0.18, 0.42, 0.22, 0.42],
  ],
  "2": [
    [-0.22, -0.26, 0, -0.42],
    [0, -0.42, 0.24, -0.26],
    [0.24, -0.26, 0.2, -0.02],
    [0.2, -0.02, -0.24, 0.42],
    [-0.24, 0.42, 0.26, 0.42],
  ],
  "3": [
    [-0.22, -0.34, 0.06, -0.42],
    [0.06, -0.42, 0.24, -0.22],
    [0.24, -0.22, 0.02, -0.02],
    [0.02, -0.02, 0.26, 0.2],
    [0.26, 0.2, 0.04, 0.42],
    [0.04, 0.42, -0.24, 0.3],
  ],
  "4": [
    [0.14, -0.42, -0.26, 0.1],
    [-0.26, 0.1, 0.28, 0.1],
    [0.14, -0.42, 0.14, 0.42],
  ],
  "5": [
    [0.24, -0.42, -0.22, -0.42],
    [-0.22, -0.42, -0.22, -0.04],
    [-0.22, -0.04, 0.12, -0.06],
    [0.12, -0.06, 0.26, 0.16],
    [0.26, 0.16, 0.06, 0.42],
    [0.06, 0.42, -0.24, 0.32],
  ],
  "6": [
    [0.2, -0.42, -0.14, -0.24],
    [-0.14, -0.24, -0.24, 0.16],
    [-0.24, 0.16, -0.02, 0.42],
    [-0.02, 0.42, 0.24, 0.22],
    [0.24, 0.22, 0.16, -0.02],
    [0.16, -0.02, -0.2, 0.04],
  ],
  "7": [
    [-0.26, -0.42, 0.26, -0.42],
    [0.26, -0.42, -0.08, 0.42],
  ],
  "8": [
    [0, -0.42, 0.22, -0.24],
    [0.22, -0.24, 0, -0.02],
    [0, -0.02, -0.22, -0.24],
    [-0.22, -0.24, 0, -0.42],
    [0, -0.02, 0.26, 0.2],
    [0.26, 0.2, 0, 0.42],
    [0, 0.42, -0.26, 0.2],
    [-0.26, 0.2, 0, -0.02],
  ],
  "9": [
    [-0.2, 0.42, 0.14, 0.24],
    [0.14, 0.24, 0.24, -0.16],
    [0.24, -0.16, 0.02, -0.42],
    [0.02, -0.42, -0.24, -0.22],
    [-0.24, -0.22, -0.16, 0.02],
    [-0.16, 0.02, 0.2, -0.04],
  ],
  "+": [
    [-0.26, 0, 0.26, 0],
    [0, -0.26, 0, 0.26],
  ],
  "-": [[-0.26, 0, 0.26, 0]],
  "!": [
    [0, -0.42, 0, 0.1],
    [0, 0.36, 0, 0.4],
  ],
  ".": [[0, 0.34, 0, 0.38]],
  "&": [
    [0.24, 0.4, -0.22, -0.12],
    [-0.22, -0.12, 0, -0.42],
    [0, -0.42, 0.16, -0.22],
    [0.16, -0.22, -0.24, 0.2],
    [-0.24, 0.2, 0.02, 0.42],
    [0.02, 0.42, 0.26, 0.12],
  ],
};

const CUBE_EDGES: [number, number][] = [
  [0, 1],
  [2, 3],
  [4, 5],
  [6, 7],
  [0, 2],
  [1, 3],
  [4, 6],
  [5, 7],
  [0, 4],
  [1, 5],
  [2, 6],
  [3, 7],
];

function evalStrokeCapsule3D(
  s: Stroke2D,
  x: number,
  y: number,
  z: number,
  radXZ: number,
  puffYScale: number
): number {
  const px = x - s[0];
  const pz = z - s[1];
  const bx = s[2] - s[0];
  const bz = s[3] - s[1];
  const b2 = bx * bx + bz * bz;
  const h = b2 > 1e-6 ? Math.min(1, Math.max(0, (px * bx + pz * bz) / b2)) : 0;
  const dx = px - bx * h;
  const dz = pz - bz * h;
  const dy = y / puffYScale;
  return Math.hypot(dx, dy, dz) - radXZ;
}

function evalGlyphSdf(strokes: Stroke2D[], x: number, y: number, z: number): number {
  const radXZ = 0.148;
  // Slightly wider, pillow-cushion vertical profile so letters sit stably face-up instead of rolling like cylinders
  const puffY = 0.92;
  let d = evalStrokeCapsule3D(strokes[0], x, y, z, radXZ, puffY);
  for (let i = 1; i < strokes.length; i++) {
    const d2 = evalStrokeCapsule3D(strokes[i], x, y, z, radXZ, puffY);
    if (d2 < d) d = d2;
  }
  // Subtle pneumatic pillow dome on the top face
  const centerR = Math.hypot(x * 1.1, z * 0.85);
  d -= 0.015 * Math.exp(-centerR * centerR * 3.5);

  // Softly beveled flat underside (smooth max with plane y = -0.092) so every letter has a stable resting foot
  const bottomPlane = -0.092 - y;
  const k = 0.045;
  const h = Math.max(k - Math.abs(d - bottomPlane), 0) / k;
  return Math.max(d, bottomPlane) + h * h * k * 0.25;
}

function sdfGrad(fn: (x: number, y: number, z: number) => number, x: number, y: number, z: number, eps = 0.004) {
  return [
    (fn(x + eps, y, z) - fn(x - eps, y, z)) / (2 * eps),
    (fn(x, y + eps, z) - fn(x, y - eps, z)) / (2 * eps),
    (fn(x, y, z + eps) - fn(x, y, z - eps)) / (2 * eps),
  ] as [number, number, number];
}

interface CachedGlyphMesh {
  pos: Float32Array;
  uv: Float32Array;
  index: Uint32Array;
  rest: Float32Array;
  halfWidth: number;
  halfHeightY: number;
}

const GLYPH_CACHE = new Map<string, CachedGlyphMesh>();
const GLYPH_PARTICLE_STEP = 0.115;

function buildGlyphCache(charKey: string): CachedGlyphMesh {
  const key = GLYPH_STROKES[charKey] ? charKey : "O";
  const cached = GLYPH_CACHE.get(key);
  if (cached) return cached;

  const strokes = GLYPH_STROKES[key];
  const fn = (x: number, y: number, z: number) => evalGlyphSdf(strokes, x, y, z);

  let minX = 1e9,
    maxX = -1e9,
    minZ = 1e9,
    maxZ = -1e9;
  for (const s of strokes) {
    minX = Math.min(minX, s[0], s[2]);
    maxX = Math.max(maxX, s[0], s[2]);
    minZ = Math.min(minZ, s[1], s[3]);
    maxZ = Math.max(maxZ, s[1], s[3]);
  }
  const padXZ = 0.24;
  const min = [minX - padXZ, -0.28, minZ - padXZ];
  const max = [maxX + padXZ, 0.28, maxZ + padXZ];
  const step = 0.048;

  const dims = [0, 1, 2].map((a) => Math.ceil((max[a] - min[a]) / step) + 1);
  const [nx, ny, nz] = dims;
  const stride = [1, nx, nx * ny];
  const grid = new Float32Array(nx * ny * nz);

  for (let z = 0; z < nz; z++) {
    for (let y = 0; y < ny; y++) {
      for (let x = 0; x < nx; x++) {
        grid[x + nx * (y + ny * z)] = fn(min[0] + x * step, min[1] + y * step, min[2] + z * step);
      }
    }
  }

  const vIdx = new Int32Array(grid.length).fill(-1);
  const verts: number[] = [];
  const uvs: number[] = [];
  const corners = new Float32Array(8);

  for (let z = 0; z < nz - 1; z++) {
    for (let y = 0; y < ny - 1; y++) {
      for (let x = 0; x < nx - 1; x++) {
        let inside = 0;
        for (let c = 0; c < 8; c++) {
          const val = grid[x + (c & 1) + nx * (y + ((c >> 1) & 1) + ny * (z + (c >> 2)))];
          corners[c] = val;
          if (val < 0) inside++;
        }
        if (inside === 0 || inside === 8) continue;

        let sx = 0,
          sy = 0,
          sz = 0,
          hits = 0;
        for (const [a, b] of CUBE_EDGES) {
          const va = corners[a],
            vb = corners[b];
          if (va < 0 === vb < 0) continue;
          const t = va / (va - vb);
          sx += (a & 1) + t * ((b & 1) - (a & 1));
          sy += ((a >> 1) & 1) + t * (((b >> 1) & 1) - ((a >> 1) & 1));
          sz += (a >> 2) + t * ((b >> 2) - (a >> 2));
          hits++;
        }

        let vx = min[0] + (x + sx / hits) * step;
        let vy = min[1] + (y + sy / hits) * step;
        let vz = min[2] + (z + sz / hits) * step;
        for (let iter = 0; iter < 3; iter++) {
          const d = fn(vx, vy, vz);
          const g = sdfGrad(fn, vx, vy, vz);
          const g2 = g[0] * g[0] + g[1] * g[1] + g[2] * g[2];
          if (g2 < 1e-9) break;
          vx -= (g[0] * d) / g2;
          vy -= (g[1] * d) / g2;
          vz -= (g[2] * d) / g2;
        }
        vIdx[x + nx * (y + ny * z)] = verts.length / 3;
        verts.push(vx, vy, vz);
        uvs.push(vx * 1.4 + 0.5, vz * 1.4 + 0.5);
      }
    }
  }

  const indices: number[] = [];
  for (let z = 0; z < nz; z++) {
    for (let y = 0; y < ny; y++) {
      for (let x = 0; x < nx; x++) {
        const coord = [x, y, z];
        const cell = x + nx * (y + ny * z);
        for (let axis = 0; axis < 3; axis++) {
          const a1 = (axis + 1) % 3;
          const a2 = (axis + 2) % 3;
          if (
            coord[axis] >= dims[axis] - 1 ||
            coord[a1] < 1 ||
            coord[a2] < 1 ||
            coord[a1] > dims[a1] - 2 ||
            coord[a2] > dims[a2] - 2
          ) {
            continue;
          }
          const v0 = grid[cell];
          const v1 = grid[cell + stride[axis]];
          if (v0 < 0 === v1 < 0) continue;
          const q0 = vIdx[cell - stride[a1] - stride[a2]];
          const q1 = vIdx[cell - stride[a2]];
          const q2 = vIdx[cell];
          const q3 = vIdx[cell - stride[a1]];
          if (v0 < 0) indices.push(q0, q1, q2, q0, q2, q3);
          else indices.push(q0, q2, q1, q0, q3, q2);
        }
      }
    }
  }

  // Sample internal soft-body particle lattice
  const pts: number[] = [];
  for (let x = min[0]; x <= max[0]; x += GLYPH_PARTICLE_STEP) {
    for (let y = min[1]; y <= max[1]; y += GLYPH_PARTICLE_STEP) {
      for (let z = min[2]; z <= max[2]; z += GLYPH_PARTICLE_STEP) {
        if (fn(x, y, z) < -0.025) pts.push(x, y, z);
      }
    }
  }
  // Ensure even narrow glyphs (like "I" or ".") always have enough volume particles
  if (pts.length < 24) {
    for (const s of strokes) {
      for (let k = 0; k <= 4; k++) {
        const t = k / 4;
        const px = s[0] + (s[2] - s[0]) * t;
        const pz = s[1] + (s[3] - s[1]) * t;
        pts.push(px, -0.06, pz, px, 0.06, pz);
      }
    }
  }

  const pos = new Float32Array(verts);
  // 2-pass volume-preserving Taubin surface smoothing for Studio Sub-D inflatable look
  const vCountSmooth = pos.length / 3;
  const adjSum = new Float32Array(pos.length);
  const adjCnt = new Uint16Array(vCountSmooth);
  const taubinFactors = [0.46, -0.43, 0.38, -0.35];
  for (const factor of taubinFactors) {
    adjSum.fill(0);
    adjCnt.fill(0);
    for (let i = 0; i < indices.length; i += 3) {
      const a = indices[i],
        b = indices[i + 1],
        c = indices[i + 2];
      const a3 = a * 3,
        b3 = b * 3,
        c3 = c * 3;
      adjSum[a3] += pos[b3] + pos[c3];
      adjSum[a3 + 1] += pos[b3 + 1] + pos[c3 + 1];
      adjSum[a3 + 2] += pos[b3 + 2] + pos[c3 + 2];
      adjCnt[a] += 2;
      adjSum[b3] += pos[a3] + pos[c3];
      adjSum[b3 + 1] += pos[a3 + 1] + pos[c3 + 1];
      adjSum[b3 + 2] += pos[a3 + 2] + pos[c3 + 2];
      adjCnt[b] += 2;
      adjSum[c3] += pos[a3] + pos[b3];
      adjSum[c3 + 1] += pos[a3 + 1] + pos[b3 + 1];
      adjSum[c3 + 2] += pos[a3 + 2] + pos[b3 + 2];
      adjCnt[c] += 2;
    }
    for (let v = 0; v < vCountSmooth; v++) {
      const cnt = adjCnt[v];
      if (!cnt) continue;
      const v3 = v * 3;
      const inv = 1 / cnt;
      pos[v3] += (adjSum[v3] * inv - pos[v3]) * factor;
      pos[v3 + 1] += (adjSum[v3 + 1] * inv - pos[v3 + 1]) * factor;
      pos[v3 + 2] += (adjSum[v3 + 2] * inv - pos[v3 + 2]) * factor;
    }
  }

  const rest = new Float32Array(pts);
  const com = [0, 0, 0];
  const pCount = rest.length / 3;
  for (let i = 0; i < rest.length; i++) com[i % 3] += rest[i] / pCount;
  for (let i = 0; i < rest.length; i++) rest[i] -= com[i % 3];
  for (let i = 0; i < pos.length; i++) pos[i] -= com[i % 3];

  let extX = 0.25,
    extY = 0.16;
  for (let i = 0; i < pos.length; i += 3) {
    extX = Math.max(extX, Math.abs(pos[i]));
    extY = Math.max(extY, Math.abs(pos[i + 1]));
  }

  const out: CachedGlyphMesh = {
    pos,
    uv: new Float32Array(uvs),
    index: new Uint32Array(indices),
    rest,
    halfWidth: extX,
    halfHeightY: extY,
  };
  GLYPH_CACHE.set(key, out);
  return out;
}

// ============================================================================
// 4. PROCEDURAL WEB AUDIO SYNTHESIZER (TACTILE SILICONE THUD & HARMONIC SNAP)
// ============================================================================

const STUDIO_SCALE = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];
const randRange = (a: number, b: number) => a + Math.random() * (b - a);
const clampNum = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

function createStudioAudio(enabledRef: React.MutableRefObject<boolean>) {
  let ctx: AudioContext | null = null;
  let bus: GainNode | null = null;

  function unlock() {
    if (!enabledRef.current) return;
    if (!ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      const master = ctx.createGain();
      master.gain.value = 0.7;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -18;
      comp.ratio.value = 4;
      master.connect(comp);
      comp.connect(ctx.destination);
      bus = master;
    }
    if (ctx.state !== "running") ctx.resume().catch(() => {});
  }

  function thump(noteIdx = 0, strength = 0.6) {
    if (!enabledRef.current || !ctx || !bus) return;
    const t0 = ctx.currentTime;
    const s = clampNum(strength, 0.1, 1);
    const freq = STUDIO_SCALE[noteIdx % STUDIO_SCALE.length];

    // Tactile rubberized pop
    const g = ctx.createGain();
    g.gain.setValueAtTime(1e-4, t0);
    g.gain.linearRampToValueAtTime(0.16 * s, t0 + 0.008);
    g.gain.exponentialRampToValueAtTime(1e-4, t0 + 0.16);
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 1400 + 1200 * s;
    g.connect(lp);
    lp.connect(bus);

    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq * 0.55, t0);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.35, t0 + 0.11);
    osc.connect(g);
    osc.start(t0);
    osc.stop(t0 + 0.18);

    // Soft glass/harmonic overtone
    const og = ctx.createGain();
    og.gain.setValueAtTime(1e-4, t0 + 0.005);
    og.gain.linearRampToValueAtTime(0.04 * s, t0 + 0.015);
    og.gain.exponentialRampToValueAtTime(1e-4, t0 + 0.24);
    og.connect(bus);
    const over = ctx.createOscillator();
    over.type = "triangle";
    over.frequency.setValueAtTime(freq, t0 + 0.005);
    over.connect(og);
    over.start(t0 + 0.005);
    over.stop(t0 + 0.26);
  }

  function alignChord(count: number) {
    if (!enabledRef.current || !ctx || !bus) return;
    const notes = Math.min(6, Math.max(3, count));
    for (let i = 0; i < notes; i++) {
      setTimeout(() => thump(i, 0.55), i * 55);
    }
  }

  function dispose() {
    if (ctx) {
      ctx.close().catch(() => {});
      ctx = null;
      bus = null;
    }
  }

  return { unlock, thump, alignChord, dispose };
}


// ============================================================================
// 5. MATERIALS, COLORWAYS, PROCEDURAL TEXTURES & DUAL-THEME STUDIO RIG
// ============================================================================

interface LetterInstance {
  char: string;
  index: number;
  colorHex: string;
  body: SoftLetterBody;
  mesh: THREE.Mesh;
  geo: THREE.BufferGeometry;
  mat: THREE.MeshPhysicalMaterial;
  skin: { update: () => void };
  squeeze: number;
  squeezeVel: number;
  noteIdx: number;
}

const COLORWAYS: Record<PuffyColorway, string[]> = {
  atelier: [
    "#d95b3c", // terracotta vermilion
    "#2c54c8", // ultramarine cobalt
    "#e5a534", // ochre marigold
    "#3f826a", // celadon pine
    "#5d7658", // architectural sage moss
    "#3b3648", // espresso plum
    "#c94a64", // carmine rose
    "#326d82", // architectural petrol
    "#d48a46", // raw sienna ochre
  ],
  monochrome: [
    "#1e2024",
    "#edeae3",
    "#63666d",
    "#2e3036",
    "#c9c6be",
    "#474a52",
    "#f2f0ea",
    "#16171a",
  ],
  blueprint: [
    "#2563eb",
    "#38bdf8",
    "#1e40af",
    "#e0f2fe",
    "#3b82f6",
    "#0284c7",
    "#93c5fd",
    "#1d4ed8",
  ],
  candy: [
    "#f25c78",
    "#38c793",
    "#f7c143",
    "#6d75f5",
    "#f78642",
    "#b372f2",
    "#40b8e6",
    "#ec6fa6",
  ],
};

interface StudioThemePalette {
  isDark: boolean;
  bgHex: string;
  fogHex: string;
  plinthHex: string;
  trayWallHex: string;
  trayFloorHex: string;
  keyColor: string;
  keyIntensity: number;
  fillColor: string;
  fillIntensity: number;
  rimColor: string;
  rimIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  shadowOpacity: number;
  hudText: string;
  hudMuted: string;
  hudGlassBg: string;
  hudBorder: string;
  hudAccentBg: string;
  hudAccentText: string;
}

const THEME_STUDIO_TINTS: Record<string, StudioThemePalette> = {
  original: {
    isDark: false,
    bgHex: "#e8e0d2",
    fogHex: "#e8e0d2",
    plinthHex: "#dad0be",
    trayWallHex: "#583f2b",
    trayFloorHex: "#c6baa6",
    keyColor: "#fff3df",
    keyIntensity: 2.65,
    fillColor: "#d6e4ff",
    fillIntensity: 0.62,
    rimColor: "#ffe2be",
    rimIntensity: 0.68,
    hemiSky: "#fffaf0",
    hemiGround: "#a8967e",
    hemiIntensity: 0.72,
    shadowOpacity: 0.28,
    hudText: "#1c1917",
    hudMuted: "rgba(28, 25, 23, 0.62)",
    hudGlassBg: "rgba(248, 244, 237, 0.78)",
    hudBorder: "rgba(28, 25, 23, 0.14)",
    hudAccentBg: "#1c1917",
    hudAccentText: "#f8f4ed",
  },
  obsidian: {
    isDark: true,
    bgHex: "#09090b",
    fogHex: "#09090b",
    plinthHex: "#141418",
    trayWallHex: "#272730",
    trayFloorHex: "#18181f",
    keyColor: "#f5f7ff",
    keyIntensity: 2.55,
    fillColor: "#6e88c8",
    fillIntensity: 0.62,
    rimColor: "#a5b4fc",
    rimIntensity: 0.85,
    hemiSky: "#d4dcff",
    hemiGround: "#181820",
    hemiIntensity: 0.56,
    shadowOpacity: 0.45,
    hudText: "#fafafa",
    hudMuted: "rgba(250, 250, 250, 0.62)",
    hudGlassBg: "rgba(18, 18, 22, 0.76)",
    hudBorder: "rgba(255, 255, 255, 0.14)",
    hudAccentBg: "#fafafa",
    hudAccentText: "#09090b",
  },
  alabaster: {
    isDark: false,
    bgHex: "#f6f6f7",
    fogHex: "#f6f6f7",
    plinthHex: "#eaecef",
    trayWallHex: "#23252b",
    trayFloorHex: "#f0f1f4",
    keyColor: "#ffffff",
    keyIntensity: 2.25,
    fillColor: "#dbeafe",
    fillIntensity: 0.68,
    rimColor: "#e2e8f0",
    rimIntensity: 0.55,
    hemiSky: "#ffffff",
    hemiGround: "#c7cbd3",
    hemiIntensity: 0.92,
    shadowOpacity: 0.2,
    hudText: "#09090b",
    hudMuted: "rgba(9, 9, 11, 0.58)",
    hudGlassBg: "rgba(255, 255, 255, 0.82)",
    hudBorder: "rgba(9, 9, 11, 0.12)",
    hudAccentBg: "#09090b",
    hudAccentText: "#ffffff",
  },
  cream: {
    isDark: false,
    bgHex: "#f7f4ef",
    fogHex: "#f7f4ef",
    plinthHex: "#ebe4d8",
    trayWallHex: "#7c492e",
    trayFloorHex: "#ded5c7",
    keyColor: "#fff2dc",
    keyIntensity: 2.35,
    fillColor: "#e2e8f5",
    fillIntensity: 0.65,
    rimColor: "#fed7aa",
    rimIntensity: 0.6,
    hemiSky: "#fffbf4",
    hemiGround: "#c8b9a4",
    hemiIntensity: 0.88,
    shadowOpacity: 0.22,
    hudText: "#1c1917",
    hudMuted: "rgba(28, 25, 23, 0.6)",
    hudGlassBg: "rgba(247, 244, 239, 0.82)",
    hudBorder: "rgba(154, 52, 18, 0.18)",
    hudAccentBg: "#9a3412",
    hudAccentText: "#fffbf5",
  },
  stone: {
    isDark: true,
    bgHex: "#1c1917",
    fogHex: "#1c1917",
    plinthHex: "#262220",
    trayWallHex: "#44403c",
    trayFloorHex: "#2d2825",
    keyColor: "#fff1de",
    keyIntensity: 2.45,
    fillColor: "#8b98b8",
    fillIntensity: 0.58,
    rimColor: "#f5d0a9",
    rimIntensity: 0.72,
    hemiSky: "#e7e5e4",
    hemiGround: "#292524",
    hemiIntensity: 0.62,
    shadowOpacity: 0.42,
    hudText: "#f5f5f4",
    hudMuted: "rgba(245, 245, 244, 0.62)",
    hudGlassBg: "rgba(41, 37, 36, 0.8)",
    hudBorder: "rgba(255, 255, 255, 0.14)",
    hudAccentBg: "#f5f5f4",
    hudAccentText: "#1c1917",
  },
  cobalt: {
    isDark: true,
    bgHex: "#071324",
    fogHex: "#071324",
    plinthHex: "#0c1d38",
    trayWallHex: "#1d467e",
    trayFloorHex: "#0f2446",
    keyColor: "#eff6ff",
    keyIntensity: 2.5,
    fillColor: "#3b82f6",
    fillIntensity: 0.72,
    rimColor: "#60a5fa",
    rimIntensity: 0.9,
    hemiSky: "#bfdbfe",
    hemiGround: "#0a1930",
    hemiIntensity: 0.62,
    shadowOpacity: 0.44,
    hudText: "#eff6ff",
    hudMuted: "rgba(239, 246, 255, 0.64)",
    hudGlassBg: "rgba(13, 33, 63, 0.8)",
    hudBorder: "rgba(96, 165, 250, 0.28)",
    hudAccentBg: "#3b82f6",
    hudAccentText: "#ffffff",
  },
};

function resolveActiveWuiTheme(el: HTMLElement | null): string {
  if (typeof document === "undefined") return "original";
  let cur: HTMLElement | null = el;
  while (cur) {
    const t = cur.getAttribute("data-wui-theme");
    if (t && THEME_STUDIO_TINTS[t]) return t;
    cur = cur.parentElement;
  }
  const rootTheme = document.documentElement.getAttribute("data-wui-theme");
  if (rootTheme && THEME_STUDIO_TINTS[rootTheme]) return rootTheme;
  return "original";
}

interface SharedProceduralMaps {
  corduroyNormal: THREE.CanvasTexture;
  siliconeBump: THREE.CanvasTexture;
  plinthMap: THREE.CanvasTexture;
  trayFloorMap: THREE.CanvasTexture;
  trayWoodMap: THREE.CanvasTexture;
  dispose: () => void;
}

function createSharedProceduralMaps(): SharedProceduralMaps {
  // 1. Corduroy ribbed normal map (512x512)
  const cCanvas = document.createElement("canvas");
  cCanvas.width = 512;
  cCanvas.height = 512;
  const cCtx = cCanvas.getContext("2d")!;
  const cImg = cCtx.createImageData(512, 512);
  const wales = 32;
  for (let y = 0; y < 512; y++) {
    for (let x = 0; x < 512; x++) {
      const phase = ((x / 512) * wales) % 1;
      const dx = Math.sin(phase * Math.PI * 2) * 0.72;
      const weave = Math.sin(((x + y * 0.6) / 512) * 180) * 0.14;
      const nx = clampNum(dx + weave, -1, 1);
      const ny = clampNum(Math.cos(((y - x * 0.5) / 512) * 210) * 0.18, -1, 1);
      const nz = Math.sqrt(Math.max(0.05, 1 - nx * nx - ny * ny));
      const idx = (y * 512 + x) * 4;
      cImg.data[idx] = Math.round((nx * 0.5 + 0.5) * 255);
      cImg.data[idx + 1] = Math.round((ny * 0.5 + 0.5) * 255);
      cImg.data[idx + 2] = Math.round((nz * 0.5 + 0.5) * 255);
      cImg.data[idx + 3] = 255;
    }
  }
  cCtx.putImageData(cImg, 0, 0);
  const corduroyNormal = new THREE.CanvasTexture(cCanvas);
  corduroyNormal.wrapS = corduroyNormal.wrapT = THREE.RepeatWrapping;
  corduroyNormal.repeat.set(2.4, 2.4);

  // 2. Micro-grain silicone bump map (256x256)
  const sCanvas = document.createElement("canvas");
  sCanvas.width = 256;
  sCanvas.height = 256;
  const sCtx = sCanvas.getContext("2d")!;
  const sImg = sCtx.createImageData(256, 256);
  let seed = 1337;
  const nextRand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 256 * 256; i++) {
    const v = Math.round(118 + nextRand() * 24);
    sImg.data[i * 4] = v;
    sImg.data[i * 4 + 1] = v;
    sImg.data[i * 4 + 2] = v;
    sImg.data[i * 4 + 3] = 255;
  }
  sCtx.putImageData(sImg, 0, 0);
  const siliconeBump = new THREE.CanvasTexture(sCanvas);
  siliconeBump.wrapS = siliconeBump.wrapT = THREE.RepeatWrapping;
  siliconeBump.repeat.set(3, 3);

  // 3. Architectural honed travertine/plinth texture (512x512)
  const pCanvas = document.createElement("canvas");
  pCanvas.width = 512;
  pCanvas.height = 512;
  const pCtx = pCanvas.getContext("2d")!;
  pCtx.fillStyle = "#f2f1ee";
  pCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 650; i++) {
    const x = nextRand() * 512;
    const y = nextRand() * 512;
    const w = 16 + nextRand() * 88;
    const h = 1 + nextRand() * 3;
    const alpha = 0.015 + nextRand() * 0.03;
    pCtx.fillStyle = nextRand() > 0.5 ? `rgba(0,0,0,${alpha})` : `rgba(255,255,255,${alpha})`;
    pCtx.fillRect(x, y, w, h);
  }
  const plinthMap = new THREE.CanvasTexture(pCanvas);
  plinthMap.colorSpace = THREE.SRGBColorSpace;
  plinthMap.wrapS = plinthMap.wrapT = THREE.RepeatWrapping;
  plinthMap.repeat.set(4, 4);

  // 4. Shadowbox drafting mat / woven linen floor bed (512x512)
  const fCanvas = document.createElement("canvas");
  fCanvas.width = 512;
  fCanvas.height = 512;
  const fCtx = fCanvas.getContext("2d")!;
  fCtx.fillStyle = "#f4f2ee";
  fCtx.fillRect(0, 0, 512, 512);
  // Fine woven texture
  for (let i = 0; i < 512; i += 4) {
    fCtx.fillStyle = i % 8 === 0 ? "rgba(0,0,0,0.022)" : "rgba(255,255,255,0.022)";
    fCtx.fillRect(0, i, 512, 1);
    fCtx.fillRect(i, 0, 1, 512);
  }
  // Subtle architectural drafting registration grid + center crosshairs
  fCtx.strokeStyle = "rgba(0,0,0,0.055)";
  fCtx.lineWidth = 1;
  for (let g = 64; g < 512; g += 64) {
    fCtx.beginPath();
    fCtx.moveTo(g, 20);
    fCtx.lineTo(g, 492);
    fCtx.stroke();
    fCtx.beginPath();
    fCtx.moveTo(20, g);
    fCtx.lineTo(492, g);
    fCtx.stroke();
  }
  // Registration corner brackets
  fCtx.strokeStyle = "rgba(0,0,0,0.14)";
  fCtx.lineWidth = 2;
  const m = 24;
  const bLen = 22;
  const corners = [
    [m, m, 1, 1],
    [512 - m, m, -1, 1],
    [m, 512 - m, 1, -1],
    [512 - m, 512 - m, -1, -1],
  ];
  for (const [cx, cy, sx, sy] of corners) {
    fCtx.beginPath();
    fCtx.moveTo(cx, cy + sy * bLen);
    fCtx.lineTo(cx, cy);
    fCtx.lineTo(cx + sx * bLen, cy);
    fCtx.stroke();
  }
  const trayFloorMap = new THREE.CanvasTexture(fCanvas);
  trayFloorMap.colorSpace = THREE.SRGBColorSpace;
  trayFloorMap.anisotropy = 8;

  // 5. Machined walnut / anodized tray rim grain (512x512)
  const wCanvas = document.createElement("canvas");
  wCanvas.width = 512;
  wCanvas.height = 512;
  const wCtx = wCanvas.getContext("2d")!;
  wCtx.fillStyle = "#e5e2dc";
  wCtx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y++) {
    const wave = Math.sin(y * 0.08) * 14 + Math.sin(y * 0.23) * 6;
    const tone = Math.round(218 + wave + (nextRand() - 0.5) * 10);
    wCtx.fillStyle = `rgb(${tone},${tone - 2},${tone - 4})`;
    wCtx.fillRect(0, y, 512, 1);
  }
  const trayWoodMap = new THREE.CanvasTexture(wCanvas);
  trayWoodMap.colorSpace = THREE.SRGBColorSpace;
  trayWoodMap.wrapS = trayWoodMap.wrapT = THREE.RepeatWrapping;

  return {
    corduroyNormal,
    siliconeBump,
    plinthMap,
    trayFloorMap,
    trayWoodMap,
    dispose: () => {
      corduroyNormal.dispose();
      siliconeBump.dispose();
      plinthMap.dispose();
      trayFloorMap.dispose();
      trayWoodMap.dispose();
    },
  };
}

function applyFinishToMaterial(
  mat: THREE.MeshPhysicalMaterial,
  finish: PuffyMaterialFinish,
  colorHex: string,
  maps: SharedProceduralMaps
) {
  const baseColor = new THREE.Color(colorHex);
  mat.color.copy(baseColor);
  mat.normalMap = null;
  mat.bumpMap = null;
  mat.bumpScale = 0;
  mat.transmission = 0;
  mat.thickness = 0;
  mat.ior = 1.45;
  mat.iridescence = 0;
  mat.sheen = 0;
  mat.sheenRoughness = 0.5;
  mat.clearcoat = 0;
  mat.clearcoatRoughness = 0.2;
  mat.attenuationColor.set("#ffffff");
  mat.attenuationDistance = Infinity;
  mat.transparent = false;
  mat.opacity = 1;

  if (finish === "silicone") {
    mat.roughness = 0.42;
    mat.metalness = 0.02;
    mat.clearcoat = 0.16;
    mat.clearcoatRoughness = 0.48;
    mat.sheen = 0.32;
    mat.sheenRoughness = 0.68;
    mat.sheenColor.copy(baseColor).lerp(new THREE.Color("#ffffff"), 0.35);
    mat.bumpMap = maps.siliconeBump;
    mat.bumpScale = 0.008;
    mat.envMapIntensity = 0.85;
  } else if (finish === "foil") {
    mat.roughness = 0.15;
    mat.metalness = 0.86;
    mat.clearcoat = 1.0;
    mat.clearcoatRoughness = 0.08;
    mat.iridescence = 0.52;
    mat.iridescenceIOR = 1.32;
    mat.envMapIntensity = 1.5;
  } else if (finish === "corduroy") {
    mat.roughness = 0.88;
    mat.metalness = 0.0;
    mat.sheen = 0.92;
    mat.sheenRoughness = 0.46;
    mat.sheenColor.copy(baseColor).lerp(new THREE.Color("#ffffff"), 0.42);
    mat.normalMap = maps.corduroyNormal;
    mat.normalScale.set(1.15, 1.15);
    mat.envMapIntensity = 0.55;
  } else {
    // gummy translucent resin
    mat.roughness = 0.14;
    mat.metalness = 0.0;
    mat.transmission = 0.56;
    mat.thickness = 0.72;
    mat.ior = 1.42;
    mat.clearcoat = 0.95;
    mat.clearcoatRoughness = 0.08;
    mat.attenuationColor.copy(baseColor);
    mat.attenuationDistance = 1.05;
    mat.envMapIntensity = 1.25;
  }

  mat.needsUpdate = true;
}

// ============================================================================
// 6. WORDMARK PARSER & PROPORTIONAL ROW LAYOUT
// ============================================================================

const MAX_GLYPHS = 14;

function parseWordmarkRows(raw: string): string[][] {
  const cleaned = (raw || "")
    .toUpperCase()
    .replace(/[^A-Z0-9+\-!.&\s]/g, "")
    .trim();

  const source = cleaned.length > 0 ? cleaned : "WUI STUDIO";
  let rowStrings: string[];

  if (source.includes("\n")) {
    rowStrings = source
      .split(/\r?\n/)
      .map((r) => r.replace(/\s+/g, ""))
      .filter(Boolean)
      .slice(0, 2);
  } else if (source.includes(" ")) {
    const words = source.split(/\s+/).filter(Boolean);
    if (words.length === 2) {
      rowStrings = words;
    } else {
      const half = Math.ceil(words.length / 2);
      rowStrings = [words.slice(0, half).join(""), words.slice(half).join("")].filter(Boolean);
    }
  } else if (source.length > 8) {
    const mid = Math.ceil(source.length / 2);
    rowStrings = [source.slice(0, mid), source.slice(mid)];
  } else {
    rowStrings = [source];
  }

  const rows: string[][] = [];
  let total = 0;
  for (const rs of rowStrings) {
    const chars: string[] = [];
    for (const ch of rs) {
      if (total >= MAX_GLYPHS) break;
      if (GLYPH_STROKES[ch]) {
        chars.push(ch);
        total++;
      }
    }
    if (chars.length > 0) rows.push(chars);
  }

  if (rows.length === 0) return [["W", "U", "I"], ["S", "T", "U", "D", "I", "O"]];
  return rows;
}

// ============================================================================
// 7. ARCHITECTURAL SHADOWBOX TRAY BUILDER
// ============================================================================

function buildShadowboxTray(
  halfX: number,
  halfZ: number,
  wallHeight: number,
  wallThickness: number,
  maps: SharedProceduralMaps
) {
  const group = new THREE.Group();
  const floorThickness = 0.16;

  const wallMat = new THREE.MeshStandardMaterial({
    color: "#5f4530",
    map: maps.trayWoodMap,
    roughness: 0.56,
    metalness: 0.06,
  });

  const floorMat = new THREE.MeshStandardMaterial({
    color: "#cbc0ae",
    map: maps.trayFloorMap,
    roughness: 0.84,
    metalness: 0.02,
  });

  const outerX = halfX + wallThickness;
  const outerZ = halfZ + wallThickness;

  // Inner drafting bed floor
  const floorGeo = new RoundedBoxGeometry(halfX * 2 + 0.06, floorThickness, halfZ * 2 + 0.06, 3, 0.02);
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.position.y = -floorThickness * 0.5;
  floorMesh.receiveShadow = true;
  floorMesh.castShadow = true;
  group.add(floorMesh);

  // Outer beveled wooden / anodized frame walls
  const totalWallH = wallHeight + floorThickness;
  const wallCenterY = (wallHeight - floorThickness) * 0.5;

  const fbGeo = new RoundedBoxGeometry(outerX * 2, totalWallH, wallThickness, 4, 0.045);
  const lrGeo = new RoundedBoxGeometry(wallThickness, totalWallH, halfZ * 2 + 0.02, 4, 0.045);

  const wallFront = new THREE.Mesh(fbGeo, wallMat);
  wallFront.position.set(0, wallCenterY, halfZ + wallThickness * 0.5);
  wallFront.castShadow = true;
  wallFront.receiveShadow = true;

  const wallBack = new THREE.Mesh(fbGeo, wallMat);
  wallBack.position.set(0, wallCenterY, -(halfZ + wallThickness * 0.5));
  wallBack.castShadow = true;
  wallBack.receiveShadow = true;

  const wallLeft = new THREE.Mesh(lrGeo, wallMat);
  wallLeft.position.set(-(halfX + wallThickness * 0.5), wallCenterY, 0);
  wallLeft.castShadow = true;
  wallLeft.receiveShadow = true;

  const wallRight = new THREE.Mesh(lrGeo, wallMat);
  wallRight.position.set(halfX + wallThickness * 0.5, wallCenterY, 0);
  wallRight.castShadow = true;
  wallRight.receiveShadow = true;

  // Subtle metallic corner pins on top rim
  const pinGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.015, 16);
  const pinMat = new THREE.MeshStandardMaterial({
    color: "#d6c3a5",
    roughness: 0.25,
    metalness: 0.85,
  });
  const pinCoords = [
    [halfX + wallThickness * 0.5, halfZ + wallThickness * 0.5],
    [-(halfX + wallThickness * 0.5), halfZ + wallThickness * 0.5],
    [halfX + wallThickness * 0.5, -(halfZ + wallThickness * 0.5)],
    [-(halfX + wallThickness * 0.5), -(halfZ + wallThickness * 0.5)],
  ];
  for (const [px, pz] of pinCoords) {
    const pin = new THREE.Mesh(pinGeo, pinMat);
    pin.position.set(px, wallHeight + 0.005, pz);
    group.add(pin);
  }

  group.add(wallFront, wallBack, wallLeft, wallRight);

  const rimMeshes = [wallFront, wallBack, wallLeft, wallRight];

  return {
    group,
    rimMeshes,
    wallMat,
    floorMat,
    dispose: () => {
      floorGeo.dispose();
      fbGeo.dispose();
      lrGeo.dispose();
      pinGeo.dispose();
      wallMat.dispose();
      floorMat.dispose();
      pinMat.dispose();
    },
  };
}

// ============================================================================
// 8. MAIN REACT COMPONENT — HERO PUFFY WORDMARK 3D
// ============================================================================

const FINISH_OPTIONS: { id: PuffyMaterialFinish; label: string }[] = [
  { id: "silicone", label: "Silicone" },
  { id: "foil", label: "Foil" },
  { id: "corduroy", label: "Corduroy" },
  { id: "gummy", label: "Jelly" },
];

const QUICK_PRESETS = ["WUI STUDIO", "ATELIER", "SOFT TYPE"];

export function HeroPuffyWordmark3D({
  text = "WUI STUDIO",
  finish = "silicone",
  colorway = "atelier",
  stiffness = 0.26,
  subtitle = "Tactile soft-body typography sculpted in real-time WebGL. Drag, squish, tilt the shadowbox, or type your own wordmark live.",
  ctaLabel = "Explore Archive",
  enableAudio = true,
  showOverlay = true,
  className = "",
}: HeroPuffyWordmark3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasHostRef = useRef<HTMLDivElement>(null);

  // Interactive local state synced with Vault props
  const [liveText, setLiveText] = useState(text);
  const [draftText, setDraftText] = useState(text);
  const [activeFinish, setActiveFinish] = useState<PuffyMaterialFinish>(finish);
  const [activeTheme, setActiveTheme] = useState<string>("original");
  const [interacted, setInteracted] = useState(false);
  const [aligning, setAligning] = useState(false);

  // Sync external Vault control props cleanly
  useEffect(() => {
    setLiveText(text);
    setDraftText(text);
  }, [text]);

  useEffect(() => {
    setActiveFinish(finish);
  }, [finish]);

  // Debounce live typing inside the hero wordmark input
  useEffect(() => {
    const trimmed = draftText.trim();
    if (!trimmed || trimmed === liveText) return;
    const t = window.setTimeout(() => {
      setLiveText(trimmed);
    }, 340);
    return () => window.clearTimeout(t);
  }, [draftText, liveText]);

  // Imperative bridge refs to WebGL engine
  const audioEnabledRef = useRef(enableAudio);
  audioEnabledRef.current = enableAudio;

  const stiffnessRef = useRef(stiffness);
  stiffnessRef.current = stiffness;

  const engineRef = useRef<{
    rebuildWordmark: (wordmark: string, fin: PuffyMaterialFinish, col: PuffyColorway) => void;
    updateMaterialStyle: (fin: PuffyMaterialFinish, col: PuffyColorway) => void;
    updateStiffness: (k: number) => void;
    applyTheme: (themeKey: string) => void;
    triggerAlign: () => void;
    triggerShake: () => void;
  } | null>(null);

  // Watch WUI [data-wui-theme] mutations for seamless 5-palette + original dual-theme parity
  useEffect(() => {
    const el = containerRef.current;
    const syncTheme = () => {
      const next = resolveActiveWuiTheme(el);
      setActiveTheme(next);
      engineRef.current?.applyTheme(next);
    };
    syncTheme();

    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-wui-theme"],
    });
    let parent = el?.parentElement ?? null;
    while (parent && parent !== document.documentElement) {
      observer.observe(parent, { attributes: true, attributeFilter: ["data-wui-theme"] });
      parent = parent.parentElement;
    }
    return () => observer.disconnect();
  }, []);

  // Main Three.js WebGL + Polar-Decomposition Soft-Body Lifecycle
  useEffect(() => {
    const host = canvasHostRef.current;
    const rootEl = containerRef.current;
    if (!host || !rootEl) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const initialTheme = resolveActiveWuiTheme(rootEl);
    const palette = THEME_STUDIO_TINTS[initialTheme] ?? THEME_STUDIO_TINTS.original;

    // 1. Renderer
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: "high-performance",
      alpha: false,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(host.clientWidth || 1280, host.clientHeight || 760);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.touchAction = "pan-y";
    host.appendChild(renderer.domElement);

    // 2. Scene & PMREM Studio Environment
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(palette.bgHex);
    scene.fog = new THREE.Fog(palette.fogHex, 16, 36);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    // 3. Camera & OrbitControls (Page-Scroll Friendly: enableZoom = false!)
    const aspect = (host.clientWidth || 1280) / Math.max(1, host.clientHeight || 760);
    const computeResponsiveFov = (asp: number) =>
      asp < 1.5 ? clampNum(34 + (1.5 - asp) * 26, 34, 62) : 34;

    const camera = new THREE.PerspectiveCamera(computeResponsiveFov(aspect), aspect, 0.1, 80);
    camera.position.set(0, 6.45, 7.65);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enableZoom = false; // Never hijack page/Lenis scroll
    controls.enablePan = false;
    // Match 3d-pets UX: right-click drag orbits camera so left-click never moves the view accidentally
    controls.mouseButtons = {
      LEFT: null as unknown as THREE.MOUSE,
      MIDDLE: THREE.MOUSE.DOLLY,
      RIGHT: THREE.MOUSE.ROTATE,
    };
    controls.minPolarAngle = 0.22;
    controls.maxPolarAngle = 1.18;
    controls.minAzimuthAngle = -0.68;
    controls.maxAzimuthAngle = 0.68;
    controls.target.set(0, 0.15, 0.08);
    controls.update();

    // 4. Architectural 4-Light Studio Rig
    const hemiLight = new THREE.HemisphereLight(
      palette.hemiSky,
      palette.hemiGround,
      palette.hemiIntensity
    );
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(palette.keyColor, palette.keyIntensity);
    keyLight.position.set(5.5, 11.5, 6.2);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 26;
    keyLight.shadow.camera.left = -6.5;
    keyLight.shadow.camera.right = 6.5;
    keyLight.shadow.camera.top = 5.5;
    keyLight.shadow.camera.bottom = -5.5;
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.025;
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(palette.fillColor, palette.fillIntensity);
    fillLight.position.set(-7, 5.2, -3.5);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(palette.rimColor, palette.rimIntensity);
    rimLight.position.set(0.5, 4.2, -8.5);
    scene.add(rimLight);

    // 5. Shared Procedural Textures & Studio Plinth + Tiltable Shadowbox Tray
    const sharedMaps = createSharedProceduralMaps();

    const plinthGeo = new THREE.PlaneGeometry(42, 42);
    const plinthMat = new THREE.MeshStandardMaterial({
      color: palette.plinthHex,
      map: sharedMaps.plinthMap,
      roughness: 0.9,
      metalness: 0.02,
    });
    const plinthMesh = new THREE.Mesh(plinthGeo, plinthMat);
    plinthMesh.rotation.x = -Math.PI * 0.5;
    plinthMesh.position.y = -0.168;
    plinthMesh.receiveShadow = true;
    scene.add(plinthMesh);

    const TRAY_HALF_X = 3.55;
    const TRAY_HALF_Z = 2.05;
    const WALL_H = 0.56;
    const WALL_T = 0.26;

    const tiltRig = new THREE.Group();
    scene.add(tiltRig);

    const tray = buildShadowboxTray(TRAY_HALF_X, TRAY_HALF_Z, WALL_H, WALL_T, sharedMaps);
    tray.wallMat.color.set(palette.trayWallHex);
    tray.floorMat.color.set(palette.trayFloorHex);
    tiltRig.add(tray.group);

    // 6. Soft-Body Physics World + Audio Synth
    const world = new SoftLetterWorld({
      halfX: TRAY_HALF_X,
      halfZ: TRAY_HALF_Z,
      floorY: 0,
      wallHeight: WALL_H,
      wallThickness: WALL_T,
      gravity: -12.6,
      substeps: 6,
      friction: 0.54,
    });

    const audio = createStudioAudio(audioEnabledRef);
    const letters: LetterInstance[] = [];
    const letterMeshes: THREE.Mesh[] = [];

    world.onImpact = (body, strength) => {
      const inst = body.letterRef;
      if (!inst) return;
      const norm = clampNum((strength - 1.1) / 5.5, 0.12, 1);
      inst.squeezeVel += norm * 1.4;
      audio.thump(inst.noteIdx, norm * 0.72);
    };

    // Align pulse timer (0 = idle, >0 = active magnetic snap-back)
    let alignTimer = 0;

    function clearLetters() {
      world.clear();
      for (const l of letters) {
        tiltRig.remove(l.mesh);
        l.geo.dispose();
        l.mat.dispose();
      }
      letters.length = 0;
      letterMeshes.length = 0;
    }

    function rebuildWordmark(wordmark: string, fin: PuffyMaterialFinish, col: PuffyColorway) {
      clearLetters();
      const rows = parseWordmarkRows(wordmark);
      const colors = COLORWAYS[col] ?? COLORWAYS.atelier;

      // Compute proportional scale so widest row fits inside the tray with breathing margin
      const rowWidths: number[] = [];
      const rowCaches: CachedGlyphMesh[][] = [];
      const gapBase = 0.24;

      for (const row of rows) {
        const caches = row.map((ch) => buildGlyphCache(ch));
        rowCaches.push(caches);
        let totalW = 0;
        for (let i = 0; i < caches.length; i++) {
          totalW += caches[i].halfWidth * 2;
          if (i < caches.length - 1) totalW += gapBase;
        }
        rowWidths.push(totalW);
      }

      const maxRawWidth = Math.max(1, ...rowWidths);
      const availWidth = TRAY_HALF_X * 2 - 0.85;
      const maxScaleByWidth = availWidth / maxRawWidth;
      const maxScaleByRows = rows.length === 1 ? 1.55 : 1.08;
      const glyphScale = clampNum(Math.min(maxScaleByWidth, maxScaleByRows), 0.58, 1.55);

      const rowSpacingZ = rows.length === 1 ? 0 : Math.min(1.48, 1.32 * glyphScale);
      let globalIdx = 0;

      for (let rIdx = 0; rIdx < rows.length; rIdx++) {
        const row = rows[rIdx];
        const caches = rowCaches[rIdx];
        const scaledWidth = rowWidths[rIdx] * glyphScale;
        let cursorX = -scaledWidth * 0.5;
        const homeZ =
          rows.length === 1 ? 0.04 : (rIdx === 0 ? -0.5 : 0.5) * rowSpacingZ + 0.04;

        for (let cIdx = 0; cIdx < row.length; cIdx++) {
          const ch = row[cIdx];
          const cached = caches[cIdx];
          const halfW = cached.halfWidth * glyphScale;
          const homeX = cursorX + halfW;
          cursorX += halfW * 2 + gapBase * glyphScale;

          // Scale cached geometry & rest particles
          const scaledPos = new Float32Array(cached.pos.length);
          for (let i = 0; i < scaledPos.length; i++) scaledPos[i] = cached.pos[i] * glyphScale;
          const scaledRest = new Float32Array(cached.rest.length);
          for (let i = 0; i < scaledRest.length; i++) scaledRest[i] = cached.rest[i] * glyphScale;

          const homeY = cached.halfHeightY * glyphScale + 0.02;
          const spawnY = reducedMotion ? homeY : homeY + 0.2 + globalIdx * 0.045;
          const spawnYaw = 0;

          const body = world.addBody({
            rest: scaledRest,
            radius: 0.088 * glyphScale,
            stiffness: stiffnessRef.current,
            beta: 0.34,
            damping: 0.992,
            position: { x: homeX, y: spawnY, z: homeZ },
            home: { x: homeX, y: homeY, z: homeZ },
            yaw: spawnYaw,
          });

          const geo = new THREE.BufferGeometry();
          geo.setAttribute("position", new THREE.BufferAttribute(scaledPos, 3));
          geo.setAttribute("uv", new THREE.BufferAttribute(Float32Array.from(cached.uv), 2));
          geo.setIndex(new THREE.BufferAttribute(Uint32Array.from(cached.index), 1));

          const colorHex = colors[globalIdx % colors.length];
          const mat = new THREE.MeshPhysicalMaterial();
          applyFinishToMaterial(mat, fin, colorHex, sharedMaps);

          const mesh = new THREE.Mesh(geo, mat);
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          tiltRig.add(mesh);

          const skin = bindLetterSkin(body, geo);
          const inst: LetterInstance = {
            char: ch,
            index: globalIdx,
            colorHex,
            body,
            mesh,
            geo,
            mat,
            skin,
            squeeze: 0,
            squeezeVel: 0,
            noteIdx: globalIdx,
          };
          body.letterRef = inst;
          letters.push(inst);
          letterMeshes.push(mesh);
          globalIdx++;
        }
      }

      // Brief gentle alignment pulse on spawn so letters land flat & super neatly
      if (!reducedMotion) {
        alignTimer = 0.58;
      }
    }

    function updateMaterialStyle(fin: PuffyMaterialFinish, col: PuffyColorway) {
      const colors = COLORWAYS[col] ?? COLORWAYS.atelier;
      for (let i = 0; i < letters.length; i++) {
        const l = letters[i];
        l.colorHex = colors[i % colors.length];
        applyFinishToMaterial(l.mat, fin, l.colorHex, sharedMaps);
      }
    }

    function updateStiffness(k: number) {
      for (const l of letters) l.body.stiffness = clampNum(k, 0.12, 0.48);
    }

    function applyTheme(themeKey: string) {
      const t = THEME_STUDIO_TINTS[themeKey] ?? THEME_STUDIO_TINTS.original;
      scene.background = new THREE.Color(t.bgHex);
      if (scene.fog instanceof THREE.Fog) scene.fog.color.set(t.fogHex);
      plinthMat.color.set(t.plinthHex);
      tray.wallMat.color.set(t.trayWallHex);
      tray.floorMat.color.set(t.trayFloorHex);
      keyLight.color.set(t.keyColor);
      keyLight.intensity = t.keyIntensity;
      fillLight.color.set(t.fillColor);
      fillLight.intensity = t.fillIntensity;
      rimLight.color.set(t.rimColor);
      rimLight.intensity = t.rimIntensity;
      hemiLight.color.set(t.hemiSky);
      hemiLight.groundColor.set(t.hemiGround);
      hemiLight.intensity = t.hemiIntensity;
    }

    function triggerAlign() {
      audio.unlock();
      alignTimer = 1.15;
      setAligning(true);
      audio.alignChord(letters.length);
      window.setTimeout(() => setAligning(false), 900);
    }

    function triggerShake() {
      audio.unlock();
      setInteracted(true);
      alignTimer = 0;
      world.alignStrength = 0;
      const angle = Math.random() * Math.PI * 2;
      world.shake(new THREE.Vector3(Math.cos(angle) * 4.8, 5.4, Math.sin(angle) * 4.2));
      for (let i = 0; i < Math.min(3, letters.length); i++) {
        audio.thump(i * 2, 0.7);
      }
    }

    engineRef.current = {
      rebuildWordmark,
      updateMaterialStyle,
      updateStiffness,
      applyTheme,
      triggerAlign,
      triggerShake,
    };

    // Initial Wordmark Build
    rebuildWordmark(liveText, activeFinish, colorway);

    // 7. Pointer Interaction: Grab, Stretch, Hold-to-Launch, Rim Tilt
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const localRayOrigin = new THREE.Vector3();
    const localRayDir = new THREE.Vector3();
    const hitPoint = new THREE.Vector3();
    const invRigMat = new THREE.Matrix4();

    let mode: "none" | "letter" | "tilt" = "none";
    let grabbedBody: SoftLetterBody | null = null;
    let downTime = 0;
    let downX = 0;
    let downY = 0;
    let movedDist = 0;
    let tiltTargetX = 0;
    let tiltTargetZ = 0;
    let tiltCurX = 0;
    let tiltCurZ = 0;
    const keysDown = new Set<string>();

    function updateRay(clientX: number, clientY: number) {
      const rect = renderer.domElement.getBoundingClientRect();
      ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ndc, camera);
      tiltRig.updateMatrixWorld();
      invRigMat.copy(tiltRig.matrixWorld).invert();
      localRayOrigin.copy(raycaster.ray.origin).applyMatrix4(invRigMat);
      localRayDir
        .copy(raycaster.ray.direction)
        .transformDirection(invRigMat)
        .normalize();
    }

    function onPointerDown(e: PointerEvent) {
      if (e.button !== 0) return;
      audio.unlock();
      updateRay(e.clientX, e.clientY);
      downX = e.clientX;
      downY = e.clientY;
      movedDist = 0;
      downTime = performance.now();

      const pick = world.pick(localRayOrigin, localRayDir);
      if (pick) {
        mode = "letter";
        grabbedBody = pick.body;
        alignTimer = 0;
        world.alignStrength = 0;
        setInteracted(true);
        controls.enabled = false;
        renderer.domElement.style.cursor = "grabbing";
        renderer.domElement.style.touchAction = "none";
        dragPlane.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 1, 0), pick.point);
        world.grab(pick.body, pick.index, pick.point);
        const inst = pick.body.letterRef;
        if (inst) {
          inst.squeezeVel += 1.6;
          audio.thump(inst.noteIdx, 0.55);
        }
        renderer.domElement.setPointerCapture(e.pointerId);
        return;
      }

      // Check tray rim drag to tilt shadowbox
      const rimHits = raycaster.intersectObjects(tray.rimMeshes, false);
      if (rimHits.length > 0) {
        mode = "tilt";
        setInteracted(true);
        controls.enabled = false;
        renderer.domElement.style.cursor = "move";
        renderer.domElement.style.touchAction = "none";
        renderer.domElement.setPointerCapture(e.pointerId);
      }
    }

    function onPointerMove(e: PointerEvent) {
      if (mode === "none") {
        updateRay(e.clientX, e.clientY);
        const hoverPick = world.pick(localRayOrigin, localRayDir);
        renderer.domElement.style.cursor = hoverPick ? "grab" : "default";
        return;
      }

      const dx = e.clientX - downX;
      const dy = e.clientY - downY;
      movedDist = Math.hypot(dx, dy);

      if (mode === "letter" && grabbedBody) {
        updateRay(e.clientX, e.clientY);
        const localRay = new THREE.Ray(localRayOrigin, localRayDir);
        if (localRay.intersectPlane(dragPlane, hitPoint)) {
          const lift = clampNum(0.32 + movedDist * 0.0025, 0.22, 1.35);
          hitPoint.x = clampNum(hitPoint.x, -TRAY_HALF_X + 0.25, TRAY_HALF_X - 0.25);
          hitPoint.z = clampNum(hitPoint.z, -TRAY_HALF_Z + 0.25, TRAY_HALF_Z - 0.25);
          hitPoint.y = Math.max(lift, hitPoint.y);
          world.moveGrab(hitPoint);
        }
      } else if (mode === "tilt") {
        tiltTargetZ = clampNum(-dx * 0.0024, -0.32, 0.32);
        tiltTargetX = clampNum(dy * 0.0024, -0.32, 0.32);
      }
    }

    function onPointerUp(e: PointerEvent) {
      if (mode === "letter" && grabbedBody) {
        const heldMs = performance.now() - downTime;
        // Hold & release stationary = squishy spring launch!
        if (movedDist < 12) {
          const launchStrength = heldMs > 280 ? 8.2 : 4.2;
          world.poke(
            grabbedBody,
            grabbedBody.center,
            new THREE.Vector3(randRange(-0.22, 0.22), 1, randRange(-0.22, 0.22)).normalize(),
            launchStrength
          );
          if (grabbedBody.letterRef) {
            grabbedBody.letterRef.squeezeVel += heldMs > 280 ? 3.2 : 1.5;
            audio.thump(grabbedBody.letterRef.noteIdx, heldMs > 280 ? 0.95 : 0.6);
          }
        }
        world.release();
        grabbedBody = null;
      } else if (mode === "tilt") {
        tiltTargetX = 0;
        tiltTargetZ = 0;
      }

      mode = "none";
      controls.enabled = true;
      renderer.domElement.style.cursor = "default";
      renderer.domElement.style.touchAction = "pan-y";
      if (renderer.domElement.hasPointerCapture(e.pointerId)) {
        renderer.domElement.releasePointerCapture(e.pointerId);
      }
    }

    function onKeyDown(e: KeyboardEvent) {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.code === "Space") {
        e.preventDefault();
        triggerShake();
      } else if (e.key === "r" || e.key === "R") {
        triggerAlign();
      } else if (e.key.startsWith("Arrow")) {
        e.preventDefault();
        keysDown.add(e.key);
        setInteracted(true);
      }
    }

    function onKeyUp(e: KeyboardEvent) {
      keysDown.delete(e.key);
    }

    function onContextMenu(e: MouseEvent) {
      e.preventDefault();
    }

    renderer.domElement.addEventListener("contextmenu", onContextMenu);
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    // 8. ResizeObserver + Tab Visibility Pause
    const ro = new ResizeObserver(() => {
      const w = host.clientWidth || 1;
      const h = host.clientHeight || 1;
      const nextAsp = w / h;
      camera.aspect = nextAsp;
      camera.fov = computeResponsiveFov(nextAsp);
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    ro.observe(host);

    let paused = false;
    const onVisibility = () => {
      paused = document.hidden;
    };
    document.addEventListener("visibilitychange", onVisibility);

    // 9. Animation Loop
    let rafId = 0;
    let lastTime = performance.now();
    const upVec = new THREE.Vector3(0, 1, 0);
    const localGrav = new THREE.Vector3();

    function animate(now: number) {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min((now - lastTime) / 1000, 1 / 30);
      lastTime = now;
      if (paused) return;

      // Keyboard tray tilt
      let kTiltX = 0;
      let kTiltZ = 0;
      if (keysDown.has("ArrowUp")) kTiltX -= 0.28;
      if (keysDown.has("ArrowDown")) kTiltX += 0.28;
      if (keysDown.has("ArrowLeft")) kTiltZ += 0.28;
      if (keysDown.has("ArrowRight")) kTiltZ -= 0.28;

      const goalX = mode === "tilt" ? tiltTargetX : kTiltX;
      const goalZ = mode === "tilt" ? tiltTargetZ : kTiltZ;
      const tiltLerp = 1 - Math.exp(-dt * 9);
      tiltCurX += (goalX - tiltCurX) * tiltLerp;
      tiltCurZ += (goalZ - tiltCurZ) * tiltLerp;
      tiltRig.rotation.set(tiltCurX, 0, tiltCurZ);

      // Lift shadowbox cleanly by exact lowest-corner drop so it NEVER clips through the tabletop plinth when tilted
      const outerX = TRAY_HALF_X + WALL_T;
      const outerZ = TRAY_HALF_Z + WALL_T;
      const cornerClearance =
        Math.abs(Math.sin(tiltCurZ)) * outerX +
        Math.abs(Math.sin(tiltCurX)) * outerZ +
        (1 - Math.cos(tiltCurX) * Math.cos(tiltCurZ)) * 0.16;
      tiltRig.position.y = cornerClearance;

      // Rotate gravity into tilted tray frame
      localGrav.set(0, -12.6, 0).applyEuler(new THREE.Euler(-tiltCurX, 0, -tiltCurZ));
      world.gravity.copy(localGrav);

      // Hold-to-squash spring charge
      if (mode === "letter" && grabbedBody && movedDist < 12) {
        const held = clampNum((now - downTime - 160) / 500, 0, 1);
        const squashY = 1 - held * 0.28;
        const bulgeXZ = 1 + held * 0.14;
        grabbedBody.restScale.set(bulgeXZ, squashY, bulgeXZ);
      }

      // Magnetic Snap Align decay curve
      if (alignTimer > 0) {
        alignTimer = Math.max(0, alignTimer - dt);
        world.alignStrength = clampNum(alignTimer * 1.4, 0, 1);
      } else {
        world.alignStrength *= Math.exp(-dt * 12);
      }

      // Spring wobble decay on letters
      for (const l of letters) {
        if (!(mode === "letter" && grabbedBody === l.body && movedDist < 12)) {
          l.squeezeVel += (-48 * l.squeeze - 8.5 * l.squeezeVel) * dt;
          l.squeeze += l.squeezeVel * dt;
          const sy = clampNum(1 - l.squeeze * 0.08, 0.78, 1.24);
          const sxz = 1 / Math.sqrt(sy);
          l.body.restScale.set(sxz, sy, sxz);
        }
      }

      if (!reducedMotion) {
        world.step(dt);
      }
      for (const l of letters) l.skin.update();

      // Subtle breathing idle camera float only when user is not orbiting
      controls.update();
      renderer.render(scene, camera);
      void upVec;
    }

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
      renderer.domElement.removeEventListener("contextmenu", onContextMenu);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      engineRef.current = null;
      clearLetters();
      controls.dispose();
      tray.dispose();
      plinthGeo.dispose();
      plinthMat.dispose();
      sharedMaps.dispose();
      envTarget.dispose();
      audio.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === host) {
        host.removeChild(renderer.domElement);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Hot-rebuild 3D wordmark when liveText changes (zero WebGL remount!)
  useEffect(() => {
    engineRef.current?.rebuildWordmark(liveText, activeFinish, colorway);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [liveText]);

  // Hot-swap finish or colorway on live letters
  useEffect(() => {
    engineRef.current?.updateMaterialStyle(activeFinish, colorway);
  }, [activeFinish, colorway]);

  // Hot-update soft-body stiffness
  useEffect(() => {
    engineRef.current?.updateStiffness(stiffness);
  }, [stiffness]);

  const hud = THEME_STUDIO_TINTS[activeTheme] ?? THEME_STUDIO_TINTS.original;

  return (
    <section
      ref={containerRef}
      aria-label="Interactive 3D Puffy Wordmark Hero"
      className={`relative w-full h-screen min-h-[680px] max-h-[1120px] overflow-hidden select-none ${className}`}
      style={{ backgroundColor: hud.bgHex, color: hud.hudText }}
    >
      {/* Full-Bleed WebGL Canvas Stage */}
      <div ref={canvasHostRef} className="absolute inset-0 w-full h-full" />

      {showOverlay && (
        <>
          {/* TOP ARCHITECTURAL HEADER BAR */}
          <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex flex-wrap items-center justify-between gap-3 px-5 py-5 sm:px-8 sm:py-6">
            {/* Left: Brand Monogram & Live Engine Badge */}
            <div
              className="pointer-events-auto flex items-center gap-3 rounded-full px-4 py-2 backdrop-blur-md"
              style={{
                backgroundColor: hud.hudGlassBg,
                border: `1px solid ${hud.hudBorder}`,
              }}
            >
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-500" />
              </span>
              <span className="text-[11px] font-semibold tracking-[0.22em] uppercase">
                WUI // STUDIO
              </span>
              <span
                className="hidden sm:inline-block h-3 w-px"
                style={{ backgroundColor: hud.hudBorder }}
              />
              <span
                className="hidden sm:inline-block font-mono text-[10px] tracking-[0.14em] uppercase"
                style={{ color: hud.hudMuted }}
              >
                SOFT-BODY TYPE
              </span>
            </div>

            {/* Right: Live Custom Wordmark Input + Quick Presets */}
            <div className="pointer-events-auto flex flex-wrap items-center gap-2">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const next = draftText.trim();
                  if (next) setLiveText(next);
                }}
                className="flex items-center gap-2 rounded-full px-3.5 py-1.5 backdrop-blur-md transition-[border-color,box-shadow] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)]"
                style={{
                  backgroundColor: hud.hudGlassBg,
                  border: `1px solid ${hud.hudBorder}`,
                }}
              >
                <span
                  className="font-mono text-[10px] tracking-[0.14em] uppercase"
                  style={{ color: hud.hudMuted }}
                >
                  TEXT
                </span>
                <input
                  type="text"
                  value={draftText}
                  maxLength={15}
                  aria-label="Customize 3D wordmark text"
                  onChange={(e) => setDraftText(e.target.value.toUpperCase())}
                  placeholder="WUI STUDIO"
                  className="w-32 sm:w-40 bg-transparent text-xs font-semibold tracking-[0.12em] uppercase outline-none placeholder:opacity-45"
                  style={{ color: hud.hudText }}
                />
                <button
                  type="submit"
                  className="rounded-full px-2.5 py-1 text-[10px] font-semibold tracking-[0.12em] uppercase transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.96] cursor-pointer"
                  style={{
                    backgroundColor: hud.hudAccentBg,
                    color: hud.hudAccentText,
                  }}
                >
                  DROP
                </button>
              </form>

              <div className="hidden lg:flex items-center gap-1.5">
                {QUICK_PRESETS.map((preset) => {
                  const isCurrent = liveText.trim().toUpperCase() === preset;
                  return (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        setDraftText(preset);
                        setLiveText(preset);
                      }}
                      className="rounded-full px-3 py-1.5 font-mono text-[10px] tracking-[0.1em] uppercase backdrop-blur-md transition-[transform,opacity] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.96] cursor-pointer"
                      style={{
                        backgroundColor: isCurrent ? hud.hudAccentBg : hud.hudGlassBg,
                        color: isCurrent ? hud.hudAccentText : hud.hudMuted,
                        border: `1px solid ${hud.hudBorder}`,
                      }}
                    >
                      {preset}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* BOTTOM EDITORIAL FOOTER + TACTILE STUDIO DOCK */}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex flex-col gap-4 px-5 pb-6 sm:px-8 sm:pb-8 md:flex-row md:items-end md:justify-between">
            {/* Bottom-Left: Editorial Copy & CTA */}
            <div className="pointer-events-auto max-w-md space-y-3">
              <p
                className="text-xs sm:text-[13px] leading-relaxed font-medium"
                style={{ color: hud.hudMuted }}
              >
                {subtitle}
              </p>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => engineRef.current?.triggerAlign()}
                  className="group inline-flex items-center gap-2.5 rounded-full px-5 py-2.5 text-xs font-semibold tracking-[0.14em] uppercase transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.97] cursor-pointer"
                  style={{
                    backgroundColor: hud.hudAccentBg,
                    color: hud.hudAccentText,
                  }}
                >
                  <span>{ctaLabel}</span>
                  <span
                    aria-hidden="true"
                    className="inline-block transition-transform duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] group-hover:translate-x-0.5"
                  >
                    &rarr;
                  </span>
                </button>

                <span
                  className="font-mono text-[10px] tracking-[0.14em] uppercase transition-opacity duration-500"
                  style={{
                    color: hud.hudMuted,
                    opacity: interacted ? 0 : 0.9,
                  }}
                >
                  Drag letters &middot; Right-drag to orbit &middot; Drag rim to tilt &middot; Space to shake
                </span>
              </div>
            </div>

            {/* Bottom-Right: Material Finish Switcher + Physics Actions */}
            <div className="pointer-events-auto flex flex-wrap items-center gap-2">
              <div
                className="flex items-center gap-1 rounded-full p-1 backdrop-blur-md"
                style={{
                  backgroundColor: hud.hudGlassBg,
                  border: `1px solid ${hud.hudBorder}`,
                }}
              >
                {FINISH_OPTIONS.map((opt) => {
                  const active = activeFinish === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setActiveFinish(opt.id)}
                      className="rounded-full px-3 py-1.5 text-[11px] font-medium tracking-[0.04em] transition-[background-color,color,transform] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.96] cursor-pointer"
                      style={{
                        backgroundColor: active ? hud.hudAccentBg : "transparent",
                        color: active ? hud.hudAccentText : hud.hudMuted,
                      }}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => engineRef.current?.triggerAlign()}
                title="Magnetically realign letters (R)"
                className="rounded-full px-3.5 py-2 text-[11px] font-semibold tracking-[0.08em] uppercase backdrop-blur-md transition-[transform,opacity] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.96] cursor-pointer"
                style={{
                  backgroundColor: aligning ? hud.hudAccentBg : hud.hudGlassBg,
                  color: aligning ? hud.hudAccentText : hud.hudText,
                  border: `1px solid ${hud.hudBorder}`,
                }}
              >
                {aligning ? "Aligning..." : "Snap Align"}
              </button>

              <button
                type="button"
                onClick={() => engineRef.current?.triggerShake()}
                title="Shake shadowbox (Space)"
                className="rounded-full px-3.5 py-2 text-[11px] font-semibold tracking-[0.08em] uppercase backdrop-blur-md transition-transform duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] active:scale-[0.96] cursor-pointer"
                style={{
                  backgroundColor: hud.hudGlassBg,
                  color: hud.hudText,
                  border: `1px solid ${hud.hudBorder}`,
                }}
              >
                Shake
              </button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}

export default HeroPuffyWordmark3D;
