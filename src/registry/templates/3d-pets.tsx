"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export type ThreeDPetsTimeOfDay = "night" | "day" | "auto";
export type ThreeDPetsSpecies =
  | "bear"
  | "bunny"
  | "cat"
  | "frog"
  | "chick"
  | "pig"
  | "penguin"
  | "seal";

export interface ThreeDPetsProps {
  /** Lighting mode: "night" (warm knitted lamp & candle), "day" (window sunlight & steaming tea), or "auto" (local clock) */
  timeOfDay?: ThreeDPetsTimeOfDay;
  /** Number of needle-felted soft-body pets dropped into the basket on boot */
  petCount?: number;
  /** Soft-body shape-matching stiffness (0.12 = extra jiggly, 0.38 = firmer plush) */
  stiffness?: number;
  /** Multi-shell needle-felt fuzz fiber length */
  fuzzLength?: number;
  /** Enable procedural Web Audio squeaks, chimes, stretch creaks, and cat purring */
  enableAudio?: boolean;
  /** Show subtle interactive day/night & shake HUD pill in bottom corner */
  showHud?: boolean;
  /** Optional wrapper class name */
  className?: string;
}

// ============================================================================
// 1. POSITION-BASED SHAPE-MATCHING SOFT-BODY PHYSICS ENGINE
// ============================================================================

const MAX_SPEED = 25;
const MAX_RELEASE_SPEED = 14;
const GRAB_RADIUS_MULT = 2.2;
const GRAB_STIFFNESS = 0.7;
const GRAB_MAX_STEP = 0.06;
const IMPACT_THRESHOLD = 1.2;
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

interface SoftBody {
  id: number;
  n: number;
  radius: number;
  pos: Float32Array;
  vel: Float32Array;
  rest: Float32Array;
  center: THREE.Vector3;
  velocity: THREE.Vector3;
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
  animal?: PetInstance;
}

interface GrabHandle {
  body: SoftBody;
  target: THREE.Vector3;
  count: number;
  ids: Int32Array;
  w: Float32Array;
  off: Float32Array;
}

interface PickHit {
  body: SoftBody;
  index: number;
  distance: number;
  point: THREE.Vector3;
}

class SoftBodyWorld {
  halfX: number;
  halfZ: number;
  floorY: number;
  wallHeight: number;
  wallThickness: number;
  gravity: THREE.Vector3;
  substeps: number;
  friction: number;
  bodies: SoftBody[] = [];
  onImpact: ((body: SoftBody, strength: number) => void) | null = null;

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
  private _fireB: SoftBody[] = [];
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
  private _ff = 0.125;

  constructor({
    halfX = 3,
    halfZ = 2,
    floorY = 0,
    wallHeight = 0.5,
    wallThickness = 0.26,
    gravity = -12,
    substeps = 6,
    friction = 0.5,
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
    stiffness = 0.25,
    beta = 0.35,
    damping = 0.995,
    position = { x: 0, y: 1, z: 0 },
    yaw = 0,
    velocity = { x: 0, y: 0, z: 0 },
  }: {
    rest: Float32Array;
    radius: number;
    stiffness?: number;
    beta?: number;
    damping?: number;
    position?: Vec3Like;
    yaw?: number;
    velocity?: Vec3Like;
  }): SoftBody {
    const n = (rest.length / 3) | 0;
    const body: SoftBody = {
      id: this._nextId++,
      n,
      radius,
      pos: new Float32Array(n * 3),
      vel: new Float32Array(n * 3),
      rest: Float32Array.from(rest),
      center: new THREE.Vector3(),
      velocity: new THREE.Vector3(),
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

  removeBody(body: SoftBody): void {
    const idx = this.bodies.indexOf(body);
    if (idx < 0) return;
    if (this._grab && this._grab.body === body) this._grab = null;
    this.bodies.splice(idx, 1);
  }

  private _place(body: SoftBody, pos: Vec3Like, yaw: number, vel: Vec3Like): void {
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

  place(body: SoftBody, pos: Vec3Like, yaw = 0, vel: Vec3Like = { x: 0, y: 0, z: 0 }): void {
    if (this._grab && this._grab.body === body) this._grab = null;
    body.restScale.set(1, 1, 1);
    this._place(body, pos, yaw, vel);
  }

  private _resetBody(body: SoftBody): void {
    this.place(body, { x: 0, y: 2.5, z: 0 });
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

    this._cellInv = 1 / (2 * maxRad);
    this._ff = Math.min(0.9, this.friction * 0.25);

    const gx = this.gravity.x * h;
    const gy = this.gravity.y * h;
    const gz = this.gravity.z * h;

    for (let stepIdx = 0; stepIdx < sub; stepIdx++) {
      for (let i = 0; i < count; i++) {
        const b = bodies[i];
        const pos = b.pos;
        const vel = b.vel;
        const old = b._old;
        const len = b.n * 3;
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
          pos[j] = x + vel[j] * h;
          pos[j + 1] = y + vel[j + 1] * h;
          pos[j + 2] = z + vel[j + 2] * h;
        }
      }

      this._applyGrab();
      for (let i = 0; i < count; i++) this._shapeMatch(bodies[i], this._ks[i]);

      this._impSum.fill(0);
      this._impCnt.fill(0);
      this._floorCnt.fill(0);

      for (let iter = 0; iter < COLLISION_ITERS; iter++) {
        const first = iter === 0;
        if (count > 1) {
          if (first) this._buildHash();
          this._collide(h, first);
        }
        for (let i = 0; i < count; i++) this._bounds(bodies[i], i, h, first);
      }

      for (let i = 0; i < count; i++) {
        const b = bodies[i];
        if (!this._updateVel(b, h)) this._resetBody(b);
        if (this._impCnt[i] >= 3) {
          const avgImp = this._impSum[i] / this._impCnt[i];
          if (avgImp > this._impMax[i]) this._impMax[i] = avgImp;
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
      for (let i = 0; i < this._fireB.length; i++) {
        this.onImpact(this._fireB[i], this._fireS[i]);
      }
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
    const r00 = R[0],
      r10 = R[1],
      r20 = R[2];
    const r01 = R[3],
      r11 = R[4],
      r21 = R[5];
    const r02 = R[6],
      r12 = R[7],
      r22 = R[8];
    const maxStepSq = GRAB_MAX_STEP * GRAB_MAX_STEP;

    for (let i = 0; i < g.count; i++) {
      const pIdx = g.ids[i] * 3;
      const ox = g.off[i * 3];
      const oy = g.off[i * 3 + 1];
      const oz = g.off[i * 3 + 2];
      const k = GRAB_STIFFNESS * g.w[i];
      let dx = (tgt.x + r00 * ox + r01 * oy + r02 * oz - pos[pIdx]) * k;
      let dy = (tgt.y + r10 * ox + r11 * oy + r12 * oz - pos[pIdx + 1]) * k;
      let dz = (tgt.z + r20 * ox + r21 * oy + r22 * oz - pos[pIdx + 2]) * k;
      const dSq = dx * dx + dy * dy + dz * dz;
      if (dSq > maxStepSq) {
        const s = GRAB_MAX_STEP / Math.sqrt(dSq);
        dx *= s;
        dy *= s;
        dz *= s;
      }
      pos[pIdx] += dx;
      pos[pIdx + 1] += dy;
      pos[pIdx + 2] += dz;
    }
  }

  private _shapeMatch(body: SoftBody, ks: number): void {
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
      const px = pos[i] - cx;
      const py = pos[i + 1] - cy;
      const pz = pos[i + 2] - cz;
      const qx = rest[i];
      const qy = rest[i + 1];
      const qz = rest[i + 2];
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
      const halfSin = Math.sin(omega * 0.5) / omega;
      const dx = ox * halfSin;
      const dy = oy * halfSin;
      const dz = oz * halfSin;
      const dw = Math.cos(omega * 0.5);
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
    const oneMinusB = 1 - beta;
    const sx = Math.max(sc.x, 0.2);
    const sy = Math.max(sc.y, 0.2);
    const sz = Math.max(sc.z, 0.2);

    const g00 = (beta * vp00 + oneMinusB * r00) * sx;
    const g01 = (beta * vp01 + oneMinusB * r01) * sy;
    const g02 = (beta * vp02 + oneMinusB * r02) * sz;
    const g10 = (beta * vp10 + oneMinusB * r10) * sx;
    const g11 = (beta * vp11 + oneMinusB * r11) * sy;
    const g12 = (beta * vp12 + oneMinusB * r12) * sz;
    const g20 = (beta * vp20 + oneMinusB * r20) * sx;
    const g21 = (beta * vp21 + oneMinusB * r21) * sy;
    const g22 = (beta * vp22 + oneMinusB * r22) * sz;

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

  private _updateVel(body: SoftBody, h: number): boolean {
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
      if (vSq > 625) {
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

  private _bounds(body: SoftBody, bodyIdx: number, h: number, recordImpact: boolean): void {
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
        if (recordImpact) {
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
            if (recordImpact && vn < -0.5) {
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
            if (recordImpact && vn < -0.5) {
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

    if (recordImpact) {
      this._impSum[bodyIdx] += impSum;
      this._impCnt[bodyIdx] += impCnt;
      this._floorCnt[bodyIdx] += floorCnt;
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

  private _collide(h: number, recordImpact: boolean): void {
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
      const cx = Math.floor(xi * cInv);
      const cy = Math.floor(yi * cInv);
      const cz = Math.floor(zi * cInv);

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
              if (recordImpact) {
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
    let bestBody: SoftBody | null = null;
    let bestIdx = -1;

    for (const body of this.bodies) {
      const pos = body.pos;
      const r = body.radius * 1.5;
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

  grab(body: SoftBody, particleIdx: number, targetPoint: THREE.Vector3): void {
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

  poke(body: SoftBody, point: THREE.Vector3, dir: THREE.Vector3, strength: number): void {
    const pos = body.pos;
    const vel = body.vel;
    const rad = 0.45;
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
    const jitter = 0.3 * impulse.length();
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
// 2. 4-NEIGHBOR IDW SOFT-BODY MESH & FACE ANCHOR SKINNING
// ============================================================================

const SKIN_K = 4;

interface AnchorDef {
  pos: [number, number, number];
  normal: [number, number, number];
}

function buildIdwBindings(rest: Float32Array, restCount: number, pts: Float32Array, ptCount: number) {
  const idx = new Uint16Array(ptCount * SKIN_K);
  const w = new Float32Array(ptCount * SKIN_K);
  const off = new Float32Array(ptCount * 3);
  const bestIdx = new Int32Array(SKIN_K);
  const bestDist = new Float64Array(SKIN_K);

  for (let p = 0; p < ptCount; p++) {
    const px = pts[p * 3],
      py = pts[p * 3 + 1],
      pz = pts[p * 3 + 2];
    bestDist.fill(Infinity);
    bestIdx.fill(0);

    for (let r = 0; r < restCount; r++) {
      const dx = px - rest[r * 3];
      const dy = py - rest[r * 3 + 1];
      const dz = pz - rest[r * 3 + 2];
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
    const rawW = [0, 0, 0, 0];
    for (let k = 0; k < SKIN_K; k++) {
      if (bestDist[k] === Infinity) {
        bestIdx[k] = bestIdx[0];
        bestDist[k] = bestDist[0];
      }
      const d = Math.sqrt(bestDist[k]) + 0.02;
      rawW[k] = 1 / (d * d);
      wSum += rawW[k];
    }

    let ox = 0,
      oy = 0,
      oz = 0;
    for (let k = 0; k < SKIN_K; k++) {
      const r = bestIdx[k];
      const wk = rawW[k] / wSum;
      idx[p * SKIN_K + k] = r;
      w[p * SKIN_K + k] = wk;
      ox += wk * (px - rest[r * 3]);
      oy += wk * (py - rest[r * 3 + 1]);
      oz += wk * (pz - rest[r * 3 + 2]);
    }
    off[p * 3] = ox;
    off[p * 3 + 1] = oy;
    off[p * 3 + 2] = oz;
  }

  return { idx, w, off };
}

function bindSoftSkin(body: SoftBody, geo: THREE.BufferGeometry, anchors: AnchorDef[]) {
  const posAttr = geo.attributes.position as THREE.BufferAttribute;
  posAttr.setUsage(THREE.DynamicDrawUsage);
  const posArr = posAttr.array as Float32Array;
  const vCount = posAttr.count;
  const vertBind = buildIdwBindings(body.rest, body.n, Float32Array.from(posArr), vCount);
  const idxArr = geo.index!.array;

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
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), Math.sqrt(maxR2) * 2);

  const aCount = anchors.length;
  const restAPos = new Float32Array(aCount * 3);
  const restANorm = new Float32Array(aCount * 3);
  for (let i = 0; i < aCount; i++) {
    restAPos.set(anchors[i].pos, i * 3);
    restANorm.set(anchors[i].normal, i * 3);
  }
  const anchorBind = buildIdwBindings(body.rest, body.n, restAPos, aCount);
  const anchorPos = new Float32Array(aCount * 3);
  const anchorNormal = new Float32Array(aCount * 3);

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

    const { idx, w, off } = vertBind;
    for (let i = 0; i < vCount; i++) {
      const k4 = i * SKIN_K;
      const p0 = idx[k4] * 3,
        p1 = idx[k4 + 1] * 3,
        p2 = idx[k4 + 2] * 3,
        p3 = idx[k4 + 3] * 3;
      const w0 = w[k4],
        w1 = w[k4 + 1],
        w2 = w[k4 + 2],
        w3 = w[k4 + 3];
      const ox = off[i * 3],
        oy = off[i * 3 + 1],
        oz = off[i * 3 + 2];
      posArr[i * 3] =
        w0 * p[p0] + w1 * p[p1] + w2 * p[p2] + w3 * p[p3] + m00 * ox + m01 * oy + m02 * oz;
      posArr[i * 3 + 1] =
        w0 * p[p0 + 1] +
        w1 * p[p1 + 1] +
        w2 * p[p2 + 1] +
        w3 * p[p3 + 1] +
        m10 * ox +
        m11 * oy +
        m12 * oz;
      posArr[i * 3 + 2] =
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
    for (let i = 0; i < idxArr.length; i += 3) {
      const a = idxArr[i] * 3,
        b = idxArr[i + 1] * 3,
        c = idxArr[i + 2] * 3;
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

    // Cofactor matrix for deformed face anchor normals
    const c00 = m11 * m22 - m21 * m12;
    const c01 = m21 * m02 - m10 * m22;
    const c02 = m10 * m12 - m11 * m02;
    const c10 = m02 * m21 - m01 * m22;
    const c11 = m00 * m22 - m02 * m20;
    const c12 = m01 * m20 - m00 * m21;
    const c20 = m01 * m12 - m02 * m11;
    const c21 = m02 * m10 - m00 * m12;
    const c22 = m00 * m11 - m01 * m10;
    const detSign = m00 * c00 + m01 * c01 + m02 * c02 < 0 ? -1 : 1;

    const aIdx = anchorBind.idx;
    const aW = anchorBind.w;
    const aOff = anchorBind.off;
    for (let i = 0; i < aCount; i++) {
      const k4 = i * SKIN_K;
      const p0 = aIdx[k4] * 3,
        p1 = aIdx[k4 + 1] * 3,
        p2 = aIdx[k4 + 2] * 3,
        p3 = aIdx[k4 + 3] * 3;
      const w0 = aW[k4],
        w1 = aW[k4 + 1],
        w2 = aW[k4 + 2],
        w3 = aW[k4 + 3];
      const ox = aOff[i * 3],
        oy = aOff[i * 3 + 1],
        oz = aOff[i * 3 + 2];
      anchorPos[i * 3] =
        w0 * p[p0] + w1 * p[p1] + w2 * p[p2] + w3 * p[p3] + m00 * ox + m01 * oy + m02 * oz;
      anchorPos[i * 3 + 1] =
        w0 * p[p0 + 1] +
        w1 * p[p1 + 1] +
        w2 * p[p2 + 1] +
        w3 * p[p3 + 1] +
        m10 * ox +
        m11 * oy +
        m12 * oz;
      anchorPos[i * 3 + 2] =
        w0 * p[p0 + 2] +
        w1 * p[p1 + 2] +
        w2 * p[p2 + 2] +
        w3 * p[p3 + 2] +
        m20 * ox +
        m21 * oy +
        m22 * oz;

      const rnx = restANorm[i * 3],
        rny = restANorm[i * 3 + 1],
        rnz = restANorm[i * 3 + 2];
      let nx = detSign * (c00 * rnx + c01 * rny + c02 * rnz);
      let ny = detSign * (c10 * rnx + c11 * rny + c12 * rnz);
      let nz = detSign * (c20 * rnx + c21 * rny + c22 * rnz);
      const nl = Math.sqrt(nx * nx + ny * ny + nz * nz);
      if (nl > 1e-8) {
        nx /= nl;
        ny /= nl;
        nz /= nl;
      } else {
        nx = rnx;
        ny = rny;
        nz = rnz;
      }
      anchorNormal[i * 3] = nx;
      anchorNormal[i * 3 + 1] = ny;
      anchorNormal[i * 3 + 2] = nz;
    }
  }

  update();
  return { update, anchorPos, anchorNormal };
}

// ============================================================================
// 3. NEEDLE-FELT & 5-SHELL INSTANCED COMBED FUZZ SHADERS
// ============================================================================

const FELT_NOISE_GLSL = `
float fzHash3( vec3 p ) {
  p = fract( p * 0.1031 );
  p += dot( p, p.zyx + 31.32 );
  return fract( ( p.x + p.y ) * p.z );
}
vec3 fzHash33( vec3 p ) {
  p = fract( p * vec3( 0.1031, 0.1030, 0.0973 ) );
  p += dot( p, p.yxz + 33.33 );
  return fract( ( p.xxy + p.yxx ) * p.zyx );
}
float fzNoise( vec3 p ) {
  vec3 i = floor( p ), f = fract( p );
  f = f * f * ( 3.0 - 2.0 * f );
  return mix(
    mix( mix( fzHash3( i ), fzHash3( i + vec3( 1, 0, 0 ) ), f.x ), mix( fzHash3( i + vec3( 0, 1, 0 ) ), fzHash3( i + vec3( 1, 1, 0 ) ), f.x ), f.y ),
    mix( mix( fzHash3( i + vec3( 0, 0, 1 ) ), fzHash3( i + vec3( 1, 0, 1 ) ), f.x ), mix( fzHash3( i + vec3( 0, 1, 1 ) ), fzHash3( i + vec3( 1, 1, 1 ) ), f.x ), f.y ),
    f.z );
}
float feltTone( vec3 p ) {
  return 0.9 + 0.12 * fzNoise( p * 9.0 ) + 0.06 * fzNoise( p * 60.0 );
}
`;

const FUZZ_VERT_GLSL = `
uniform float uFuzzLength;
uniform float uFuzzLayers;
attribute vec3 comb;
varying float vFuzzShell;
varying float vComb;
@@
float fzShell = float( gl_InstanceID + 1 ) / uFuzzLayers;
float fzComb = length( comb );
vFuzzShell = fzShell;
vComb = min( 1.0, fzComb );
transformed += normalize( normal ) * ( uFuzzLength * fzShell * ( 1.0 - 0.7 * vComb ) );
transformed += comb * uFuzzLength * 3.0 * pow( fzShell, 1.5 );
transformed.y -= 0.35 * uFuzzLength * fzShell * fzShell;
`;

const FUZZ_FRAG_GLSL = `
uniform float uFuzzDensity;
uniform float uFuzzCover;
varying float vFuzzShell;
varying float vComb;
@@
{
  float s = vFuzzShell;
  vec3 g = vFiber * uFuzzDensity;
  vec3 cell = floor( g );
  vec3 local = fract( g ) - 0.5;
  if ( fzHash3( cell + 3.7 ) > uFuzzCover ) discard;
  float hgt = 0.25 + 0.8 * pow( fzHash3( cell + 11.3 ), 1.4 );
  if ( s > hgt ) discard;
  float rad = 0.3 * ( 1.0 - 0.8 * ( s / hgt ) );
  vec3 c = ( fzHash33( cell + 5.1 ) - 0.5 ) * 0.3 + ( fzHash33( cell + 9.9 ) - 0.5 ) * 0.5 * s;
  vec3 n = normalize( vFiberN );
  vec3 d = local - c;
  d -= dot( d, n ) * n;
  if ( length( d ) > rad ) discard;
  diffuseColor.rgb *= mix( 0.84, 1.06, pow( s, 0.7 ) ) * mix( 0.94, 1.06, fzHash3( cell + 1.9 ) );
  diffuseColor.rgb *= 1.0 + 0.25 * vComb;
}
`;

function createFeltCompiler(vertExtra = "", fragExtra = "") {
  return (shader: THREE.WebGLProgramParametersWithUniforms) => {
    const [vHead, vBody] = vertExtra ? vertExtra.split("@@") : ["", ""];
    const [fHead, fBody] = fragExtra ? fragExtra.split("@@") : ["", ""];
    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>\nattribute vec3 fiber;\nattribute vec3 fiberN;\nvarying vec3 vFiber;\nvarying vec3 vFiberN;\n${vHead}`
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>\nvFiber = fiber;\nvFiberN = fiberN;\n${vBody}`
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>\nvarying vec3 vFiber;\nvarying vec3 vFiberN;\n${FELT_NOISE_GLSL}\n${fHead}`
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>\ndiffuseColor.rgb *= feltTone( vFiber );\n${fBody}`
      );
  };
}

function createFeltBaseMaterial(): THREE.MeshPhysicalMaterial {
  const mat = new THREE.MeshPhysicalMaterial({
    color: "#ffffff",
    vertexColors: true,
    roughness: 1,
    metalness: 0,
    sheen: 0.6,
    sheenColor: new THREE.Color("#fff4e6"),
    sheenRoughness: 0.8,
  });
  mat.onBeforeCompile = createFeltCompiler();
  mat.customProgramCacheKey = () => "felt";
  return mat;
}

function attachFuzzShells(
  mesh: THREE.Mesh,
  fuzzGlowUniform: { value: number },
  fuzzLengthUniform: { value: number },
  { density = 110, layers = 5, cover = 0.7 } = {}
): THREE.InstancedMesh {
  const uniforms = {
    uFuzzLength: fuzzLengthUniform,
    uFuzzLayers: { value: layers },
    uFuzzDensity: { value: density },
    uFuzzCover: { value: cover },
  };
  const mat = new THREE.MeshLambertMaterial({ color: "#ffffff", vertexColors: true });
  const baseCompile = createFeltCompiler(FUZZ_VERT_GLSL, FUZZ_FRAG_GLSL);
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms, { uFuzzGlow: fuzzGlowUniform });
    baseCompile(shader);
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float uFuzzGlow;\n")
      .replace(
        "#include <emissivemap_fragment>",
        "#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * uFuzzGlow;\n"
      );
  };
  mat.customProgramCacheKey = () => "feltFuzz";

  const inst = new THREE.InstancedMesh(mesh.geometry, mat, layers);
  const ident = new THREE.Matrix4();
  for (let i = 0; i < layers; i++) inst.setMatrixAt(i, ident);
  inst.instanceMatrix.needsUpdate = true;
  inst.receiveShadow = true;
  inst.frustumCulled = false;
  mesh.add(inst);
  return inst;
}

// ============================================================================
// 4. PROCEDURAL SDF DUAL-CONTOURING FOR ALL 8 ANIMAL SPECIES
// ============================================================================

const SPECIES_LIST: ThreeDPetsSpecies[] = [
  "bear",
  "bunny",
  "cat",
  "frog",
  "chick",
  "pig",
  "penguin",
  "seal",
];

type SdfPrim =
  | { t: 0; c: [number, number, number]; r: number; k: number }
  | { t: 1; c: [number, number, number]; r: [number, number, number]; k: number }
  | { t: 2; a: [number, number, number]; b: [number, number, number]; r: number; k: number }
  | {
      t: 3;
      a: [number, number, number];
      b: [number, number, number];
      r1: number;
      r2: number;
      k: number;
    };

const sph = (c: [number, number, number], r: number, k = 0.1): SdfPrim => ({ t: 0, c, r, k });
const ell = (c: [number, number, number], r: [number, number, number], k = 0.1): SdfPrim => ({
  t: 1,
  c,
  r,
  k,
});
const cap = (
  a: [number, number, number],
  b: [number, number, number],
  r: number,
  k = 0.1
): SdfPrim => ({ t: 2, a, b, r, k });
const cone = (
  a: [number, number, number],
  b: [number, number, number],
  r1: number,
  r2: number,
  k = 0.1
): SdfPrim => ({ t: 3, a, b, r1, r2, k });

const mirrorPt = (p: [number, number, number]): [number, number, number] => [-p[0], p[1], p[2]];
const mirrorPrim = (p: SdfPrim): SdfPrim => {
  if (p.t === 0 || p.t === 1) return { ...p, c: mirrorPt(p.c) };
  return { ...p, a: mirrorPt(p.a), b: mirrorPt(p.b) };
};
const sym = (...prims: SdfPrim[]): SdfPrim[] => prims.flatMap((p) => [p, mirrorPrim(p)]);
const patchGroup = (prims: SdfPrim[], col: string): [SdfPrim, string][] =>
  prims.map((p) => [p, col]);

function evalPrim(p: SdfPrim, x: number, y: number, z: number): number {
  switch (p.t) {
    case 0:
      return Math.hypot(x - p.c[0], y - p.c[1], z - p.c[2]) - p.r;
    case 1: {
      const dx = x - p.c[0],
        dy = y - p.c[1],
        dz = z - p.c[2];
      const r = p.r;
      const k0 = Math.hypot(dx / r[0], dy / r[1], dz / r[2]);
      const k1 = Math.hypot(dx / (r[0] * r[0]), dy / (r[1] * r[1]), dz / (r[2] * r[2]));
      return k1 < 1e-9 ? -Math.min(r[0], r[1], r[2]) : (k0 * (k0 - 1)) / k1;
    }
    case 2: {
      const px = x - p.a[0],
        py = y - p.a[1],
        pz = z - p.a[2];
      const bx = p.b[0] - p.a[0],
        by = p.b[1] - p.a[1],
        bz = p.b[2] - p.a[2];
      const h = Math.min(1, Math.max(0, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz)));
      return Math.hypot(px - bx * h, py - by * h, pz - bz * h) - p.r;
    }
    default: {
      const px = x - p.a[0],
        py = y - p.a[1],
        pz = z - p.a[2];
      const bx = p.b[0] - p.a[0],
        by = p.b[1] - p.a[1],
        bz = p.b[2] - p.a[2];
      const l2 = bx * bx + by * by + bz * bz;
      const rr = p.r1 - p.r2;
      const a2 = l2 - rr * rr;
      const il2 = 1 / l2;
      const yDot = px * bx + py * by + pz * bz;
      const zDot = yDot - l2;
      const cx = px * l2 - bx * yDot;
      const cy = py * l2 - by * yDot;
      const cz = pz * l2 - bz * yDot;
      const x2 = cx * cx + cy * cy + cz * cz;
      const y2 = yDot * yDot * l2;
      const z2 = zDot * zDot * l2;
      const k = Math.sign(rr) * rr * rr * x2;
      if (Math.sign(zDot) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - p.r2;
      if (Math.sign(yDot) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - p.r1;
      return (Math.sqrt(x2 * a2 * il2) + yDot * rr) * il2 - p.r1;
    }
  }
}

function evalSdf(prims: SdfPrim[], x: number, y: number, z: number): number {
  let d = evalPrim(prims[0], x, y, z);
  for (let i = 1; i < prims.length; i++) {
    const p = prims[i];
    const d2 = evalPrim(p, x, y, z);
    const h = Math.max(p.k - Math.abs(d - d2), 0) / p.k;
    d = Math.min(d, d2) - h * h * p.k * 0.25;
  }
  return d;
}

interface SpeciesRecipe {
  pitch: number;
  color: string;
  prims: SdfPrim[];
  patches: [SdfPrim, string][];
  face: {
    head: [number, number, number];
    eye: [number, number, [number, number, number]?];
    cheek: [number, number];
    mouth: [[number, number, number] | null, number, "bear" | "cat" | "frog" | "pig" | "none"];
    size: number;
    whiskers?: boolean;
  };
}

const SPECIES_RECIPES: Record<ThreeDPetsSpecies, SpeciesRecipe> = {
  bear: {
    pitch: 220,
    color: "#c9b596",
    prims: [
      ell([0, 0.34, 0], [0.31, 0.34, 0.27], 0.12),
      sph([0, 0.71, 0.03], 0.26, 0.12),
      ...sym(sph([0.19, 0.93, -0.01], 0.11, 0.08)),
      ell([0, 0.65, 0.24], [0.11, 0.075, 0.09], 0.06),
      ...sym(cone([0.26, 0.52, 0.03], [0.42, 0.38, 0.1], 0.11, 0.1, 0.1)),
      ...sym(cap([0.17, 0.12, 0], [0.19, 0.12, 0.2], 0.12, 0.1)),
    ],
    patches: [
      ...patchGroup(sym(sph([0.2, 0.95, 0.07], 0.065)), "#e09c86"),
      [ell([0, 0.65, 0.3], [0.12, 0.085, 0.07]), "#f5eee2"],
    ],
    face: {
      head: [0, 0.71, 0.03],
      eye: [26, 10],
      cheek: [50, -14],
      mouth: [[0, 0.65, 0.24], 0, "bear"],
      size: 0.1,
    },
  },
  bunny: {
    pitch: 330,
    color: "#7c7470",
    prims: [
      ell([0, 0.38, 0], [0.38, 0.38, 0.33], 0.12),
      ell([0, 0.58, 0.05], [0.36, 0.28, 0.3], 0.14),
      ell([0, 0.13, -0.03], [0.28, 0.13, 0.25], 0.1),
      ...sym(cone([0.31, 0.76, 0.07], [0.4, 0.36, 0.11], 0.09, 0.11, 0.03)),
      sph([0, 0.24, -0.33], 0.09, 0.06),
      ...sym(ell([0.2, 0.1, 0.21], [0.12, 0.1, 0.13], 0.08)),
    ],
    patches: [
      [ell([0, 0.56, 0.3], [0.15, 0.1, 0.08]), "#efe9df"],
      [ell([0, 0.3, 0.29], [0.24, 0.22, 0.1]), "#efe9df"],
      [sph([0, 0.24, -0.4], 0.09), "#efe9df"],
    ],
    face: {
      head: [0, 0.58, 0.05],
      eye: [30, 8],
      cheek: [52, -12],
      mouth: [[0, 0.56, 0.3], 0, "bear"],
      size: 0.135,
    },
  },
  cat: {
    pitch: 294,
    color: "#c85d38",
    prims: [
      ell([0, 0.38, 0], [0.37, 0.38, 0.32], 0.12),
      ell([0, 0.6, 0.04], [0.37, 0.27, 0.29], 0.14),
      ell([0, 0.13, -0.03], [0.28, 0.13, 0.25], 0.1),
      ...sym(cone([0.23, 0.8, 0], [0.28, 0.97, -0.01], 0.11, 0.035, 0.06)),
      cap([0.1, 0.12, -0.3], [0.3, 0.12, -0.2], 0.07, 0.06),
      ...sym(ell([0.2, 0.1, 0.22], [0.11, 0.1, 0.12], 0.08)),
    ],
    patches: [
      [ell([0, 0.57, 0.3], [0.15, 0.1, 0.08]), "#f4e8d4"],
      [ell([0, 0.32, 0.28], [0.23, 0.24, 0.1]), "#f4e8d4"],
      [ell([0, 0.83, 0.17], [0.035, 0.09, 0.1]), "#8e391e"],
      ...patchGroup(sym(ell([0.1, 0.81, 0.18], [0.03, 0.08, 0.1])), "#8e391e"),
      ...patchGroup(
        sym(ell([0.37, 0.5, 0], [0.08, 0.035, 0.18]), ell([0.38, 0.37, 0], [0.08, 0.035, 0.2])),
        "#8e391e"
      ),
      ...patchGroup(sym(sph([0.26, 0.88, 0.05], 0.045)), "#e7a896"),
    ],
    face: {
      head: [0, 0.6, 0.04],
      eye: [30, 8],
      cheek: [54, -12],
      mouth: [null, -14, "cat"],
      size: 0.135,
    },
  },
  frog: {
    pitch: 185,
    color: "#6f8a67",
    prims: [
      ell([0, 0.3, 0], [0.36, 0.3, 0.32], 0.12),
      ell([0, 0.5, 0.08], [0.38, 0.26, 0.3], 0.12),
      ...sym(sph([0.2, 0.74, 0.12], 0.15, 0.08)),
      ...sym(ell([0.3, 0.15, -0.08], [0.14, 0.15, 0.2], 0.1)),
      ...sym(ell([0.26, 0.11, 0.25], [0.11, 0.11, 0.14], 0.08)),
    ],
    patches: [[ell([0, 0.22, 0.3], [0.22, 0.16, 0.1]), "#e9e3d2"]],
    face: {
      head: [0, 0.5, 0.08],
      eye: [16, 12, [0.2, 0.74, 0.12]],
      cheek: [55, -10],
      mouth: [null, -14, "frog"],
      size: 0.11,
    },
  },
  chick: {
    pitch: 440,
    color: "#e5b856",
    prims: [
      ell([0, 0.43, 0], [0.36, 0.43, 0.32], 0.12),
      ell([0, 0.68, 0.04], [0.33, 0.26, 0.28], 0.14),
      ell([0, 0.23, 0], [0.42, 0.23, 0.38], 0.05),
      ell([0, 0.4, 0], [0.42, 0.05, 0.38], 0.04),
      ell([0, 0.65, 0.3], [0.08, 0.045, 0.07], 0.04),
      ...sym(ell([0.35, 0.5, 0.03], [0.08, 0.11, 0.1], 0.06)),
    ],
    patches: [
      [ell([0, 0, 0], [2, 0.44, 2]), "#f7f3eb"],
      ...Array.from({ length: 10 }, (_, idx): [SdfPrim, string] => {
        const a = (idx / 10) * Math.PI * 2;
        return [sph([0.42 * Math.sin(a), 0.47, 0.38 * Math.cos(a)], 0.08), "#f7f3eb"];
      }),
      [ell([0, 0.65, 0.33], [0.1, 0.06, 0.08]), "#d98236"],
    ],
    face: {
      head: [0, 0.68, 0.04],
      eye: [30, 10],
      cheek: [54, -12],
      mouth: [[0, 0.65, 0.3], 0, "none"],
      size: 0.13,
    },
  },
  pig: {
    pitch: 165,
    color: "#dfa096",
    prims: [
      ell([0, 0.36, 0], [0.38, 0.36, 0.33], 0.12),
      ell([0, 0.56, 0.05], [0.38, 0.26, 0.3], 0.14),
      ell([0, 0.54, 0.33], [0.12, 0.08, 0.05], 0.03),
      ell([0, 0.13, -0.03], [0.28, 0.13, 0.25], 0.1),
      ...sym(ell([0.27, 0.79, 0.12], [0.13, 0.05, 0.13], 0.04)),
      sph([0, 0.3, -0.33], 0.07, 0.05),
      ...sym(ell([0.2, 0.1, 0.22], [0.12, 0.1, 0.12], 0.08)),
    ],
    patches: [
      [ell([0, 0.54, 0.38], [0.13, 0.09, 0.05]), "#c97b74"],
      [ell([0, 0.3, 0.28], [0.24, 0.2, 0.1]), "#f4eadc"],
    ],
    face: {
      head: [0, 0.56, 0.05],
      eye: [30, 12],
      cheek: [55, -12],
      mouth: [[0, 0.54, 0.33], 0, "pig"],
      size: 0.135,
    },
  },
  penguin: {
    pitch: 247,
    color: "#445373",
    prims: [
      ell([0, 0.45, 0], [0.36, 0.45, 0.32], 0.12),
      ell([0, 0.76, 0.03], [0.28, 0.22, 0.26], 0.15),
      ell([0, 0.7, 0.26], [0.09, 0.055, 0.09], 0.04),
      ...sym(cone([0.33, 0.6, 0], [0.5, 0.4, 0.04], 0.1, 0.08, 0.08)),
      ...sym(ell([0.14, 0.06, 0.15], [0.12, 0.06, 0.17], 0.06)),
    ],
    patches: [
      ...patchGroup(sym(ell([0.1, 0.74, 0.22], [0.16, 0.17, 0.15])), "#f2ece1"),
      [ell([0, 0.36, 0.26], [0.26, 0.28, 0.12]), "#f2ece1"],
      [ell([0, 0.7, 0.3], [0.1, 0.07, 0.09]), "#d89634"],
      ...patchGroup(sym(ell([0.14, 0.05, 0.16], [0.14, 0.07, 0.19])), "#d89634"),
    ],
    face: {
      head: [0, 0.76, 0.03],
      eye: [28, 10],
      cheek: [55, -14],
      mouth: [[0, 0.7, 0.26], 0, "none"],
      size: 0.1,
    },
  },
  seal: {
    pitch: 196,
    color: "#b9bec9",
    prims: [
      cap([0, 0.28, -0.38], [0, 0.34, 0.1], 0.28, 0.1),
      sph([0, 0.62, 0.3], 0.26, 0.12),
      ell([0, 0.55, 0.5], [0.12, 0.08, 0.1], 0.05),
      ...sym(cone([0.06, 0.2, -0.55], [0.2, 0.2, -0.8], 0.11, 0.09, 0.06)),
      ...sym(cone([0.25, 0.28, 0.1], [0.42, 0.14, 0.2], 0.1, 0.08, 0.08)),
    ],
    patches: [
      [ell([0, 0.55, 0.56], [0.13, 0.09, 0.08]), "#f4f1ea"],
      ...patchGroup(sym(ell([0.14, 0.2, -0.75], [0.15, 0.1, 0.14])), "#9ca3b2"),
    ],
    face: {
      head: [0, 0.62, 0.3],
      eye: [26, 18],
      cheek: [50, -12],
      mouth: [[0, 0.55, 0.5], 0, "cat"],
      size: 0.1,
      whiskers: true,
    },
  },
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

function sdfGrad(fn: (x: number, y: number, z: number) => number, x: number, y: number, z: number, eps = 0.004): [number, number, number] {
  return [
    (fn(x + eps, y, z) - fn(x - eps, y, z)) / (2 * eps),
    (fn(x, y + eps, z) - fn(x, y - eps, z)) / (2 * eps),
    (fn(x, y, z + eps) - fn(x, y, z - eps)) / (2 * eps),
  ];
}

function dualContour(fn: (x: number, y: number, z: number) => number, min: number[], max: number[], step: number) {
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

  return { pos: new Float32Array(verts), index: new Uint32Array(indices) };
}

const PARTICLE_STEP = 0.11;

function sampleParticles(
  prims: SdfPrim[],
  fn: (x: number, y: number, z: number) => number,
  min: number[],
  max: number[]
): Float32Array {
  let best: number[] = [];
  let bestScore = -1;
  for (let ox = 0; ox < 3; ox++) {
    for (let oy = 0; oy < 3; oy++) {
      for (let oz = 0; oz < 3; oz++) {
        const pts: number[] = [];
        for (let x = min[0] + (ox / 3) * PARTICLE_STEP; x <= max[0]; x += PARTICLE_STEP) {
          for (let y = min[1] + (oy / 3) * PARTICLE_STEP; y <= max[1]; y += PARTICLE_STEP) {
            for (let z = min[2] + (oz / 3) * PARTICLE_STEP; z <= max[2]; z += PARTICLE_STEP) {
              if (fn(x, y, z) < -0.0275) pts.push(x, y, z);
            }
          }
        }
        let score = 0;
        for (const p of prims) {
          let hits = 0;
          for (let i = 0; i < pts.length && hits < 3; i += 3) {
            if (evalPrim(p, pts[i], pts[i + 1], pts[i + 2]) < -0.0275) hits++;
          }
          score += hits;
        }
        if (score > bestScore) {
          bestScore = score;
          best = pts;
        }
      }
    }
  }
  return new Float32Array(best);
}

function raymarchAnchor(
  fn: (x: number, y: number, z: number) => number,
  origin: [number, number, number],
  azDeg: number,
  elDeg: number
): AnchorDef {
  const az = (azDeg * Math.PI) / 180;
  const el = (elDeg * Math.PI) / 180;
  const dir: [number, number, number] = [
    Math.sin(az) * Math.cos(el),
    Math.sin(el),
    Math.cos(az) * Math.cos(el),
  ];
  const ptAt = (t: number): [number, number, number] => [
    origin[0] + dir[0] * t,
    origin[1] + dir[1] * t,
    origin[2] + dir[2] * t,
  ];
  let lo = 0,
    hi = 0.02;
  while (fn(...ptAt(hi)) < 0 && hi < 2) {
    lo = hi;
    hi += 0.02;
  }
  for (let i = 0; i < 24; i++) {
    const mid = (lo + hi) / 2;
    if (fn(...ptAt(mid)) < 0) lo = mid;
    else hi = mid;
  }
  const pos = ptAt((lo + hi) / 2);
  const g = sdfGrad(fn, pos[0], pos[1], pos[2]);
  const gl = Math.hypot(g[0], g[1], g[2]) || 1;
  return { pos, normal: [g[0] / gl, g[1] / gl, g[2] / gl] };
}

interface CachedSpecies {
  pos: Float32Array;
  index: Uint32Array;
  rest: Float32Array;
  anchors: AnchorDef[];
  col: Float32Array;
  face: SpeciesRecipe["face"];
  pitch: number;
  color: string;
}

const SPECIES_CACHE = new Map<ThreeDPetsSpecies, CachedSpecies>();

function buildSpeciesCache(species: ThreeDPetsSpecies): CachedSpecies {
  const cached = SPECIES_CACHE.get(species);
  if (cached) return cached;

  const recipe = SPECIES_RECIPES[species];
  const prims = recipe.prims;
  const face = recipe.face;
  const fn = (x: number, y: number, z: number) => evalSdf(prims, x, y, z);

  const min = [1e9, 1e9, 1e9];
  const max = [-1e9, -1e9, -1e9];
  for (const p of prims) {
    const pts = p.t === 0 || p.t === 1 ? [p.c] : [p.a, p.b];
    const r =
      p.t === 0
        ? p.r
        : p.t === 1
        ? Math.max(...p.r)
        : p.t === 2
        ? p.r
        : Math.max(p.r1, p.r2);
    for (const pt of pts) {
      for (let a = 0; a < 3; a++) {
        min[a] = Math.min(min[a], pt[a] - r);
        max[a] = Math.max(max[a], pt[a] + r);
      }
    }
  }
  for (let a = 0; a < 3; a++) {
    min[a] -= 0.1;
    max[a] += 0.1;
  }

  const { pos, index } = dualContour(fn, min, max, 0.045);
  const rest = sampleParticles(prims, fn, min, max);
  const [eyeAz, eyeEl, eyeOrigin] = face.eye;
  const eyeCenter = (sign: number): [number, number, number] =>
    eyeOrigin ? [sign * eyeOrigin[0], eyeOrigin[1], eyeOrigin[2]] : face.head;

  const anchors: AnchorDef[] = [
    raymarchAnchor(fn, eyeCenter(-1), -eyeAz, eyeEl),
    raymarchAnchor(fn, eyeCenter(1), eyeAz, eyeEl),
    raymarchAnchor(fn, face.head, -face.cheek[0], face.cheek[1]),
    raymarchAnchor(fn, face.head, face.cheek[0], face.cheek[1]),
    raymarchAnchor(fn, face.mouth[0] ?? face.head, 0, face.mouth[1]),
  ];

  const baseCol = new THREE.Color(recipe.color);
  const patchCol = new THREE.Color();
  const tmpCol = new THREE.Color();
  const col = new Float32Array(pos.length);
  for (let i = 0; i < pos.length; i += 3) {
    tmpCol.copy(baseCol);
    for (const [p, hex] of recipe.patches) {
      const d = evalPrim(p, pos[i], pos[i + 1], pos[i + 2]);
      const t = Math.min(1, Math.max(0, 0.5 - d / 0.03));
      if (t > 0) {
        patchCol.set(hex);
        tmpCol.lerp(patchCol, t);
      }
    }
    col[i] = tmpCol.r;
    col[i + 1] = tmpCol.g;
    col[i + 2] = tmpCol.b;
  }

  // Recenter mesh, particles, and face anchors around particle centroid
  const com = [0, 0, 0];
  const pCount = rest.length / 3;
  for (let i = 0; i < rest.length; i++) com[i % 3] += rest[i] / pCount;
  for (let i = 0; i < rest.length; i++) rest[i] -= com[i % 3];
  for (let i = 0; i < pos.length; i++) pos[i] -= com[i % 3];
  for (const a of anchors) {
    a.pos = [a.pos[0] - com[0], a.pos[1] - com[1], a.pos[2] - com[2]];
  }

  const out: CachedSpecies = {
    pos,
    index,
    rest,
    anchors,
    col,
    face,
    pitch: recipe.pitch,
    color: recipe.color,
  };
  SPECIES_CACHE.set(species, out);
  return out;
}

function createAnimalSpecimen(
  species: ThreeDPetsSpecies,
  feltMat: THREE.MeshPhysicalMaterial,
  scale = 1
) {
  const c = buildSpeciesCache(species);
  const scaledPos = c.pos.map((v) => v * scale);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(scaledPos, 3));
  geo.setAttribute("color", new THREE.BufferAttribute(c.col.slice(), 3));
  geo.setIndex(new THREE.BufferAttribute(c.index.slice(), 1));
  geo.computeVertexNormals();
  geo.setAttribute("fiber", new THREE.BufferAttribute(scaledPos.slice(), 3));
  geo.setAttribute(
    "fiberN",
    new THREE.BufferAttribute((geo.attributes.normal.array as Float32Array).slice(), 3)
  );

  const scaleAnchor = (a: AnchorDef): AnchorDef => ({
    pos: [a.pos[0] * scale, a.pos[1] * scale, a.pos[2] * scale],
    normal: [...a.normal],
  });

  return {
    species,
    geometry: geo,
    rest: c.rest.map((v) => v * scale),
    radius: PARTICLE_STEP * scale * 0.5,
    color: new THREE.Color(c.color),
    material: feltMat,
    face: {
      eyes: [scaleAnchor(c.anchors[0]), scaleAnchor(c.anchors[1])] as [AnchorDef, AnchorDef],
      cheeks: [scaleAnchor(c.anchors[2]), scaleAnchor(c.anchors[3])] as [AnchorDef, AnchorDef],
      mouth: scaleAnchor(c.anchors[4]),
      size: c.face.size * scale,
      mouthStyle: c.face.mouth[2],
      whiskers: Boolean(c.face.whiskers),
    },
    pitch: c.pitch,
  };
}

// ============================================================================
// 5. PROCEDURAL 2D CANVAS FACE ATLAS & EXPRESSION RIG
// ============================================================================

const ATLAS_CELL = 256;
const ATLAS_COLS = 6;
const ATLAS_ROWS = 4;
const INK_EYE = "#1f1517";
const INK_MOUTH = "#3b2326";
const TONGUE_PINK = "#ff8fab";

const ATLAS_SLOTS = {
  eyeOpen: [0, 0],
  eyeSurprised: [1, 0],
  eyeSquintL: [2, 0],
  eyeSquintR: [3, 0],
  eyeHappy: [4, 0],
  eyeSleepy: [5, 0],
  eyeDizzy: [0, 1],
  hlIdle: [1, 1],
  hlSurprised: [2, 1],
  cheek: [3, 1],
  mouthHappy: [1, 2],
  mouthSquint: [2, 2],
  mouthSurprised: [3, 2],
  mouthDizzy: [4, 2],
  mouthSleepy: [5, 2],
  mouthBear: [0, 3],
  mouthCat: [1, 3],
  mouthFrog: [2, 3],
  mouthPig: [3, 3],
  cheekWL: [4, 3],
  cheekWR: [5, 3],
} as const;

type AtlasSlotKey = keyof typeof ATLAS_SLOTS;
type ExpressionName = "idle" | "surprised" | "squint" | "happy" | "dizzy" | "sleepy";

function strokeRounded(ctx: CanvasRenderingContext2D, w: number, col = INK_EYE) {
  ctx.lineWidth = w;
  ctx.strokeStyle = col;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke();
}

function drawEyeBall(ctx: CanvasRenderingContext2D, r: number) {
  const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, 0, 0, 0, r);
  g.addColorStop(0, "#3a2a2c");
  g.addColorStop(1, "#120b0c");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawCheek(ctx: CanvasRenderingContext2D) {
  ctx.save();
  ctx.scale(1, 0.62);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 70);
  g.addColorStop(0, "rgba(255,130,150,0.9)");
  g.addColorStop(0.5, "rgba(255,140,160,0.5)");
  g.addColorStop(1, "rgba(255,150,170,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, 70, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawWhiskers(ctx: CanvasRenderingContext2D, sign: number) {
  ctx.beginPath();
  for (const k of [-0.22, 0.08]) {
    ctx.moveTo(sign * 66, -6 + k * 40);
    ctx.lineTo(sign * 118, -6 + k * 120);
  }
  strokeRounded(ctx, 6, "#6e5a55");
}

function drawDot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.fillStyle = "#fff";
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawWaveMouth(ctx: CanvasRenderingContext2D, amp: number, waves: number, lw: number) {
  ctx.beginPath();
  for (let x = -70; x <= 70; x += 3) {
    const y = -amp * Math.sin((x / 70) * Math.PI * waves);
    if (x === -70) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  strokeRounded(ctx, lw, INK_MOUTH);
}

function traceHappyMouth(ctx: CanvasRenderingContext2D) {
  ctx.beginPath();
  ctx.moveTo(-64, -34);
  ctx.lineTo(64, -34);
  ctx.bezierCurveTo(60, 30, 30, 70, 0, 70);
  ctx.bezierCurveTo(-30, 70, -60, 30, -64, -34);
  ctx.closePath();
}

const ATLAS_DRAWERS: Record<AtlasSlotKey, (ctx: CanvasRenderingContext2D) => void> = {
  eyeOpen: (ctx) => drawEyeBall(ctx, 60),
  eyeSurprised: (ctx) => drawEyeBall(ctx, 74),
  eyeSquintL: (ctx) => {
    ctx.beginPath();
    ctx.moveTo(-48, -54);
    ctx.lineTo(42, 0);
    ctx.lineTo(-48, 54);
    strokeRounded(ctx, 20);
  },
  eyeSquintR: (ctx) => {
    ctx.beginPath();
    ctx.moveTo(48, -54);
    ctx.lineTo(-42, 0);
    ctx.lineTo(48, 54);
    strokeRounded(ctx, 20);
  },
  eyeHappy: (ctx) => {
    ctx.beginPath();
    ctx.arc(0, 30, 50, Math.PI, Math.PI * 2);
    strokeRounded(ctx, 18);
  },
  eyeSleepy: (ctx) => {
    ctx.beginPath();
    ctx.moveTo(-56, -6);
    ctx.quadraticCurveTo(0, 34, 56, -6);
    strokeRounded(ctx, 16);
  },
  eyeDizzy: (ctx) => {
    ctx.beginPath();
    for (let i = 0; i <= 120; i++) {
      const t = i / 120;
      const a = t * Math.PI * 6.4;
      const r = 6 + t * 84;
      if (i) ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.moveTo(r, 0);
    }
    strokeRounded(ctx, 14);
  },
  hlIdle: (ctx) => {
    drawDot(ctx, -20, -22, 15);
    drawDot(ctx, 18, 20, 6);
  },
  hlSurprised: (ctx) => {
    drawDot(ctx, -26, -28, 16);
    drawDot(ctx, 22, 26, 7);
  },
  cheek: drawCheek,
  cheekWL: (ctx) => {
    drawCheek(ctx);
    drawWhiskers(ctx, -1);
  },
  cheekWR: (ctx) => {
    drawCheek(ctx);
    drawWhiskers(ctx, 1);
  },
  mouthBear: (ctx) => {
    ctx.fillStyle = INK_MOUTH;
    ctx.beginPath();
    ctx.ellipse(0, -22, 15, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(0, 4);
    ctx.moveTo(-30, 16);
    ctx.quadraticCurveTo(-6, 20, 0, 4);
    ctx.quadraticCurveTo(6, 20, 30, 16);
    strokeRounded(ctx, 10, INK_MOUTH);
  },
  mouthCat: (ctx) => {
    ctx.beginPath();
    ctx.arc(-18, -4, 18, 0, Math.PI);
    ctx.moveTo(36, -4);
    ctx.arc(18, -4, 18, 0, Math.PI);
    strokeRounded(ctx, 10, INK_MOUTH);
  },
  mouthFrog: (ctx) => {
    ctx.beginPath();
    ctx.moveTo(-58, -12);
    ctx.quadraticCurveTo(0, 34, 58, -12);
    strokeRounded(ctx, 9, INK_MOUTH);
  },
  mouthPig: (ctx) => {
    ctx.fillStyle = "#e4838f";
    for (const x of [-26, 26]) {
      ctx.beginPath();
      ctx.ellipse(x, 0, 13, 20, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  },
  mouthHappy: (ctx) => {
    ctx.save();
    traceHappyMouth(ctx);
    ctx.clip();
    ctx.fillStyle = INK_MOUTH;
    ctx.fillRect(-100, -100, 200, 200);
    ctx.fillStyle = TONGUE_PINK;
    ctx.beginPath();
    ctx.ellipse(0, 64, 38, 28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    traceHappyMouth(ctx);
    strokeRounded(ctx, 16, INK_MOUTH);
  },
  mouthSquint: (ctx) => drawWaveMouth(ctx, 13, 2, 20),
  mouthDizzy: (ctx) => drawWaveMouth(ctx, 22, 1, 20),
  mouthSurprised: (ctx) => {
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, 0, 24, 30, 0, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = INK_MOUTH;
    ctx.fillRect(-40, -40, 80, 80);
    ctx.fillStyle = TONGUE_PINK;
    ctx.beginPath();
    ctx.ellipse(0, 28, 16, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.beginPath();
    ctx.ellipse(0, 0, 24, 30, 0, 0, Math.PI * 2);
    strokeRounded(ctx, 12, INK_MOUTH);
  },
  mouthSleepy: (ctx) => {
    ctx.beginPath();
    ctx.moveTo(-24, -4);
    ctx.quadraticCurveTo(0, 26, 24, -4);
    strokeRounded(ctx, 20, INK_MOUTH);
  },
};

function createFaceAtlasTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = ATLAS_CELL * ATLAS_COLS;
  canvas.height = ATLAS_CELL * ATLAS_ROWS;
  const ctx = canvas.getContext("2d")!;
  for (const [key, [col, row]] of Object.entries(ATLAS_SLOTS) as [
    AtlasSlotKey,
    readonly [number, number]
  ][]) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(col * ATLAS_CELL, row * ATLAS_CELL, ATLAS_CELL, ATLAS_CELL);
    ctx.clip();
    ctx.translate(col * ATLAS_CELL + ATLAS_CELL / 2, row * ATLAS_CELL + ATLAS_CELL / 2);
    ATLAS_DRAWERS[key](ctx);
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.premultiplyAlpha = true;
  tex.anisotropy = 8;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

function setQuadSlot(mesh: THREE.Mesh, slot: AtlasSlotKey) {
  const [col, row] = ATLAS_SLOTS[slot];
  const u0 = col / ATLAS_COLS;
  const u1 = (col + 1) / ATLAS_COLS;
  const v0 = 1 - row / ATLAS_ROWS;
  const v1 = 1 - (row + 1) / ATLAS_ROWS;
  const uv = mesh.geometry.attributes.uv as THREE.BufferAttribute;
  (uv.array as Float32Array).set([u0, v0, u1, v0, u0, v1, u1, v1]);
  uv.needsUpdate = true;
}

const EXPRESSIONS: Record<
  ExpressionName,
  { eye: (side: "L" | "R") => AtlasSlotKey; hl?: AtlasSlotKey; mouth: AtlasSlotKey | null }
> = {
  idle: { eye: () => "eyeOpen", hl: "hlIdle", mouth: null },
  surprised: { eye: () => "eyeSurprised", hl: "hlSurprised", mouth: "mouthSurprised" },
  squint: { eye: (s) => (s === "L" ? "eyeSquintL" : "eyeSquintR"), mouth: "mouthSquint" },
  happy: { eye: () => "eyeHappy", mouth: "mouthHappy" },
  dizzy: { eye: () => "eyeDizzy", mouth: "mouthDizzy" },
  sleepy: { eye: () => "eyeSleepy", mouth: null },
};

function createFaceRig(
  faceDef: ReturnType<typeof createAnimalSpecimen>["face"],
  atlasTex: THREE.CanvasTexture
) {
  const size = faceDef.size ?? 0.14;
  const group = new THREE.Group();
  group.visible = false;

  const leftIdx = faceDef.eyes[0].pos[0] <= faceDef.eyes[1].pos[0] ? 0 : 1;
  const sideOf = (i: number): "L" | "R" => (i === leftIdx ? "L" : "R");

  const zAxis = new THREE.Vector3(0, 0, 1);
  const vN = new THREE.Vector3();
  const vUp = new THREE.Vector3();
  const vRight = new THREE.Vector3();
  const vLook = new THREE.Vector3();
  const mBasis = new THREE.Matrix4();
  const qRot = new THREE.Quaternion();
  const qRoll = new THREE.Quaternion();

  const makeDecal = (anchor: number, slot: AtlasSlotKey, mult: number, offset: number, order: number) => {
    const mat = new THREE.MeshBasicMaterial({
      map: atlasTex,
      transparent: true,
      depthTest: true,
      depthWrite: false,
      toneMapped: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      blendSrcAlpha: THREE.OneFactor,
      blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
    mesh.renderOrder = order;
    setQuadSlot(mesh, slot);
    group.add(mesh);
    return { mesh, anchor, base: size * mult, offset, roll: 0 };
  };

  const eyes = [0, 1].map((i) => makeDecal(i, "eyeOpen", 1.6, 0.03, 1001));
  const hls = [0, 1].map((i) => makeDecal(i, "hlIdle", 1.6, 0.0302, 1002));
  const cheeks = [0, 1].map((i) =>
    makeDecal(
      2 + i,
      faceDef.whiskers ? (sideOf(i) === "L" ? "cheekWL" : "cheekWR") : "cheek",
      2.2,
      0.028,
      1000
    )
  );
  const mStyle = faceDef.mouthStyle ?? "cat";
  const baseMouthSlot: AtlasSlotKey =
    mStyle === "bear"
      ? "mouthBear"
      : mStyle === "frog"
      ? "mouthFrog"
      : mStyle === "pig"
      ? "mouthPig"
      : "mouthCat";
  const mouth = makeDecal(4, baseMouthSlot, 1.5, 0.03, 1001);
  mouth.mesh.visible = mStyle !== "none";

  const allDecals = [...eyes, ...hls, ...cheeks, mouth];
  const pupil = [
    { x: 0, y: 0 },
    { x: 0, y: 0 },
  ];

  let expr: ExpressionName = "idle";
  let exprTimer = 0;
  let popT = 0.15;
  let elapsed = Math.random() * 10;
  let blinkT = -1;
  let nextBlink = 1 + Math.random() * 4;
  let blush = 0;
  let lookTarget: THREE.Vector3 | null = null;

  function applyExpr(next: ExpressionName) {
    const cfg = EXPRESSIONS[next] ?? EXPRESSIONS.idle;
    expr = next;
    eyes.forEach((d, idx) => setQuadSlot(d.mesh, cfg.eye(sideOf(idx))));
    hls.forEach((d) => {
      d.mesh.visible = Boolean(cfg.hl);
      if (cfg.hl) setQuadSlot(d.mesh, cfg.hl);
    });
    if (mStyle !== "none" && mStyle !== "pig") {
      setQuadSlot(mouth.mesh, cfg.mouth ?? baseMouthSlot);
    }
    popT = 0;
  }

  function placeDecal(
    d: ReturnType<typeof makeDecal>,
    aPos: Float32Array,
    aNorm: Float32Array,
    dx: number,
    dy: number,
    sx: number,
    sy: number
  ) {
    const a = d.anchor * 3;
    vN.set(aNorm[a], aNorm[a + 1], aNorm[a + 2]).normalize();
    vUp.set(0, 1, 0).addScaledVector(vN, -vN.y);
    if (vUp.lengthSq() < 0.04) {
      vUp.set(0, 0, 1).addScaledVector(vN, -vN.z);
      if (vUp.lengthSq() < 1e-4) vUp.set(0, 1, 0);
    }
    vUp.normalize();
    vRight.crossVectors(vUp, vN);
    d.mesh.position
      .set(aPos[a], aPos[a + 1], aPos[a + 2])
      .addScaledVector(vN, d.offset)
      .addScaledVector(vRight, dx)
      .addScaledVector(vUp, dy);
    mBasis.makeBasis(vRight, vUp, vN);
    qRot.setFromRotationMatrix(mBasis);
    if (d.roll) qRot.multiply(qRoll.setFromAxisAngle(zAxis, d.roll));
    d.mesh.quaternion.copy(qRot);
    d.mesh.scale.set(d.base * sx, d.base * sy, 1);
  }

  return {
    object: group,
    setExpression(next: ExpressionName, duration = 0) {
      if (next !== expr) applyExpr(next);
      exprTimer = next === "idle" ? 0 : duration;
    },
    lookAt(pt: THREE.Vector3 | null) {
      lookTarget = pt ? (lookTarget ?? new THREE.Vector3()).copy(pt) : null;
    },
    setBlush(val: number) {
      blush = val <= 0 ? 0 : Math.max(blush, Math.min(1, val));
    },
    update(aPos: Float32Array, aNorm: Float32Array, dt: number) {
      group.visible = true;
      elapsed += dt;
      if (exprTimer > 0) {
        exprTimer -= dt;
        if (exprTimer <= 0) {
          exprTimer = 0;
          applyExpr("idle");
        }
      }
      popT = Math.min(0.15, popT + dt);
      const pop = 1 + 0.25 * Math.sin((popT / 0.15) * Math.PI);

      let blinkSy = 1;
      if (expr === "idle") {
        if (blinkT < 0) {
          nextBlink -= dt;
          if (nextBlink <= 0) {
            blinkT = 0;
            nextBlink = 2 + Math.random() * 3;
          }
        }
      } else {
        blinkT = -1;
      }
      if (blinkT >= 0) {
        blinkT += dt;
        const bt = blinkT / 0.08;
        if (bt >= 1) blinkT = -1;
        else blinkSy = 1 - 0.92 * Math.sin(Math.PI * bt);
      }

      blush = Math.max(0, blush - dt / 1.5);
      const cheekOp = Math.min(1, 0.6 + 0.9 * blush);
      for (const c of cheeks) {
        const mat = c.mesh.material as THREE.MeshBasicMaterial;
        mat.opacity = cheekOp;
        mat.color.setScalar(cheekOp);
      }

      const track = Boolean(lookTarget && (expr === "idle" || expr === "surprised"));
      const dampK = 1 - Math.exp(-10 * dt);
      for (let i = 0; i < 2; i++) {
        const a = i * 3;
        vN.set(aNorm[a], aNorm[a + 1], aNorm[a + 2]).normalize();
        vUp.set(0, 1, 0).addScaledVector(vN, -vN.y);
        if (vUp.lengthSq() < 0.04) vUp.set(0, 0, 1).addScaledVector(vN, -vN.z);
        vUp.normalize();
        vRight.crossVectors(vUp, vN);

        let tx = 0,
          ty = 0;
        if (track && lookTarget) {
          vLook.set(lookTarget.x - aPos[a], lookTarget.y - aPos[a + 1], lookTarget.z - aPos[a + 2]);
          const dist = Math.max(vLook.length(), 0.01);
          tx = (vLook.dot(vRight) / dist) * 1.6;
          ty = (vLook.dot(vUp) / dist) * 1.6;
          const mag = Math.hypot(tx, ty);
          if (mag > 1) {
            tx /= mag;
            ty /= mag;
          }
        }
        pupil[i].x += (tx - pupil[i].x) * dampK;
        pupil[i].y += (ty - pupil[i].y) * dampK;
        const shift = 0.15 * size;
        eyes[i].roll = expr === "dizzy" ? (i === leftIdx ? 1 : -1) * elapsed * 9 : 0;
        placeDecal(eyes[i], aPos, aNorm, pupil[i].x * shift, pupil[i].y * shift, pop, pop * blinkSy);
        placeDecal(hls[i], aPos, aNorm, 0, 0, pop, pop * blinkSy);
        placeDecal(cheeks[i], aPos, aNorm, 0, 0, 1, 1);
      }

      mouth.roll = expr === "squint" || expr === "dizzy" ? 0.1 * Math.sin(elapsed * 22) : 0;
      placeDecal(mouth, aPos, aNorm, 0, 0, pop, pop);
    },
    dispose() {
      for (const d of allDecals) {
        d.mesh.geometry.dispose();
        (d.mesh.material as THREE.Material).dispose();
      }
      group.removeFromParent();
    },
  };
}

// ============================================================================
// 6. PROCEDURAL WEB AUDIO SYNTHESIZER (ZERO EXTERNAL SOUND ASSETS)
// ============================================================================

const PENTATONIC = [0, 2, 4, 7, 9];
const randRange = (a: number, b: number) => a + Math.random() * (b - a);
const clampNum = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

interface ContinuousVoice {
  set: (v: number) => void;
  stop: () => void;
}

function createPetAudioEngine(isEnabledRef: React.MutableRefObject<boolean>) {
  let ctx: AudioContext | null = null;
  let bus: GainNode | null = null;
  let noiseBuf: AudioBuffer | null = null;
  let activeVoices = 0;
  const maxVoices = 12;
  const noopVoice: ContinuousVoice = { set() {}, stop() {} };

  function unlock() {
    if (!isEnabledRef.current) return;
    if (!ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      const master = ctx.createGain();
      master.gain.value = 0.85;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -20;
      comp.knee.value = 24;
      comp.ratio.value = 4;
      comp.attack.value = 0.005;
      comp.release.value = 0.2;
      master.connect(comp);
      comp.connect(ctx.destination);

      const irLen = Math.floor(ctx.sampleRate * 0.8);
      const ir = ctx.createBuffer(2, irLen, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const data = ir.getChannelData(ch);
        let lp = 0;
        for (let i = 0; i < irLen; i++) {
          lp += (Math.random() * 2 - 1 - lp) * 0.35;
          data[i] = lp * (1 - i / irLen) ** 2.5;
        }
      }
      const conv = ctx.createConvolver();
      conv.buffer = ir;
      const wet = ctx.createGain();
      wet.gain.value = 0.18;
      bus = ctx.createGain();
      bus.connect(master);
      bus.connect(conv);
      conv.connect(wet);
      wet.connect(master);

      noiseBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.5), ctx.sampleRate);
      const nd = noiseBuf.getChannelData(0);
      for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    }
    if (ctx.state !== "running") ctx.resume().catch(() => {});
  }

  function claimVoice(dur: number): boolean {
    if (!isEnabledRef.current || !ctx || !bus || activeVoices >= maxVoices) return false;
    activeVoices++;
    setTimeout(() => {
      activeVoices = Math.max(0, activeVoices - 1);
    }, dur * 1000 + 80);
    return true;
  }

  function makeEnv(t0: number, peak: number, atk: number, dur: number, lpFreq: number, q = 0.5) {
    const lp = ctx!.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = lpFreq;
    lp.Q.value = q;
    const g = ctx!.createGain();
    g.gain.setValueAtTime(1e-4, t0);
    g.gain.linearRampToValueAtTime(peak, t0 + atk);
    g.gain.exponentialRampToValueAtTime(1e-4, t0 + dur);
    g.connect(lp);
    lp.connect(bus!);
    return { g, lp };
  }

  function startOsc(type: OscillatorType, t0: number, tEnd: number, dest: AudioNode) {
    const osc = ctx!.createOscillator();
    osc.type = type;
    osc.connect(dest);
    osc.start(t0);
    osc.stop(tEnd);
    return osc;
  }

  function startNoise(t0: number, dur?: number) {
    const src = ctx!.createBufferSource();
    src.buffer = noiseBuf!;
    src.loop = true;
    src.start(t0, randRange(0, 0.3));
    if (dur !== undefined) src.stop(t0 + dur);
    return src;
  }

  function puff(t0: number, peak: number, atk: number, dur: number, f0: number, f1: number) {
    const { g, lp } = makeEnv(t0, peak, atk, dur, f0);
    lp.frequency.setValueAtTime(f0, t0);
    lp.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
    startNoise(t0, dur + 0.05).connect(g);
  }

  function thud(t0: number, freq: number, peak: number, dur: number) {
    const { g } = makeEnv(t0, peak, 0.005, dur, 420);
    const osc = startOsc("sine", t0, t0 + dur + 0.05, g);
    osc.frequency.setValueAtTime(freq * 1.5, t0);
    osc.frequency.exponentialRampToValueAtTime(freq, t0 + 0.06);
  }

  function tone(
    type: OscillatorType,
    t0: number,
    f0: number,
    f1: number,
    peak: number,
    atk: number,
    dur: number,
    lpFreq: number
  ) {
    const { g } = makeEnv(t0, peak, atk, dur, lpFreq);
    const osc = startOsc(type, t0, t0 + dur + 0.05, g);
    osc.frequency.setValueAtTime(f0, t0);
    osc.frequency.exponentialRampToValueAtTime(f1, t0 + dur * 0.8);
  }

  function snapPentatonic(freq: number): number {
    const midi = 69 + 12 * Math.log2(Math.max(60, freq) / 440);
    const base = Math.round(midi);
    const notes: number[] = [];
    const weights: number[] = [];
    let sum = 0;
    for (let m = base - 12; m <= base + 12; m++) {
      if (!PENTATONIC.includes(((m % 12) + 12) % 12)) continue;
      const w = 1 / (1 + Math.abs(m - midi) / 5);
      notes.push(m);
      weights.push(w);
      sum += w;
    }
    let pick = Math.random() * sum;
    let chosen = notes[0];
    for (let i = 0; i < notes.length; i++) {
      if ((pick -= weights[i]) <= 0) {
        chosen = notes[i];
        break;
      }
    }
    return 440 * 2 ** ((chosen - 69) / 12);
  }

  function squeak(pitch = 300, intensity = 0.6) {
    if (!claimVoice(0.35)) return;
    const n = clampNum(intensity, 0, 1);
    const t0 = ctx!.currentTime;
    puff(t0, 0.12 + 0.2 * n, 0.008, 0.12 + 0.08 * n, 600 + 900 * n, 300 + 250 * n);
    thud(t0, 70 + 90 * clampNum((pitch - 165) / 275, 0, 1), 0.22 + 0.3 * n, 0.14 + 0.1 * n);
    const f = clampNum(snapPentatonic(pitch) * 2, 260, 1400);
    const ratio = Math.random() < 0.5 ? 1.09 : 0.92;
    tone(
      Math.random() < 0.5 ? "sine" : "triangle",
      t0 + 0.012,
      f / ratio,
      f * ratio,
      0.035 + 0.05 * n,
      0.01,
      randRange(0.06, 0.12),
      2200 + 1800 * n
    );
  }

  function pop() {
    if (!claimVoice(0.4)) return;
    const t0 = ctx!.currentTime;
    thud(t0, randRange(80, 110), 0.2, 0.13);
    puff(t0, 0.12, 0.015, 0.16, 1800, 800);
    const note = 523.25 * 2 ** ((PENTATONIC[Math.floor(Math.random() * PENTATONIC.length)] + 12) / 12);
    tone("sine", t0 + 0.025, note, note, 0.03, 0.004, 0.2, 4500);
  }

  function chirp(pitch = 300) {
    if (!claimVoice(0.3)) return;
    const t0 = ctx!.currentTime;
    const f = clampNum(snapPentatonic(pitch) * 2, 300, 1200);
    const dur = randRange(0.16, 0.24);
    const { g } = makeEnv(t0, 0.028, 0.03, dur, 3000);
    const osc = startOsc("sine", t0, t0 + dur + 0.05, g);
    osc.frequency.setValueAtTime(f * 0.93, t0);
    osc.frequency.exponentialRampToValueAtTime(f * 1.07, t0 + dur * 0.4);
    osc.frequency.exponentialRampToValueAtTime(f * 0.96, t0 + dur * 0.95);
    puff(t0, 0.012, 0.02, 0.1, 2200, 900);
  }

  function startStretch(): ContinuousVoice {
    if (!isEnabledRef.current || !ctx || !bus || activeVoices >= maxVoices) return noopVoice;
    activeVoices++;
    const t0 = ctx.currentTime;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.Q.value = 1.2;
    bp.frequency.value = 450;
    const trem = ctx.createGain();
    trem.gain.value = 0.75;
    const env = ctx.createGain();
    env.gain.setValueAtTime(1e-4, t0);
    env.gain.linearRampToValueAtTime(0.012, t0 + 0.08);
    const noise = startNoise(t0);
    noise.connect(bp);
    bp.connect(trem);
    trem.connect(env);
    env.connect(bus);

    const lfo = ctx.createOscillator();
    lfo.frequency.value = randRange(6, 9);
    const lfoG = ctx.createGain();
    lfoG.gain.value = 0.25;
    lfo.connect(lfoG);
    lfoG.connect(trem.gain);
    lfo.start(t0);

    const creakLp = ctx.createBiquadFilter();
    creakLp.type = "lowpass";
    creakLp.Q.value = 2;
    creakLp.frequency.value = 280;
    const creakG = ctx.createGain();
    creakG.gain.setValueAtTime(1e-4, t0);
    creakG.gain.linearRampToValueAtTime(0.003, t0 + 0.1);
    const saw = ctx.createOscillator();
    saw.type = "sawtooth";
    saw.frequency.value = 55;
    saw.connect(creakLp);
    creakLp.connect(creakG);
    creakG.connect(bus);
    saw.start(t0);

    let amt = 0;
    let stopped = false;
    const timer = setInterval(() => {
      if (!stopped && ctx) {
        saw.frequency.setTargetAtTime(
          (55 + 40 * amt) * (1 + randRange(-0.08, 0.08)),
          ctx.currentTime,
          0.05
        );
      }
    }, 80);

    return {
      set(v: number) {
        if (stopped || !ctx) return;
        amt = clampNum(v, 0, 1);
        const now = ctx.currentTime;
        bp.frequency.setTargetAtTime(450 * 4 ** amt, now, 0.06);
        env.gain.setTargetAtTime(0.012 + 0.07 * amt, now, 0.06);
        creakG.gain.setTargetAtTime(0.003 + 0.012 * amt, now, 0.06);
      },
      stop() {
        if (stopped || !ctx) return;
        stopped = true;
        clearInterval(timer);
        const now = ctx.currentTime;
        for (const g of [env, creakG]) {
          g.gain.cancelScheduledValues(now);
          g.gain.setTargetAtTime(1e-4, now, 0.05);
        }
        noise.stop(now + 0.35);
        lfo.stop(now + 0.35);
        saw.stop(now + 0.35);
        setTimeout(() => {
          for (const n of [noise, bp, trem, env, lfo, lfoG, saw, creakLp, creakG]) {
            try {
              n.disconnect();
            } catch {}
          }
          activeVoices = Math.max(0, activeVoices - 1);
        }, 450);
      },
    };
  }

  function startPurr(): ContinuousVoice {
    if (!isEnabledRef.current || !ctx || !bus || activeVoices >= maxVoices) return noopVoice;
    activeVoices++;
    const t0 = ctx.currentTime;
    const outG = ctx.createGain();
    outG.gain.value = 1e-4;
    const breathG = ctx.createGain();
    breathG.gain.value = 0.65;
    const breathLfo = ctx.createOscillator();
    breathLfo.frequency.value = 1 / 1.6;
    const breathAmt = ctx.createGain();
    breathAmt.gain.value = 0.35;
    breathLfo.connect(breathAmt);
    breathAmt.connect(breathG.gain);

    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 150;
    lp.Q.value = 0.7;
    const pre = ctx.createGain();
    pre.gain.value = 5;
    const modG = ctx.createGain();
    modG.gain.value = 0.55;
    const modOsc = ctx.createOscillator();
    modOsc.frequency.value = 25;
    const modDepth = ctx.createGain();
    modDepth.gain.value = 0.45;
    const driftOsc = ctx.createOscillator();
    driftOsc.frequency.value = 0.9;
    const driftG = ctx.createGain();
    driftG.gain.value = 1.5;
    modOsc.connect(modDepth);
    modDepth.connect(modG.gain);
    driftOsc.connect(driftG);
    driftG.connect(modOsc.frequency);

    const noise = startNoise(t0);
    noise.connect(lp);
    lp.connect(pre);
    pre.connect(modG);
    modG.connect(breathG);

    const sub = ctx.createOscillator();
    sub.frequency.value = 50;
    const subG = ctx.createGain();
    subG.gain.value = 0.35;
    sub.connect(subG);
    subG.connect(breathG);
    breathG.connect(outG);
    outG.connect(bus);

    for (const o of [breathLfo, modOsc, driftOsc, sub]) o.start(t0);
    let cur = 0;
    let stopped = false;

    return {
      set(v: number) {
        if (stopped || !ctx) return;
        const clamped = clampNum(v, 0, 1);
        if (Math.abs(clamped - cur) < 0.002) return;
        cur = clamped;
        outG.gain.setTargetAtTime(1e-4 + 0.2 * clamped, ctx.currentTime, 0.08);
      },
      stop() {
        if (stopped || !ctx) return;
        stopped = true;
        const now = ctx.currentTime;
        outG.gain.cancelScheduledValues(now);
        outG.gain.setTargetAtTime(1e-4, now, 0.1);
        for (const o of [noise, breathLfo, modOsc, driftOsc, sub]) o.stop(now + 0.45);
        setTimeout(() => {
          for (const n of [
            noise,
            lp,
            pre,
            modG,
            modOsc,
            modDepth,
            driftOsc,
            driftG,
            breathLfo,
            breathAmt,
            breathG,
            sub,
            subG,
            outG,
          ]) {
            try {
              n.disconnect();
            } catch {}
          }
          activeVoices = Math.max(0, activeVoices - 1);
        }, 550);
      },
    };
  }

  function whoosh() {
    if (!isEnabledRef.current || !ctx || !bus) return;
    const t0 = ctx.currentTime;
    if (claimVoice(0.9)) {
      const dur = 0.75;
      const { g } = makeEnv(t0, 0.16, 0.25, dur, 2200);
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      bp.Q.value = 0.9;
      bp.frequency.setValueAtTime(700, t0);
      bp.frequency.exponentialRampToValueAtTime(1800, t0 + 0.3);
      bp.frequency.exponentialRampToValueAtTime(900, t0 + dur);
      startNoise(t0, 0.8).connect(bp);
      bp.connect(g);
    }
    const bumps = 3 + Math.floor(Math.random() * 3);
    let t = t0 + 0.03;
    for (let i = 0; i < bumps && claimVoice(0.3); i++, t += randRange(0.07, 0.16)) {
      thud(t, randRange(80, 130), randRange(0.12, 0.2), 0.15);
      puff(t, 0.05, 0.01, 0.09, 700, 400);
    }
  }

  function dispose() {
    if (ctx) {
      ctx.close().catch(() => {});
      ctx = null;
      bus = null;
    }
  }

  return { unlock, squeak, pop, chirp, startStretch, startPurr, whoosh, dispose };
}

// ============================================================================
// 7. 3D SPRITE PARTICLES (HEARTS, STARS, SPARKLES, POOF, ZZZ) & DIZZY ORBIT
// ============================================================================

type ParticleKind = "heart" | "star" | "sparkle" | "puff" | "z";

function makeSpriteTexture(draw: (ctx: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d")!;
  ctx.translate(64, 64);
  ctx.lineJoin = ctx.lineCap = "round";
  draw(ctx);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createParticleTextures(): Record<ParticleKind, THREE.CanvasTexture> {
  const fillSticker = (ctx: CanvasRenderingContext2D, col: string) => {
    ctx.fillStyle = col;
    ctx.fill();
    ctx.lineWidth = 7;
    ctx.strokeStyle = "rgba(255,255,255,0.95)";
    ctx.stroke();
  };

  return {
    heart: makeSpriteTexture((ctx) => {
      ctx.beginPath();
      ctx.moveTo(0, 40);
      ctx.bezierCurveTo(-70, -5, -35, -60, 0, -25);
      ctx.bezierCurveTo(35, -60, 70, -5, 0, 40);
      fillSticker(ctx, "#ff5c8a");
    }),
    star: makeSpriteTexture((ctx) => {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 ? 22 : 50;
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      fillSticker(ctx, "#ffd23f");
    }),
    sparkle: makeSpriteTexture((ctx) => {
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const r = i % 2 ? 9 : 52;
        const a = (i * Math.PI) / 4;
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fillStyle = "#ffffff";
      ctx.fill();
    }),
    puff: makeSpriteTexture((ctx) => {
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 58);
      g.addColorStop(0, "rgba(255,250,240,1)");
      g.addColorStop(0.55, "rgba(250,240,224,0.9)");
      g.addColorStop(1, "rgba(250,240,224,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, 58, 0, Math.PI * 2);
      ctx.fill();
    }),
    z: makeSpriteTexture((ctx) => {
      ctx.font = 'bold 96px ui-rounded, "Arial Rounded MT Bold", sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineWidth = 10;
      ctx.strokeStyle = "#ffffff";
      ctx.strokeText("z", 0, 4);
      ctx.fillStyle = "#7d8cff";
      ctx.fillText("z", 0, 4);
    }),
  };
}

function createParticleSystem(parent: THREE.Object3D, textures: Record<ParticleKind, THREE.CanvasTexture>) {
  const active: THREE.Sprite[] = [];
  const pool: THREE.Sprite[] = [];
  const white = new THREE.Color("#ffffff");
  const velTmp = new THREE.Vector3();

  function spawn(
    kind: ParticleKind,
    pos: THREE.Vector3,
    vel: THREE.Vector3,
    {
      size = 0.16,
      life = 0.8,
      gravity = -3,
      spin = 0,
      color,
    }: {
      size?: number;
      life?: number;
      gravity?: number;
      spin?: number;
      color?: THREE.Color | string;
    } = {}
  ) {
    const sp =
      pool.pop() ??
      new THREE.Sprite(
        new THREE.SpriteMaterial({ transparent: true, depthWrite: false, toneMapped: false })
      );
    const mat = sp.material as THREE.SpriteMaterial;
    mat.map = textures[kind];
    mat.color.set(color ?? "#ffffff");
    mat.rotation = Math.random() * 0.6 - 0.3;
    mat.opacity = 1;
    sp.position.copy(pos);
    sp.renderOrder = 20;
    sp.userData = { vel: vel.clone(), size, life, age: 0, gravity, spin };
    sp.scale.setScalar(0.001);
    parent.add(sp);
    active.push(sp);
    return sp;
  }

  return {
    burst(
      pos: THREE.Vector3,
      {
        count = 6,
        kinds = ["heart", "sparkle"] as ParticleKind[],
        speed = 2.4,
        size = 0.26,
      } = {}
    ) {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        velTmp
          .set(Math.cos(a), 1.2 + Math.random(), Math.sin(a))
          .normalize()
          .multiplyScalar(speed * (0.6 + Math.random() * 0.6));
        const kind = kinds[i % kinds.length];
        spawn(kind, pos, velTmp, {
          size: size * (kind === "sparkle" ? 0.8 : 1) * (0.7 + Math.random() * 0.5),
          life: 0.6 + Math.random() * 0.4,
          spin: (Math.random() - 0.5) * 6,
        });
      }
    },
    poof(pos: THREE.Vector3, col: THREE.Color) {
      const tint = col.clone().lerp(white, 0.6);
      for (let i = 0; i < 14; i++) {
        const a = (i / 14) * Math.PI * 2 + Math.random() * 0.4;
        velTmp
          .set(Math.cos(a), 0.4 + Math.random() * 0.8, Math.sin(a))
          .multiplyScalar(1.8 + Math.random() * 1.4);
        spawn("puff", pos, velTmp, {
          size: 0.42 + Math.random() * 0.24,
          life: 0.6 + Math.random() * 0.3,
          gravity: 0.6,
          color: tint,
        });
      }
      for (let i = 0; i < 6; i++) {
        velTmp.set(Math.random() - 0.5, 1.2, Math.random() - 0.5).normalize().multiplyScalar(2.6);
        spawn(i % 2 ? "star" : "sparkle", pos, velTmp, {
          size: 0.22,
          life: 0.7,
          spin: (Math.random() - 0.5) * 6,
        });
      }
    },
    zzz(pos: THREE.Vector3) {
      velTmp.set(0.15 + Math.random() * 0.1, 0.35, 0);
      spawn("z", pos.clone().setY(pos.y + 0.15), velTmp, {
        size: 0.2 + Math.random() * 0.08,
        life: 2.2,
        gravity: 0,
      });
    },
    update(dt: number) {
      for (let i = active.length - 1; i >= 0; i--) {
        const sp = active[i];
        const u = sp.userData;
        u.age += dt;
        const t = u.age / u.life;
        if (t >= 1) {
          parent.remove(sp);
          active.splice(i, 1);
          pool.push(sp);
          continue;
        }
        u.vel.y += u.gravity * dt;
        u.vel.multiplyScalar(Math.exp(-dt * 2.5));
        sp.position.addScaledVector(u.vel, dt);
        const mat = sp.material as THREE.SpriteMaterial;
        mat.rotation += u.spin * dt;
        const pop =
          t < 0.15
            ? THREE.MathUtils.smootherstep(t / 0.15, 0, 1) * 1.25
            : 1.25 - 0.25 * Math.min(1, (t - 0.15) / 0.2);
        sp.scale.setScalar(u.size * pop * (1 - 0.3 * t));
        mat.opacity = t > 0.6 ? 1 - (t - 0.6) / 0.4 : 1;
      }
    },
    dispose() {
      for (const sp of [...active, ...pool]) {
        sp.removeFromParent();
        (sp.material as THREE.Material).dispose();
      }
      active.length = 0;
      pool.length = 0;
    },
  };
}

function createDizzyStars(parent: THREE.Object3D, starTex: THREE.CanvasTexture) {
  const grp = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: starTex,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
      })
    );
    sp.scale.setScalar(0.19);
    sp.renderOrder = 20;
    grp.add(sp);
  }
  grp.visible = false;
  parent.add(grp);
  return {
    update(pos: THREE.Vector3, t: number, visible: boolean) {
      grp.visible = visible;
      if (visible) {
        grp.position.copy(pos);
        grp.children.forEach((child, idx) => {
          const a = t * 5 + (idx * Math.PI * 2) / 3;
          child.position.set(Math.cos(a) * 0.4, Math.sin(a * 2) * 0.04, Math.sin(a) * 0.4);
        });
      }
    },
    dispose() {
      grp.removeFromParent();
      for (const c of grp.children) {
        ((c as THREE.Sprite).material as THREE.Material).dispose();
      }
    },
  };
}

// ============================================================================
// 8. PROCEDURAL KNIT STITCH TEXTURE ENGINE & FUR COMB BRUSH
// ============================================================================

const KNIT_SIZE = 512;
const KNIT_PIX = KNIT_SIZE * KNIT_SIZE;
const wrapKnit = (v: number) => v & 511;
const TAU = Math.PI * 2;

function knitHash(x: number, y: number, seed = 0): number {
  let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(seed | 0, 1440670441)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

function makeSeededRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 1831565813) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smoothStep = (a: number, b: number, x: number) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const linToSrgbByte = (v: number) => {
  const c = clamp01(v);
  return 255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * c ** (1 / 2.4) - 0.055);
};
const srgbToLin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);

function boxBlurTile(src: Float32Array, radius: number, passes = 1): Float32Array {
  let cur = src;
  const inv = 1 / (2 * radius + 1);
  for (let p = 0; p < passes; p++) {
    const tmp = new Float32Array(KNIT_PIX);
    const dst = new Float32Array(KNIT_PIX);
    for (let y = 0; y < KNIT_SIZE; y++) {
      for (let x = 0; x < KNIT_SIZE; x++) {
        let sum = 0;
        for (let k = -radius; k <= radius; k++) sum += cur[y * KNIT_SIZE + wrapKnit(x + k)];
        tmp[y * KNIT_SIZE + x] = sum * inv;
      }
    }
    for (let y = 0; y < KNIT_SIZE; y++) {
      for (let x = 0; x < KNIT_SIZE; x++) {
        let sum = 0;
        for (let k = -radius; k <= radius; k++) sum += tmp[wrapKnit(y + k) * KNIT_SIZE + x];
        dst[y * KNIT_SIZE + x] = sum * inv;
      }
    }
    cur = dst;
  }
  return cur;
}

interface KnitHeightField {
  top: Float32Array;
  base: Float32Array;
  bright: Float32Array;
}

const makeKnitField = (): KnitHeightField => ({
  top: new Float32Array(KNIT_PIX),
  base: new Float32Array(KNIT_PIX),
  bright: new Float32Array(KNIT_PIX),
});

function paintYarnSegment(
  field: KnitHeightField,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  rad: number,
  opts: {
    amp?: number;
    plies?: number;
    lambda?: number;
    phase?: number;
    plyDepth?: number;
    taper?: boolean;
    base?: boolean;
    bright?: number;
    exponent?: number;
  } = {}
) {
  const {
    amp = 1,
    plies = 0,
    lambda = 40,
    phase = 0,
    plyDepth = 0.3,
    taper = true,
    base = false,
    bright = 0,
    exponent = 0.5,
  } = opts;
  const dx = x1 - x0;
  const dy = y1 - y0;
  const len2 = dx * dx + dy * dy;
  const len = Math.sqrt(len2);
  const minX = Math.floor(Math.min(x0, x1) - rad) - 1;
  const maxX = Math.ceil(Math.max(x0, x1) + rad) + 1;
  const minY = Math.floor(Math.min(y0, y1) - rad) - 1;
  const maxY = Math.ceil(Math.max(y0, y1) + rad) + 1;
  const target = base ? field.base : field.top;

  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const px = x + 0.5 - x0;
      const py = y + 0.5 - y0;
      const t = len2 > 0 ? Math.min(1, Math.max(0, (px * dx + py * dy) / len2)) : 0;
      const rx = px - t * dx;
      const ry = py - t * dy;
      const u = Math.sqrt(rx * rx + ry * ry) / rad;
      if (u >= 1) continue;
      let h = (1 - u * u) ** exponent;
      if (taper) h *= 0.4 + 0.6 * Math.sin(Math.PI * t) ** 0.6;
      if (plies > 0) {
        const side = dx * py - dy * px >= 0 ? 1 : -1;
        const p = (plies * Math.asin(u) * side) / TAU + (t * len) / lambda + phase;
        const f = p - Math.floor(p) - 0.5;
        const bump = Math.sqrt(Math.max(0, 1 - 4 * f * f * 0.96));
        h *= 1 - plyDepth + plyDepth * bump;
      }
      h *= amp;
      const idx = wrapKnit(y) * KNIT_SIZE + wrapKnit(x);
      if (h > target[idx]) {
        target[idx] = h;
        if (!base) field.bright[idx] = bright;
      }
    }
  }
}

function paintVStitch(field: KnitHeightField, col: number, row: number, cw: number, ch: number, amp = 1) {
  const x0 = col * cw;
  const y0 = row * ch;
  const rad = 0.21 * cw;
  for (const side of [-1, 1]) {
    const tag = side < 0 ? 1 : 2;
    const j = (k: number) => knitHash(col, row, tag * 10 + k) - 0.5;
    paintYarnSegment(
      field,
      x0 + (0.5 + 0.07 * side + 0.02 * j(0)) * cw,
      y0 - 0.06 * ch,
      x0 + (0.5 + 0.27 * side + 0.02 * j(1)) * cw,
      y0 + 1.08 * ch,
      rad,
      { amp: amp * (1 + 0.1 * j(2)), plies: 3, lambda: 0.5 * ch, phase: j(3), bright: j(4) * 0.08 }
    );
  }
}

function paintPurlStitch(field: KnitHeightField, col: number, row: number, cw: number, ch: number, amp = 1) {
  const x0 = col * cw;
  const y0 = row * ch;
  const j = (k: number) => knitHash(col, row, 50 + k) - 0.5;
  paintYarnSegment(
    field,
    x0 + 0.14 * cw,
    y0 + (0.31 + 0.03 * j(1)) * ch,
    x0 + 0.86 * cw,
    y0 + (0.34 + 0.03 * j(2)) * ch,
    0.26 * ch,
    { amp: amp * (1 + 0.1 * j(3)), plies: 3, lambda: 0.45 * cw, phase: j(4), bright: j(5) * 0.08, taper: false }
  );
  paintYarnSegment(
    field,
    x0 + 0.24 * cw,
    y0 + (0.8 + 0.02 * j(6)) * ch,
    x0 + 0.76 * cw,
    y0 + (0.78 + 0.02 * j(7)) * ch,
    0.15 * ch,
    { amp: amp * 0.6, plies: 2, lambda: 0.35 * cw, phase: j(8), bright: j(5) * 0.08, taper: false }
  );
}

function gridKnit(cols: number, rows: number, fn: (f: KnitHeightField, c: number, r: number, cw: number, ch: number) => void) {
  const f = makeKnitField();
  const cw = KNIT_SIZE / cols;
  const ch = KNIT_SIZE / rows;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) fn(f, c, r, cw, ch);
  return f;
}

const buildStockinette = () => gridKnit(4, 5, (f, c, r, cw, ch) => paintVStitch(f, c, r, cw, ch, 1));
const buildGarter = () => gridKnit(4, 6, (f, c, r, cw, ch) => paintPurlStitch(f, c, r, cw, ch, 1));
const buildSeed = () =>
  gridKnit(8, 8, (f, c, r, cw, ch) => {
    const x0 = (c + (r % 2) * 0.5) * cw;
    const y0 = r * ch;
    const j = (k: number) => knitHash(c, r, 70 + k) - 0.5;
    paintYarnSegment(
      f,
      x0 + (0.24 + 0.04 * j(0)) * cw,
      y0 + (0.5 + 0.06 * j(1)) * ch,
      x0 + (0.76 + 0.04 * j(2)) * cw,
      y0 + (0.5 + 0.06 * j(3)) * ch,
      0.36 * ch,
      { amp: 1 + 0.12 * j(4), plies: 3, lambda: 0.4 * cw, phase: j(5), bright: j(6) * 0.08, taper: false }
    );
  });
const buildRib = () =>
  gridKnit(4, 5, (f, c, r, cw, ch) => {
    if (c < 2) {
      const x0 = c * cw;
      const y0 = r * ch;
      paintYarnSegment(f, x0 + 0.5 * cw, y0 - 0.5 * ch, x0 + 0.5 * cw, y0 + 1.5 * ch, 0.78 * cw, {
        amp: 0.5,
        base: true,
        taper: false,
        exponent: 0.35,
      });
      paintVStitch(f, c, r, cw, ch, 0.7);
    } else {
      paintPurlStitch(f, c, r, cw, ch, 0.4);
    }
  });

function cablePhase(t: number): number {
  const m = ((t % 8) + 8) % 8;
  if (m < 2) return 0;
  if (m < 4) return smoothStep(0, 1, (m - 2) / 2);
  if (m < 6) return 1;
  return 1 - smoothStep(0, 1, (m - 6) / 2);
}

function buildCable(): KnitHeightField {
  const f = makeKnitField();
  const cw = KNIT_SIZE / 8;
  const ch = KNIT_SIZE / 8;
  for (let band = 0; band < 2; band++) {
    const colBase = band * 4;
    paintYarnSegment(f, (colBase + 1.5) * cw, -64, (colBase + 1.5) * cw, 576, 1.4 * cw, {
      amp: 0.5,
      base: true,
      taper: false,
      exponent: 0.35,
    });
    for (let r = 0; r < 8; r++) {
      const t = r + 0.5 + band * 4;
      const s = cablePhase(t);
      const m = ((t % 8) + 8) % 8;
      const over = m >= 2 && m < 4 ? 1 : m >= 6 ? -1 : 0;
      const a1 = over > 0 ? 1.12 : over < 0 ? 0.88 : 1;
      const a2 = over < 0 ? 1.12 : over > 0 ? 0.88 : 1;
      const c1 = 0.75 + 1.5 * s;
      const c2 = 2.25 - 1.5 * s;
      for (const off of [-0.3, 0.3]) {
        paintVStitch(f, colBase + c1 + off - 0.5, r, cw, ch, a1);
        paintVStitch(f, colBase + c2 + off - 0.5, r, cw, ch, a2);
      }
      paintPurlStitch(f, colBase + 3, r, cw, ch, 0.4);
    }
  }
  return f;
}

function buildBoucle(): KnitHeightField {
  const f = makeKnitField();
  f.base.fill(0.1);
  const rng = makeSeededRng(1337);
  for (const layer of [
    { count: 520, R: [9, 18], w: [4, 6.5] },
    { count: 1400, R: [4, 9], w: [2.2, 3.6] },
  ]) {
    for (let i = 0; i < layer.count; i++) {
      const cx = rng() * KNIT_SIZE;
      const cy = rng() * KNIT_SIZE;
      const R = layer.R[0] + rng() * (layer.R[1] - layer.R[0]);
      const w = layer.w[0] + rng() * (layer.w[1] - layer.w[0]);
      const span = (1.1 + 0.9 * rng()) * Math.PI;
      const ang0 = rng() * TAU;
      const amp = 0.45 + 0.55 * rng();
      const br = (rng() - 0.5) * 0.08;
      const pad = Math.ceil(R + w) + 1;
      for (let y = Math.floor(cy) - pad; y <= Math.floor(cy) + pad; y++) {
        for (let x = Math.floor(cx) - pad; x <= Math.floor(cx) + pad; x++) {
          const dx = x + 0.5 - cx;
          const dy = y + 0.5 - cy;
          const u = Math.abs(Math.hypot(dx, dy) - R) / w;
          if (u >= 1) continue;
          const t = ((((Math.atan2(dy, dx) - ang0) % TAU) + TAU) % TAU) / span;
          if (t > 1) continue;
          const h = Math.sqrt(1 - u * u) * (0.35 + 0.65 * Math.sin(Math.PI * t)) * amp;
          const idx = wrapKnit(y) * KNIT_SIZE + wrapKnit(x);
          if (h > f.top[idx]) {
            f.top[idx] = h;
            f.bright[idx] = br;
          }
        }
      }
    }
  }
  return f;
}

function buildStrand(): KnitHeightField {
  const f = makeKnitField();
  f.base.fill(0.08);
  for (let y = 0; y < KNIT_SIZE; y++) {
    const fy = y / KNIT_SIZE;
    for (let x = 0; x < KNIT_SIZE; x++) {
      const fx = x / KNIT_SIZE;
      let h = 0;
      let br = 0;
      for (let k = 0; k < 3; k++) {
        let d = fy - k / 3 - 2 * fx;
        d -= Math.floor(d + 0.5);
        const u = d / (0.52 / 3);
        if (Math.abs(u) >= 1) continue;
        const val = Math.sqrt(1 - u * u) * (0.96 + 0.04 * Math.sin(TAU * 3.5 * u));
        if (val > h) {
          h = val;
          br = (knitHash(k, 0, 5) - 0.5) * 0.08;
        }
      }
      const idx = y * KNIT_SIZE + x;
      f.top[idx] = h;
      f.bright[idx] = br;
    }
  }
  return f;
}

type StitchName = "stockinette" | "rib" | "garter" | "seed" | "cable" | "boucle" | "strand";
type ColorworkPattern = "stripe" | "check" | "fairisle";

const STITCH_DEFS: Record<
  StitchName,
  { build: () => KnitHeightField; slope: number; aoRadius: number; aoGain: number; normalScale: number }
> = {
  stockinette: { build: buildStockinette, slope: 14, aoRadius: 9, aoGain: 3, normalScale: 1.5 },
  rib: { build: buildRib, slope: 14, aoRadius: 12, aoGain: 3, normalScale: 1.5 },
  garter: { build: buildGarter, slope: 14, aoRadius: 9, aoGain: 3, normalScale: 1.5 },
  seed: { build: buildSeed, slope: 16, aoRadius: 6, aoGain: 3, normalScale: 1.4 },
  cable: { build: buildCable, slope: 14, aoRadius: 10, aoGain: 3, normalScale: 1.5 },
  boucle: { build: buildBoucle, slope: 20, aoRadius: 8, aoGain: 3.5, normalScale: 1.8 },
  strand: { build: buildStrand, slope: 34, aoRadius: 10, aoGain: 3, normalScale: 1.6 },
};

const COLORWORK_GRIDS: Partial<Record<StitchName, [number, number]>> = {
  stockinette: [4, 5],
  rib: [4, 5],
  garter: [4, 6],
  seed: [8, 8],
  cable: [8, 8],
};

const FAIRISLE_MOTIFS = [
  ["...#....", "..###...", ".#####..", "#######.", ".#####..", "..###...", "...#...."],
  ["........", ".##.##..", "#######.", "#######.", ".#####..", "..###...", "...#...."],
  ["...#....", "..###...", ".#####..", "..###...", ".#####..", "#######.", "...#...."],
];

function makeDataTex(data: Uint8Array, size: number, colorSpace: THREE.ColorSpace): THREE.DataTexture {
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.colorSpace = colorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 8;
  tex.flipY = false;
  tex.needsUpdate = true;
  return tex;
}

function bakeStitchMaps(field: KnitHeightField, def: (typeof STITCH_DEFS)[StitchName]) {
  const normH = new Float32Array(KNIT_PIX);
  let maxH = 1e-6;
  for (let i = 0; i < KNIT_PIX; i++) {
    normH[i] = field.top[i] + field.base[i];
    if (normH[i] > maxH) maxH = normH[i];
  }
  for (let i = 0; i < KNIT_PIX; i++) normH[i] /= maxH;

  const hBlur = boxBlurTile(normH, 1, 1);
  const aoBlur = boxBlurTile(hBlur, def.aoRadius, 2);
  const brBlur = boxBlurTile(field.bright, 2, 1);

  const normalBytes = new Uint8Array(KNIT_PIX * 4);
  const albedoBytes = new Uint8Array(KNIT_PIX * 4);
  const roughBytes = new Uint8Array(KNIT_PIX * 4);

  for (let y = 0; y < KNIT_SIZE; y++) {
    for (let x = 0; x < KNIT_SIZE; x++) {
      const idx = y * KNIT_SIZE + x;
      const gx = (hBlur[y * KNIT_SIZE + wrapKnit(x + 1)] - hBlur[y * KNIT_SIZE + wrapKnit(x - 1)]) * 0.5;
      const gy = (hBlur[wrapKnit(y + 1) * KNIT_SIZE + x] - hBlur[wrapKnit(y - 1) * KNIT_SIZE + x]) * 0.5;
      let nx = -gx * def.slope;
      let ny = -gy * def.slope;
      const invL = 1 / Math.sqrt(nx * nx + ny * ny + 1);
      nx *= invL;
      ny *= invL;
      const nz = invL;
      const p4 = idx * 4;
      normalBytes[p4] = (nx * 0.5 + 0.5) * 255;
      normalBytes[p4 + 1] = (ny * 0.5 + 0.5) * 255;
      normalBytes[p4 + 2] = (nz * 0.5 + 0.5) * 255;
      normalBytes[p4 + 3] = 255;

      const ao = clamp01((aoBlur[idx] - hBlur[idx]) * def.aoGain);
      const val = 0.38 + 0.62 * smoothStep(0, 0.45, hBlur[idx]);
      const lum = linToSrgbByte(Math.max(0.35, val * (1 - 0.4 * ao)) * (1 + brBlur[idx]));
      albedoBytes[p4] = albedoBytes[p4 + 1] = albedoBytes[p4 + 2] = lum;
      albedoBytes[p4 + 3] = 255;

      const rByte = 255 * (1 - 0.12 * hBlur[idx]);
      roughBytes[p4] = roughBytes[p4 + 1] = roughBytes[p4 + 2] = rByte;
      roughBytes[p4 + 3] = 255;
    }
  }

  return {
    map: makeDataTex(albedoBytes, KNIT_SIZE, THREE.SRGBColorSpace),
    normalMap: makeDataTex(normalBytes, KNIT_SIZE, THREE.NoColorSpace),
    roughnessMap: makeDataTex(roughBytes, KNIT_SIZE, THREE.NoColorSpace),
  };
}

function closestDivisor(n: number, target: number, min = 1): number {
  let best = n;
  for (let d = min; d <= n; d++) {
    if (n % d) continue;
    const dist = Math.abs(d - target);
    const bestDist = Math.abs(best - target);
    if (dist < bestDist || (dist === bestDist && d > best)) best = d;
  }
  return best;
}

function createYarnLibrary() {
  const stitchCache = new Map<StitchName, ReturnType<typeof bakeStitchMaps>>();
  const colorworkCache = new Map<string, THREE.DataTexture>();
  const matCache = new Map<string, THREE.MeshPhysicalMaterial>();
  const clonedTextures: THREE.Texture[] = [];

  function getMaps(stitch: StitchName) {
    let m = stitchCache.get(stitch);
    if (!m) {
      const def = STITCH_DEFS[stitch];
      m = bakeStitchMaps(def.build(), def);
      stitchCache.set(stitch, m);
    }
    return m;
  }

  function getColorworkMap(stitch: StitchName, pattern: ColorworkPattern, c1: THREE.Color, c2: THREE.Color) {
    const key = `${stitch}|${pattern}|${c1.getHexString()}|${c2.getHexString()}`;
    const existing = colorworkCache.get(key);
    if (existing) return existing;

    const grid = COLORWORK_GRIDS[stitch]!;
    const mult = 4;
    const gw = grid[0] * mult;
    const gh = grid[1] * mult;
    const tones = new Uint8Array(gw * gh);

    if (pattern === "stripe") {
      const period = closestDivisor(gh, 6);
      const band = Math.max(1, Math.round(period * 0.4));
      for (let r = 0; r < gh; r++) if (r % period < band) tones.fill(1, r * gw, (r + 1) * gw);
    } else if (pattern === "check") {
      let rh = 1;
      for (const cand of [5, 4, 6, 3, 2]) {
        if (gh % cand === 0 && (gh / cand) % 2 === 0) {
          rh = cand;
          break;
        }
      }
      const lut = [1, 2, 0];
      for (let r = 0; r < gh; r++) {
        for (let c = 0; c < gw; c++) {
          tones[r * gw + c] = lut[((c / 4) | 0 & 1) + (((r / rh) | 0) & 1)];
        }
      }
    } else {
      const period = closestDivisor(gh, 10, 8);
      for (let r = 0; r < gh; r++) {
        const mr = r % period;
        if (mr >= 7) continue;
        const band = (r / period) | 0;
        for (let c = 0; c < gw; c++) {
          if (FAIRISLE_MOTIFS[(band + ((c / 8) | 0)) % FAIRISLE_MOTIFS.length][mr][c % 8] === "#") {
            tones[r * gw + c] = 1;
          }
        }
      }
    }

    const pal = [c1, c2, c1.clone().lerp(c2, 0.5)];
    const lutRgb = new Uint8Array(3 * 256 * 3);
    for (let t = 0; t < 3; t++) {
      for (let v = 0; v < 256; v++) {
        const lin = srgbToLin(v / 255);
        const o = (t * 256 + v) * 3;
        lutRgb[o] = linToSrgbByte(pal[t].r * lin) + 0.5;
        lutRgb[o + 1] = linToSrgbByte(pal[t].g * lin) + 0.5;
        lutRgb[o + 2] = linToSrgbByte(pal[t].b * lin) + 0.5;
      }
    }

    const srcData = getMaps(stitch).map.image.data as Uint8Array;
    const outSize = 1024;
    const outBytes = new Uint8Array(outSize * outSize * 4);
    const pxPerCol = outSize / gw;
    const pxPerRow = outSize / gh;
    const isSeed = stitch === "seed";
    const scale = (mult * KNIT_SIZE) / outSize;

    for (let y = 0; y < outSize; y++) {
      const gr = Math.min(gh - 1, Math.floor(y / pxPerRow));
      const rowShift = isSeed && gr & 1 ? 0.5 : 0;
      const sy0 = wrapKnit(y * scale);
      const sy1 = wrapKnit(y * scale + 1);
      for (let x = 0; x < outSize; x++) {
        const gc = ((Math.floor(x / pxPerCol - rowShift) % gw) + gw) % gw;
        const sx0 = wrapKnit(x * scale);
        const sx1 = wrapKnit(x * scale + 1);
        const avg =
          (srcData[(sy0 * KNIT_SIZE + sx0) * 4] +
            srcData[(sy0 * KNIT_SIZE + sx1) * 4] +
            srcData[(sy1 * KNIT_SIZE + sx0) * 4] +
            srcData[(sy1 * KNIT_SIZE + sx1) * 4]) >>
          2;
        const o = (tones[gr * gw + gc] * 256 + avg) * 3;
        const p4 = (y * outSize + x) * 4;
        outBytes[p4] = lutRgb[o];
        outBytes[p4 + 1] = lutRgb[o + 1];
        outBytes[p4 + 2] = lutRgb[o + 2];
        outBytes[p4 + 3] = 255;
      }
    }

    const tex = makeDataTex(outBytes, outSize, THREE.SRGBColorSpace);
    colorworkCache.set(key, tex);
    return tex;
  }

  function makeMaterial({
    color,
    color2,
    pattern,
    stitch = "stockinette",
    repeat = [8, 8],
    sheen = 1,
    roughness = 0.9,
  }: {
    color?: string | number;
    color2?: string | number;
    pattern?: ColorworkPattern;
    stitch?: StitchName;
    repeat?: [number, number];
    sheen?: number;
    roughness?: number;
  } = {}): THREE.MeshPhysicalMaterial {
    const def = STITCH_DEFS[stitch];
    const maps = getMaps(stitch);
    const col1 = new THREE.Color(color ?? 0xffffff);
    let albedo = maps.map;
    let div = 1;
    let matColor = col1;
    let sheenBase = col1;

    if (pattern) {
      const col2 = new THREE.Color(color2 ?? 0xffffff);
      albedo = getColorworkMap(stitch, pattern, col1, col2);
      div = 4;
      matColor = new THREE.Color(0xffffff);
      sheenBase = col1.clone().lerp(col2, 0.5);
    }

    const cloneRep = (tex: THREE.DataTexture, d = 1) => {
      const c = tex.clone();
      c.repeat.set(repeat[0] / d, repeat[1] / d);
      c.needsUpdate = true;
      clonedTextures.push(c);
      return c;
    };

    const hsl = { h: 0, s: 0, l: 0 };
    sheenBase.getHSL(hsl);
    const sheenColor = new THREE.Color().setHSL(hsl.h, hsl.s * 0.7, hsl.l + (1 - hsl.l) * 0.4);

    return new THREE.MeshPhysicalMaterial({
      color: matColor,
      map: cloneRep(albedo, div),
      normalMap: cloneRep(maps.normalMap),
      normalScale: new THREE.Vector2(def.normalScale, def.normalScale),
      roughnessMap: cloneRep(maps.roughnessMap),
      roughness,
      metalness: 0,
      sheen,
      sheenRoughness: 0.5,
      sheenColor,
    });
  }

  function getCachedMaterial(
    color: string,
    stitch: StitchName,
    repeat: [number, number],
    color2?: string,
    pattern?: ColorworkPattern
  ) {
    const key = `${color}|${stitch}|${repeat}|${color2 ?? ""}|${pattern ?? ""}`;
    let mat = matCache.get(key);
    if (!mat) {
      mat = makeMaterial({ color, color2, pattern, stitch, repeat });
      matCache.set(key, mat);
    }
    return mat;
  }

  function dispose() {
    for (const m of matCache.values()) m.dispose();
    matCache.clear();
    for (const t of clonedTextures) t.dispose();
    clonedTextures.length = 0;
    for (const t of colorworkCache.values()) t.dispose();
    colorworkCache.clear();
    for (const m of stitchCache.values()) {
      m.map.dispose();
      m.normalMap.dispose();
      m.roughnessMap.dispose();
    }
    stitchCache.clear();
  }

  return { makeMaterial, getCachedMaterial, dispose };
}

function createCombBrush(geo: THREE.BufferGeometry) {
  const posAttr = geo.attributes.position as THREE.BufferAttribute;
  const normAttr = geo.attributes.normal as THREE.BufferAttribute;
  const combAttr = new THREE.BufferAttribute(new Float32Array(posAttr.count * 3), 3);
  combAttr.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute("comb", combAttr);
  const arr = combAttr.array as Float32Array;
  let dirty = false;

  function brush(pt: THREE.Vector3, delta: THREE.Vector3, radius = 0.22) {
    const pArr = posAttr.array as Float32Array;
    const nArr = normAttr.array as Float32Array;
    const rSq = radius * radius;
    const gain = 1 / 0.08;
    for (let i = 0; i < posAttr.count; i++) {
      const i3 = i * 3;
      const dx = pArr[i3] - pt.x;
      const dy = pArr[i3 + 1] - pt.y;
      const dz = pArr[i3 + 2] - pt.z;
      const dSq = dx * dx + dy * dy + dz * dz;
      if (dSq >= rSq) continue;
      const nx = nArr[i3],
        ny = nArr[i3 + 1],
        nz = nArr[i3 + 2];
      const dot = delta.x * nx + delta.y * ny + delta.z * nz;
      const t = Math.sqrt(dSq) / radius;
      const w = (1 - t * t * (3 - 2 * t)) * gain;
      let cx = arr[i3] + (delta.x - dot * nx) * w;
      let cy = arr[i3 + 1] + (delta.y - dot * ny) * w;
      let cz = arr[i3 + 2] + (delta.z - dot * nz) * w;
      const len2 = cx * cx + cy * cy + cz * cz;
      if (len2 > 1) {
        const inv = 1 / Math.sqrt(len2);
        cx *= inv;
        cy *= inv;
        cz *= inv;
      }
      arr[i3] = cx;
      arr[i3 + 1] = cy;
      arr[i3 + 2] = cz;
    }
    combAttr.needsUpdate = true;
    dirty = true;
  }

  function update(dt: number) {
    if (!dirty) return;
    const decay = Math.exp(-dt * 1.3);
    let max2 = 0;
    for (let i = 0; i < arr.length; i += 3) {
      const x = arr[i] * decay;
      const y = arr[i + 1] * decay;
      const z = arr[i + 2] * decay;
      arr[i] = x;
      arr[i + 1] = y;
      arr[i + 2] = z;
      const l2 = x * x + y * y + z * z;
      if (l2 > max2) max2 = l2;
    }
    if (max2 < 1e-4) {
      arr.fill(0);
      dirty = false;
    }
    combAttr.needsUpdate = true;
  }

  return { brush, update };
}

// ============================================================================
// 9. ROOM, DESK, WINDOW BACKDROP & COZY KNITTED PROPS
// ============================================================================

const DESK_Y = -0.16;
const WALL_Z = -5.2;
const SUN_INTENSITY = 5;
const WIN_RECT = { x0: -2.5, x1: 4.5, y0: 0.35, y1: 6.5 };

function createPlasterTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#efe2cf";
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 40; i++) {
    const x = 50 + Math.random() * 412;
    const y = 50 + Math.random() * 412;
    const r = 30 + Math.random() * 20;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, i % 2 ? "rgba(255,255,255,0.05)" : "rgba(150,110,70,0.04)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const img = ctx.getImageData(0, 0, 512, 512);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (Math.random() - 0.5) * 14;
    d[i] += n;
    d[i + 1] += n;
    d[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1 / 6, 1 / 6);
  tex.anisotropy = maxAniso;
  return tex;
}

function createWindowGoboTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#000";
  ctx.fillRect(0, 0, 512, 512);
  const pad = 61.44;
  const pane = (512 - pad * 2 - 25.6) / 2;
  for (const col of [0, 1]) {
    for (const row of [0, 1]) {
      const px = pad + col * 207.36;
      const py = pad + row * 207.36;
      for (let s = 10; s >= 0; s--) {
        const exp = (s - 5) * 1.6;
        ctx.fillStyle = "rgba(255,246,232,0.22)";
        ctx.fillRect(px - exp, py - exp, pane + exp * 2, pane + exp * 2);
      }
    }
  }
  for (let i = 0; i < 18; i++) {
    const x = pad + Math.random() * (512 - pad * 2);
    const y = pad + Math.random() * (512 - pad * 2);
    const r = 18 + Math.random() * 24;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, "rgba(0,0,0,0.14)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createAtelierDeskTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 1024;
  const ctx = c.getContext("2d")!;
  const grad = ctx.createLinearGradient(0, 0, 0, 1024);
  grad.addColorStop(0, "#4a382c");
  grad.addColorStop(0.5, "#594334");
  grad.addColorStop(1, "#423227");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 1024, 1024);

  const rng = makeSeededRng(2026);
  // Subtle smoked architectural walnut grain planks
  for (let p = 0; p < 7; p++) {
    const py = Math.floor((p / 7) * 1024);
    ctx.fillStyle = `rgba(24, 16, 11, ${0.14 + rng() * 0.08})`;
    ctx.fillRect(0, py, 1024, 2);
  }
  for (let i = 0; i < 420; i++) {
    const y = rng() * 1024;
    const h = 1 + rng() * 3.5;
    ctx.fillStyle =
      i % 3 === 0
        ? `rgba(225, 192, 155, ${0.03 + rng() * 0.04})`
        : `rgba(26, 17, 12, ${0.05 + rng() * 0.08})`;
    ctx.beginPath();
    ctx.moveTo(0, y);
    const wave = (rng() - 0.5) * 18;
    ctx.bezierCurveTo(340, y + wave, 680, y - wave, 1024, y + (rng() - 0.5) * 8);
    ctx.lineTo(1024, y + h);
    ctx.lineTo(0, y + h);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

function buildRoomEnvironment(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  themeTint: { dayBg: string; nightBg: string; wallTint: string; deskTint: string }
) {
  const group = new THREE.Group();
  scene.add(group);
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const loader = new THREE.TextureLoader();
  loader.setCrossOrigin("anonymous");

  // Manifest-compliant parallel local texture loading (zero third-party reference assets)
  const manifestUrls = {
    pavilion: "/art/sticky-cards/card_1.jpg",
    materialStudy: "/art/sticky-cards/card_2.jpg",
    opticsStudy: "/art/sticky-cards/card_3.jpg",
  };
  const nightBackdropMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color("#4e669a"),
    toneMapped: false,
    transparent: false,
  });
  const dayBackdropMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color("#f5eee2"),
    toneMapped: false,
    transparent: true,
  });
  const wallPrintMat = new THREE.MeshStandardMaterial({
    color: "#ffffff",
    roughness: 0.7,
    metalness: 0.05,
  });
  const deskMat = new THREE.MeshStandardMaterial({
    map: createAtelierDeskTexture(maxAniso),
    color: new THREE.Color(themeTint.deskTint),
    roughness: 0.52,
    metalness: 0.04,
  });

  Promise.all([
    loader.loadAsync(manifestUrls.pavilion),
    loader.loadAsync(manifestUrls.materialStudy),
    loader.loadAsync(manifestUrls.opticsStudy),
  ])
    .then(([pavilionTex, materialTex, opticsTex]) => {
      for (const tex of [pavilionTex, materialTex, opticsTex]) {
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.anisotropy = maxAniso;
      }
      dayBackdropMat.map = pavilionTex;
      dayBackdropMat.needsUpdate = true;
      nightBackdropMat.map = pavilionTex;
      nightBackdropMat.needsUpdate = true;
      wallPrintMat.map = materialTex;
      wallPrintMat.needsUpdate = true;
      // Optics study subtle metallic sheen reference kept disposed on scene teardown
      opticsTex.dispose();
    })
    .catch(() => {});

  // Architectural Smoked Walnut Workbench
  const deskDepth = 10.5;
  const deskThick = 0.3;
  const deskGeo = new RoundedBoxGeometry(20, deskThick, deskDepth, 4, 0.06);
  const dPos = deskGeo.attributes.position as THREE.BufferAttribute;
  const dUv = deskGeo.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < dPos.count; i++) {
    dUv.setXY(i, (dPos.getX(i) + 10) / 20, 1 - (dPos.getZ(i) + deskDepth / 2) / deskDepth);
  }
  const desk = new THREE.Mesh(deskGeo, deskMat);
  desk.position.set(0, DESK_Y - deskThick / 2, 0.25);
  desk.receiveShadow = true;
  group.add(desk);

  // Lower floor plane
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(60, 60),
    new THREE.MeshStandardMaterial({ color: "#3d332c", roughness: 1 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -3.5;
  group.add(floor);

  // Back architectural limewash plaster wall with window hole
  const wallShape = new THREE.Shape();
  wallShape.moveTo(-16, -3.5);
  wallShape.lineTo(16, -3.5);
  wallShape.lineTo(16, 9);
  wallShape.lineTo(-16, 9);
  wallShape.closePath();
  const hole = new THREE.Path();
  hole.moveTo(WIN_RECT.x0, WIN_RECT.y0);
  hole.lineTo(WIN_RECT.x0, WIN_RECT.y1);
  hole.lineTo(WIN_RECT.x1, WIN_RECT.y1);
  hole.lineTo(WIN_RECT.x1, WIN_RECT.y0);
  hole.closePath();
  wallShape.holes.push(hole);

  const wallMat = new THREE.MeshStandardMaterial({
    map: createPlasterTexture(maxAniso),
    color: new THREE.Color(themeTint.wallTint),
    roughness: 0.94,
  });
  const wall = new THREE.Mesh(new THREE.ShapeGeometry(wallShape), wallMat);
  wall.position.z = WALL_Z;
  wall.receiveShadow = true;
  group.add(wall);

  // Architectural dark-bronze steel window frame, sill, and mullions
  const frameMat = new THREE.MeshStandardMaterial({
    color: "#2b2724",
    roughness: 0.42,
    metalness: 0.28,
  });
  const addBar = (w: number, h: number, d: number, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, 0.025), frameMat);
    m.position.set(x, y, z);
    group.add(m);
  };
  const winCx = (WIN_RECT.x0 + WIN_RECT.x1) / 2;
  const barW = 0.36;
  const frameH = WIN_RECT.y1 + barW / 2 - WIN_RECT.y0;
  const frameCy = (WIN_RECT.y0 + WIN_RECT.y1 + barW / 2) / 2;
  addBar(WIN_RECT.x1 - WIN_RECT.x0 + 0.6, 0.12, 0.75, winCx, WIN_RECT.y0 - 0.06, -5.325);
  addBar(barW, frameH, 0.4, WIN_RECT.x0, frameCy, WALL_Z);
  addBar(barW, frameH, 0.4, WIN_RECT.x1, frameCy, WALL_Z);
  addBar(WIN_RECT.x1 - WIN_RECT.x0 + 0.4, barW, 0.4, winCx, WIN_RECT.y1, WALL_Z);
  const mullionH = WIN_RECT.y1 - barW / 2 - WIN_RECT.y0;
  const mullionCy = WIN_RECT.y0 + mullionH / 2;
  addBar(0.11, mullionH, 0.12, winCx, mullionCy, -5.25);
  addBar(WIN_RECT.x1 - WIN_RECT.x0 - barW, 0.11, 0.12, winCx, mullionCy, -5.25);

  // Framed architectural material study print on right studio wall (card_2.jpg)
  const artFrame = new THREE.Mesh(new RoundedBoxGeometry(2.1, 1.45, 0.08, 2, 0.02), frameMat);
  artFrame.position.set(6.2, 2.35, WALL_Z + 0.05);
  artFrame.receiveShadow = true;
  group.add(artFrame);
  const artCanvas = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.25), wallPrintMat);
  artCanvas.position.set(6.2, 2.35, WALL_Z + 0.095);
  group.add(artCanvas);

  // Architectural concrete pavilion backdrop through window (day/twilight crossfade)
  const nightBackdrop = new THREE.Mesh(new THREE.PlaneGeometry(16, 11), nightBackdropMat);
  nightBackdrop.position.set(winCx, (WIN_RECT.y0 + WIN_RECT.y1) / 2, -6.6);
  group.add(nightBackdrop);

  const dayBackdrop = new THREE.Mesh(new THREE.PlaneGeometry(16, 11), dayBackdropMat);
  dayBackdrop.position.set(winCx, (WIN_RECT.y0 + WIN_RECT.y1) / 2, -6.5);
  group.add(dayBackdrop);

  // Lighting rig
  const sun = new THREE.SpotLight("#ffe2b8", SUN_INTENSITY, 0, 0.27, 0.05, 0);
  sun.position.set(-3, 11, -15);
  sun.target.position.set(0.5, 0, 0.5);
  sun.map = createWindowGoboTexture();
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -8e-4;
  sun.shadow.normalBias = 0.06;
  sun.shadow.radius = 3;
  sun.shadow.camera.near = 12;
  sun.shadow.camera.far = 32;
  group.add(sun, sun.target);

  const hemi = new THREE.HemisphereLight();
  const moonRim = new THREE.DirectionalLight("#9db4e8", 0);
  moonRim.position.set(1, 6, -10);
  const warmFill = new THREE.DirectionalLight("#ffb27a", 0);
  warmFill.position.set(-2, 4, 9);
  group.add(hemi, moonRim, warmFill);

  const bgColor = new THREE.Color();
  scene.background = bgColor;

  const dayPal = {
    sky: new THREE.Color("#fde8d2"),
    ground: new THREE.Color("#8a6a52"),
    bg: new THREE.Color(themeTint.dayBg),
    hemi: 0.6,
    env: 0.25,
  };
  const nightPal = {
    sky: new THREE.Color("#3a4a7a"),
    ground: new THREE.Color("#1d1712"),
    bg: new THREE.Color(themeTint.nightBg),
    hemi: 0.25,
    env: 0.08,
  };

  let curT = 0;
  function setTime(t: number) {
    const n = THREE.MathUtils.clamp(t, 0, 1);
    curT = n;
    sun.intensity = SUN_INTENSITY * (1 - n);
    sun.castShadow = sun.intensity > 0.001;
    hemi.color.lerpColors(dayPal.sky, nightPal.sky, n);
    hemi.groundColor.lerpColors(dayPal.ground, nightPal.ground, n);
    hemi.intensity = THREE.MathUtils.lerp(dayPal.hemi, nightPal.hemi, n);
    moonRim.intensity = 0.25 * n;
    warmFill.intensity = 0.45 * n;
    bgColor.lerpColors(dayPal.bg, nightPal.bg, n);
    scene.environmentIntensity = THREE.MathUtils.lerp(dayPal.env, nightPal.env, n);
    dayBackdropMat.opacity = 1 - n;
    dayBackdrop.visible = n < 1;
  }

  function setThemeTint(next: { dayBg: string; nightBg: string; wallTint: string; deskTint: string }) {
    dayPal.bg.set(next.dayBg);
    nightPal.bg.set(next.nightBg);
    wallMat.color.set(next.wallTint);
    deskMat.color.set(next.deskTint);
    setTime(curT);
  }

  setTime(0);
  return { group, sun, setTime, setThemeTint };
}

function buildDeskProps(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  yarn: ReturnType<typeof createYarnLibrary>
) {
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const root = new THREE.Group();
  scene.add(root);

  const addMesh = (
    parent: THREE.Object3D,
    geo: THREE.BufferGeometry,
    mat: THREE.Material | THREE.Material[],
    x = 0,
    y = 0,
    z = 0
  ) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  const placeOnDesk = <T extends THREE.Object3D>(obj: T, x: number, z: number, rotY = 0) => {
    obj.position.set(x, DESK_Y, z);
    obj.rotation.y = rotY;
    return obj;
  };

  const makeLathe = (pts: [number, number][], segs = 120) => {
    const curve = new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y)));
    const spaced = curve.getSpacedPoints(segs);
    const peakIdx = spaced.reduce((best, p, i) => (p.y > spaced[best].y ? i : best), 0);
    const outer = spaced.slice(0, peakIdx + 1);
    return {
      geo: new THREE.LatheGeometry(spaced, 64),
      len: curve.getLength(),
      radiusAt: (y: number) => {
        const idx = outer.findIndex((p) => p.y >= y);
        if (idx <= 0) return outer[0].x;
        const a = outer[idx - 1],
          b = outer[idx];
        return a.x + ((b.x - a.x) * (y - a.y)) / (b.y - a.y || 1);
      },
    };
  };

  const snapMult = (v: number, step: number) => Math.max(step, Math.round(v / step) * step);
  const sphereRep = (r: number): [number, number] => [snapMult((TAU * r) / 0.4, 4), snapMult((Math.PI * r) / 0.5, 2)];
  const strandRep = (len: number, min = 8): [number, number] => [snapMult(len / 0.4, min), 1];
  const STITCH_TILE: Record<Exclude<StitchName, "strand">, [number, number]> = {
    stockinette: [4, 5],
    rib: [4, 5],
    garter: [4, 6],
    seed: [8, 8],
    cable: [8, 8],
    boucle: [7, 7],
  };
  const stitchRep = (stitch: Exclude<StitchName, "strand">, w: number, h: number): [number, number] => {
    const [cx, cy] = STITCH_TILE[stitch];
    return [Math.max(1, Math.round(w / (cx * 0.075))), Math.max(1, Math.round(h / (cy * 0.065)))];
  };

  const addTube = (parent: THREE.Object3D, curve: THREE.Curve<THREE.Vector3>, rad: number, col: string, closed = false) => {
    const len = curve.getLength();
    return addMesh(
      parent,
      new THREE.TubeGeometry(curve, Math.max(24, Math.round(len / 0.035)), rad, 8, closed),
      yarn.getCachedMaterial(col, "strand", strandRep((len * 0.035) / rad, 2))
    );
  };

  const addRing = (parent: THREE.Object3D, R: number, y: number, r: number, col: string) => {
    const m = addMesh(
      parent,
      new THREE.TorusGeometry(R, r, 10, 64),
      yarn.getCachedMaterial(col, "strand", strandRep((TAU * R * 0.035) / r, 2))
    );
    m.rotation.x = Math.PI / 2;
    m.position.y = y;
    return m;
  };

  const addSpiralDisk = (parent: THREE.Object3D, R: number, r: number, col: string, y: number) => {
    const r0 = 0.02;
    const r1 = R - r;
    const turns = (r1 - r0) / (r * 1.8);
    const steps = Math.ceil(turns * 36);
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * turns * TAU;
      const rad = r0 + ((r1 - r0) * i) / steps;
      pts.push(new THREE.Vector3(Math.cos(a) * rad, 0, Math.sin(a) * rad));
    }
    addTube(parent, new THREE.CatmullRomCurve3(pts), r, col).position.y = y;
    const disc = addMesh(
      parent,
      new THREE.CircleGeometry(R - 0.01, 40),
      yarn.getCachedMaterial(col, "stockinette", stitchRep("stockinette", 2 * R, 2 * R)),
      0,
      y - r * 0.4,
      0
    );
    disc.rotation.x = -Math.PI / 2;
  };

  const unitSphere = new THREE.SphereGeometry(1, 16, 12);
  const addBead = (
    parent: THREE.Object3D,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    sx: number,
    sy = sx,
    sz = sx
  ) => {
    const m = addMesh(parent, unitSphere, mat, x, y, z);
    m.scale.set(sx, sy, sz);
    return m;
  };
  const buttonMat = new THREE.MeshStandardMaterial({ color: "#1c1210", roughness: 0.25 });

  // 1. Potted Knitted Plant (Terracotta Clay Planter & Deep Sage Foliage)
  const buildPlant = () => {
    const rng = makeSeededRng(11);
    const grp = placeOnDesk(new THREE.Group(), -2.9, -3.9);
    const potCol = "#b5694c";
    const pot = makeLathe(
      [
        [0.001, 0],
        [0.36, 0],
        [0.4, 0.03],
        [0.5, 0.3],
        [0.58, 0.62],
        [0.62, 0.8],
        [0.665, 0.84],
        [0.67, 0.88],
        [0.645, 0.9],
        [0.615, 0.88],
        [0.585, 0.82],
        [0.52, 0.6],
        [0.001, 0.55],
      ],
      100
    );
    addMesh(grp, pot.geo, yarn.getCachedMaterial(potCol, "stockinette", stitchRep("stockinette", TAU * 0.55, pot.len)));
    addRing(grp, 0.64, 0.86, 0.06, potCol);
    addRing(grp, 0.395, 0.05, 0.05, potCol);
    const soil = addMesh(grp, new THREE.CircleGeometry(0.58, 40), yarn.getCachedMaterial("#4a3224", "boucle", [3, 3]), 0, 0.74, 0);
    soil.rotation.x = -Math.PI / 2;

    const leafContour = Array.from({ length: 64 }, (_, i): [number, number] => {
      const a = (i / 64) * TAU;
      const r = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a);
      return [0.5 * Math.sin(a) ** 3, ((12 - r) * 1.1) / 32 - 0.2406];
    });
    const leafArch = (x: number, y: number) => -0.6 * x * x - 0.3 * y * y;
    const makeLeafSide = (scale: number, sign: number) => {
      const pos = [0, 0.2, leafArch(0, 0.2) + sign * 0.12];
      const uv = [0, 0.2 * scale];
      for (let r = 1; r <= 8; r++) {
        const a = r / 8;
        const h = 0.12 * Math.sqrt(1 - a * a);
        for (const [lx, ly] of leafContour) {
          const px = lx * a;
          const py = 0.2 + (ly - 0.2) * a;
          pos.push(px, py, leafArch(px, py) + sign * h);
          uv.push(px * scale, py * scale);
        }
      }
      const idx: number[] = [];
      const ringAt = (r: number, c: number) => 1 + (r - 1) * 64 + (c % 64);
      const tri = (a: number, b: number, c: number) => (sign > 0 ? idx.push(a, b, c) : idx.push(a, c, b));
      for (let c = 0; c < 64; c++) tri(0, ringAt(1, c), ringAt(1, c + 1));
      for (let r = 2; r <= 8; r++) {
        for (let c = 0; c < 64; c++) {
          tri(ringAt(r - 1, c), ringAt(r, c), ringAt(r, c + 1));
          tri(ringAt(r - 1, c), ringAt(r, c + 1), ringAt(r - 1, c + 1));
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      g.computeVertexNormals();
      return g;
    };

    const leafStyles: { color: string; stitch: Exclude<StitchName, "strand">; color2?: string; pattern?: ColorworkPattern }[] = [
      { color: "#587d56", stitch: "seed" },
      { color: "#43684a", stitch: "seed" },
      { color: "#34543e", stitch: "garter" },
      { color: "#4a714f", stitch: "seed", color2: "#b7c98f", pattern: "stripe" },
    ];
    const leafPick = [0, 1, 0, 2, 1, 3, 0, 2, 1, 0, 3, 2];

    const stems: THREE.CatmullRomCurve3[] = [];
    const leafStops: number[][] = [[0.72, 1], [0.68, 1], [0.7, 1], [1], [1], [1]];
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * TAU + rng() * 0.5;
      const ca = Math.cos(ang),
        sa = Math.sin(ang);
      const h = 1.35 + rng() * 0.45;
      stems.push(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(ca * 0.15, 0.72, sa * 0.15),
          new THREE.Vector3(ca * 0.2, 1.2, sa * 0.2),
          new THREE.Vector3(ca * (0.45 + rng() * 0.15), h * 0.85 + 0.1, sa * (0.45 + rng() * 0.15)),
          new THREE.Vector3(ca * (0.8 + rng() * 0.25), h, sa * (0.8 + rng() * 0.25)),
          new THREE.Vector3(ca * (1.1 + rng() * 0.2), h - 0.2, sa * (1.1 + rng() * 0.2)),
        ])
      );
    }
    for (const [ang, stops] of [
      [Math.PI * 0.9, [0.55, 0.98]],
      [Math.PI * 0.6, [0.98]],
    ] as [number, number[]][]) {
      const ca = Math.cos(ang),
        sa = Math.sin(ang);
      const tx = -sa * 0.25,
        tz = ca * 0.25;
      stems.push(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(ca * 0.15, 0.72, sa * 0.15),
          new THREE.Vector3(ca * 0.45, 1.05, sa * 0.45),
          new THREE.Vector3(ca * 0.8, 1, sa * 0.8),
          new THREE.Vector3(ca * 0.9, 0.55, sa * 0.9),
          new THREE.Vector3(ca * 0.9 + tx * 0.4, 0.15, sa * 0.9 + tz * 0.4),
          new THREE.Vector3(ca * 1 + tx, 0.03, sa * 1 + tz),
        ])
      );
      leafStops.push(stops);
    }

    const up = new THREE.Vector3(0, 1, 0);
    let leafIdx = 0;
    stems.forEach((stem, sIdx) => {
      addTube(grp, stem, 0.035, "#5b9442");
      for (const t of leafStops[sIdx]) {
        const pt = stem.getPoint(t);
        const tan = stem.getTangent(t);
        const out = new THREE.Vector3(pt.x, 0, pt.z).normalize();
        const dir = new THREE.Vector3()
          .addScaledVector(tan, 0.45)
          .addScaledVector(out, 0.85)
          .addScaledVector(up, 0.15)
          .add(new THREE.Vector3(rng() - 0.5, rng() - 0.5, rng() - 0.5).multiplyScalar(0.5))
          .normalize();
        const right = new THREE.Vector3().crossVectors(dir, up);
        if (right.lengthSq() < 1e-4) right.set(1, 0, 0);
        right.normalize();
        const fwd = new THREE.Vector3().crossVectors(right, dir);
        const twist = (rng() - 0.5) * 0.9;
        const ct = Math.cos(twist),
          st = Math.sin(twist);
        const bx = right.clone().multiplyScalar(ct).addScaledVector(fwd, st);
        const bz = fwd.clone().multiplyScalar(ct).addScaledVector(right, -st);
        const sc = 0.62 + rng() * 0.22;
        const basis = new THREE.Matrix4().makeBasis(
          bx.multiplyScalar(sc),
          dir.clone().multiplyScalar(sc),
          bz.multiplyScalar(sc)
        );
        basis.setPosition(pt);

        const style = leafStyles[leafPick[leafIdx++ % leafPick.length]];
        const [tx, ty] = STITCH_TILE[style.stitch];
        const lMat = yarn.getCachedMaterial(
          style.color,
          style.stitch,
          [1 / (tx * 0.075), 1 / (ty * 0.065)],
          style.color2,
          style.pattern
        );
        const g1 = makeLeafSide(sc, 1);
        const g2 = makeLeafSide(sc, -1);
        const merged = mergeGeometries([g1, g2])!;
        g1.dispose();
        g2.dispose();
        merged.applyMatrix4(basis);
        addMesh(grp, merged, lMat);
        const xf = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).applyMatrix4(basis);
        addTube(
          grp,
          new THREE.CatmullRomCurve3(leafContour.map(([x, y]) => xf(x, y, leafArch(x, y))), true),
          0.03,
          "#2e6a3a",
          true
        );
        const vein: THREE.Vector3[] = [];
        for (let k = 0; k <= 8; k++) {
          const vy = 0.02 + (0.62 * k) / 8;
          const u = vy < 0.2 ? (0.2 - vy) / 0.2 : (vy - 0.2) / 0.556;
          vein.push(xf(0, vy, leafArch(0, vy) + 0.12 * Math.sqrt(Math.max(0, 1 - u * u))));
        }
        addTube(grp, new THREE.CatmullRomCurve3(vein), 0.022, "#2e6a3a");
      }
    });
    return grp;
  };

  // 2. Dual Yarn Balls + Wooden Knitting Needles
  const buildYarnBall = (rad: number, coreCol: string, strandCols: string[], rng: () => number) => {
    const grp = new THREE.Group();
    addMesh(grp, new THREE.SphereGeometry(rad - 0.03, 32, 22), yarn.getCachedMaterial(coreCol, "stockinette", sphereRep(rad - 0.03)));
    const buckets: THREE.BufferGeometry[][] = strandCols.map(() => []);
    const tubeR = (rad / 0.55) * 0.032;
    for (let i = 0; i < 50; i++) {
      const axis = new THREE.Vector3(rng() * 2 - 1, rng() * 2 - 1, rng() * 2 - 1).normalize();
      const ref = Math.abs(axis.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
      const u = new THREE.Vector3().crossVectors(axis, ref).normalize();
      const v = new THREE.Vector3().crossVectors(axis, u);
      const r = rad - 0.02 + (rng() - 0.5) * 0.04;
      const span = Math.PI * (1.5 + rng() * 0.4);
      const a0 = rng() * TAU;
      const h0 = (rng() - 0.5) * 0.6 * r;
      const dh = (rng() - 0.5) * 0.7 * r;
      const pts: THREE.Vector3[] = [];
      for (let k = 0; k <= 40; k++) {
        const t = k / 40;
        const a = a0 + t * span;
        const h = THREE.MathUtils.clamp(h0 + dh * t, -0.85 * r, 0.85 * r);
        const rr = Math.sqrt(r * r - h * h);
        pts.push(
          new THREE.Vector3()
            .addScaledVector(u, Math.cos(a) * rr)
            .addScaledVector(v, Math.sin(a) * rr)
            .addScaledVector(axis, h)
        );
      }
      buckets[i % strandCols.length].push(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, tubeR, 6, false));
    }
    buckets.forEach((geos, idx) => {
      const merged = mergeGeometries(geos)!;
      addMesh(grp, merged, yarn.getCachedMaterial(strandCols[idx], "strand", strandRep(rad * 5.3)));
      geos.forEach((g) => g.dispose());
    });
    return grp;
  };

  const buildYarnCorner = () => {
    const grp = new THREE.Group();
    const coral = buildYarnBall(0.55, "#b55233", ["#c85d38", "#b34d2c", "#d97854"], makeSeededRng(21));
    coral.position.set(4.3, 0.3625, -0.4);
    const woodMat = new THREE.MeshStandardMaterial({ color: "#5a402c", roughness: 0.48 });
    const shaft = new THREE.CylinderGeometry(0.034, 0.016, 2.2, 10);
    const knob = new THREE.SphereGeometry(0.085, 16, 12);
    const up = new THREE.Vector3(0, 1, 0);
    for (const [entry, dir] of [
      [[0.2, 0.9, 0.1], [-0.5, 0.85, 0.15]],
      [[0.5, 0.8, 0.3], [0.1, 0.9, 0.35]],
    ] as [[number, number, number], [number, number, number]][]) {
      const d = new THREE.Vector3(...dir).normalize();
      const needle = new THREE.Group();
      needle.position.set(...entry).normalize().multiplyScalar(0.55).addScaledVector(d, 0.75);
      needle.quaternion.setFromUnitVectors(up, d);
      addMesh(needle, shaft, woodMat);
      addMesh(needle, knob, woodMat, 0, 1.12, 0);
      coral.add(needle);
    }
    grp.add(coral);

    const cream = buildYarnBall(0.5, "#455570", ["#566987", "#697d9c", "#3c4b63"], makeSeededRng(22));
    cream.position.set(4.6, 0.315, 0.95);
    grp.add(cream);

    const trail = new THREE.CatmullRomCurve3([
      new THREE.Vector3(4.38, 0.04, 1.36),
      new THREE.Vector3(4.22, -0.085, 1.62),
      new THREE.Vector3(4.42, -0.125, 1.92),
      new THREE.Vector3(4.12, -0.125, 2.2),
      new THREE.Vector3(4.3, -0.125, 2.42),
    ]);
    addMesh(grp, new THREE.TubeGeometry(trail, 80, 0.035, 6), yarn.getCachedMaterial("#566987", "strand", strandRep(trail.getLength(), 4)));
    return grp;
  };

  // 3. Checkered Atelier Sketchbooks + Coaster
  const buildNotebooks = () => {
    const grp = placeOnDesk(new THREE.Group(), 4, 3, THREE.MathUtils.degToRad(-20));
    const edgeMat = yarn.getCachedMaterial("#ece4d6", "garter", [8, 1]);
    const addPad = (w: number, d: number, x: number, y: number, z: number, ry: number) => {
      const topMat = yarn.getCachedMaterial(
        "#ece4d6",
        "stockinette",
        [snapMult(w / 0.3, 4), snapMult(d / 0.3, 4)],
        "#4d5461",
        "check"
      );
      const m = addMesh(grp, new RoundedBoxGeometry(w, 0.09, d, 4, 0.04), [edgeMat, edgeMat, topMat, edgeMat, edgeMat, edgeMat], x, y, z);
      m.rotation.y = ry;
    };
    addPad(1.6, 1.1, 0, 0.045, 0, 0);
    addPad(1.5, 0.95, 0.05, 0.135, -0.07, 0.05);
    addTube(grp, new THREE.LineCurve3(new THREE.Vector3(-0.68, 0.1, 0.42), new THREE.Vector3(0.78, 0.1, 0.42)), 0.075, "#d98f86");
    return grp;
  };

  const buildCoaster = () => {
    const grp = placeOnDesk(new THREE.Group(), -4.3, 0.9);
    addSpiralDisk(grp, 0.63, 0.06, "#efe4d0", 0.06);
    addRing(grp, 0.66, 0.07, 0.07, "#efe4d0");
    return grp;
  };

  // Mug helper + patches
  const buildMugShell = (
    pts: [number, number][],
    opts: { color: string; rim: [number, number]; base: [number, number]; handle: { r: number; x: number; y: number } }
  ) => {
    const lathe = makeLathe(pts);
    const grp = new THREE.Group();
    addMesh(grp, lathe.geo, yarn.getCachedMaterial(opts.color, "stockinette", stitchRep("stockinette", TAU * 0.5, lathe.len)));
    addRing(grp, opts.rim[0], opts.rim[1], 0.06, opts.color);
    addRing(grp, opts.base[0], opts.base[1], 0.05, opts.color);
    const arc = Math.PI * 1.1;
    const h = addMesh(
      grp,
      new THREE.TorusGeometry(opts.handle.r, 0.065, 12, 36, arc),
      yarn.getCachedMaterial(opts.color, "strand", strandRep((arc * opts.handle.r * 0.035) / 0.065, 2)),
      opts.handle.x,
      opts.handle.y,
      0
    );
    h.rotation.z = Math.PI - arc / 2;
    return { group: grp, radiusAt: lathe.radiusAt };
  };

  const attachMugBadge = (mug: ReturnType<typeof buildMugShell>, badge: THREE.Object3D, ang: number, y: number) => {
    const slope = (mug.radiusAt(y + 0.03) - mug.radiusAt(y - 0.03)) / 0.06;
    const r = mug.radiusAt(y) + 0.015;
    const clone = badge.clone();
    clone.position.set(Math.cos(ang) * r, y, Math.sin(ang) * r);
    clone.rotation.order = "YXZ";
    clone.rotation.set(Math.atan(slope), Math.PI / 2 - ang, 0);
    mug.group.add(clone);
  };

  // 4. Day Mug + Rising Steam
  const buildDayMug = () => {
    const grp = new THREE.Group();
    grp.position.set(-4.3, -0.06, 0.9);
    const mug = buildMugShell(
      [
        [0.001, 0],
        [0.26, 0],
        [0.33, 0.04],
        [0.44, 0.18],
        [0.5, 0.38],
        [0.515, 0.6],
        [0.505, 0.8],
        [0.495, 0.88],
        [0.47, 0.92],
        [0.44, 0.88],
        [0.45, 0.7],
        [0.44, 0.4],
        [0.36, 0.18],
        [0.001, 0.14],
      ],
      { color: "#efe4d0", rim: [0.495, 0.88], base: [0.33, 0.04], handle: { r: 0.2, x: -0.5, y: 0.48 } }
    );
    mug.group.rotation.y = THREE.MathUtils.degToRad(40);
    grp.add(mug.group);

    const flower = new THREE.Group();
    const petalMat = yarn.getCachedMaterial("#c4683c", "stockinette", [2, 1]);
    const centerMat = yarn.getCachedMaterial("#e2a53c", "stockinette", [1, 1]);
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * TAU;
      addBead(flower, petalMat, Math.cos(a) * 0.085, Math.sin(a) * 0.085, 0.02, 0.07, 0.07, 0.04);
    }
    addBead(flower, centerMat, 0, 0, 0.04, 0.045, 0.045, 0.04);
    for (const [deg, y] of [
      [25, 0.45],
      [70, 0.62],
      [115, 0.45],
      [300, 0.6],
    ]) {
      attachMugBadge(mug, flower, THREE.MathUtils.degToRad(deg), y);
    }
    addSpiralDisk(mug.group, 0.435, 0.045, "#9a5424", 0.76);

    const steamCanvas = document.createElement("canvas");
    steamCanvas.width = steamCanvas.height = 128;
    const sCtx = steamCanvas.getContext("2d")!;
    const drawPuff = (x: number, y: number, r: number, a: number) => {
      const g = sCtx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, `rgba(255,255,255,${a})`);
      g.addColorStop(1, "rgba(255,255,255,0)");
      sCtx.fillStyle = g;
      sCtx.fillRect(0, 0, 128, 128);
    };
    drawPuff(64, 64, 50, 0.7);
    drawPuff(46, 52, 28, 0.5);
    drawPuff(82, 74, 30, 0.5);
    const steamTex = new THREE.CanvasTexture(steamCanvas);
    steamTex.colorSpace = THREE.SRGBColorSpace;
    steamTex.anisotropy = maxAniso;

    const steam: THREE.Sprite[] = [];
    for (let i = 0; i < 5; i++) {
      const sp = new THREE.Sprite(
        new THREE.SpriteMaterial({ map: steamTex, transparent: true, depthWrite: false, opacity: 0, rotation: i * 1.3 })
      );
      sp.renderOrder = 5;
      grp.add(sp);
      steam.push(sp);
    }
    return { group: grp, steam };
  };

  // 5. Night Bear-Patch Marshmallow Mug
  const buildNightMug = () => {
    const grp = new THREE.Group();
    grp.position.set(-4.3, -0.06, 0.9);
    const mug = buildMugShell(
      [
        [0.001, 0],
        [0.4, 0],
        [0.47, 0.05],
        [0.5, 0.3],
        [0.51, 0.75],
        [0.52, 1],
        [0.525, 1.04],
        [0.5, 1.08],
        [0.46, 1.04],
        [0.45, 0.8],
        [0.44, 0.3],
        [0.4, 0.15],
        [0.001, 0.13],
      ],
      { color: "#efe4d0", rim: [0.49, 1.04], base: [0.455, 0.055], handle: { r: 0.25, x: -0.47, y: 0.55 } }
    );
    mug.group.rotation.y = THREE.MathUtils.degToRad(40);
    grp.add(mug.group);

    const bear = new THREE.Group();
    const furM = yarn.getCachedMaterial("#8a5638", "stockinette", [3, 2]);
    const earM = yarn.getCachedMaterial("#8a5638", "stockinette", [1, 1]);
    const snoutM = yarn.getCachedMaterial("#e8cfa8", "stockinette", [1, 1]);
    for (const s of [-1, 1]) {
      addBead(bear, earM, s * 0.075, 0.075, 0.01, 0.045, 0.045, 0.03);
      addBead(bear, buttonMat, s * 0.035, 0.015, 0.078, 0.015);
    }
    addBead(bear, furM, 0, 0, 0.03, 0.1, 0.092, 0.055);
    addBead(bear, snoutM, 0, -0.03, 0.065, 0.045, 0.036, 0.03);
    addBead(bear, buttonMat, 0, -0.018, 0.093, 0.016, 0.012, 0.012);
    for (const deg of [30, 95, 300]) attachMugBadge(mug, bear, THREE.MathUtils.degToRad(deg), 0.55);

    addSpiralDisk(mug.group, 0.44, 0.05, "#6a3a22", 0.88);
    const mallowGeo = new RoundedBoxGeometry(0.21, 0.15, 0.21, 3, 0.06);
    const mallowMat = yarn.getCachedMaterial("#fff6ea", "stockinette", stitchRep("stockinette", 0.21, 0.15));
    const rng = makeSeededRng(41);
    for (const [mx, mz] of [
      [-0.17, 0.1],
      [0.15, 0.15],
      [-0.02, -0.15],
      [0.22, -0.1],
    ]) {
      addMesh(mug.group, mallowGeo, mallowMat, mx, 0.98, mz).rotation.set(
        (rng() - 0.5) * 0.4,
        rng() * TAU,
        (rng() - 0.5) * 0.4
      );
    }
    return grp;
  };

  // 6. Night Ribbed Knitted Atelier Lamp (Blackened Bronze & Warm Ivory Shade)
  const buildLamp = () => {
    const grp = new THREE.Group();
    const brass = new THREE.MeshStandardMaterial({ color: "#36302c", roughness: 0.42, metalness: 0.35 });
    const lz = -2.2;
    const topY = 2.75;
    const base = addMesh(
      grp,
      makeLathe(
        [
          [0.001, 0],
          [0.5, 0],
          [0.55, 0.03],
          [0.55, 0.09],
          [0.48, 0.13],
          [0.3, 0.15],
          [0.001, 0.15],
        ],
        40
      ).geo,
      brass,
      -6,
      DESK_Y,
      lz
    );
    const stem = addMesh(grp, new THREE.CylinderGeometry(0.045, 0.05, 2.76, 14), brass, -6, 1.37, lz);
    addMesh(grp, new THREE.SphereGeometry(0.07, 14, 10), brass, -6, topY, lz);
    const neck = addMesh(
      grp,
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(-6, topY, lz),
          new THREE.Vector3(-5.8, 3.1, -1.9),
          new THREE.Vector3(-5.35, 3.3, -1.55),
          new THREE.Vector3(-4.9, 3.25, -1.3),
          new THREE.Vector3(-4.9, 2.95, -1.3),
        ]),
        40,
        0.035,
        8
      ),
      brass
    );
    [base, stem, neck].forEach((m) => (m.castShadow = false));

    const headPos = new THREE.Vector3(-4.9, 2.6, -1.3);
    const bulb = addMesh(
      grp,
      new THREE.SphereGeometry(0.2, 20, 14),
      new THREE.MeshBasicMaterial({ color: "#ffe2b0", toneMapped: false }),
      headPos.x,
      headPos.y - 0.05,
      headPos.z
    );
    bulb.castShadow = bulb.receiveShadow = false;

    const makeShadeMat = (m: THREE.MeshPhysicalMaterial, side: THREE.Side) => {
      m.side = side;
      m.emissive = new THREE.Color("#ffb35e");
      m.emissiveMap = m.map;
      m.emissiveIntensity = 0;
      return m;
    };
    const shadeRep = stitchRep("rib", TAU * 0.775, 0.95);
    const shadeGeo = new THREE.CylinderGeometry(0.7, 0.85, 0.9, 56, 1, true);
    const shadeMats = [THREE.FrontSide, THREE.BackSide].map((side) =>
      makeShadeMat(yarn.makeMaterial({ color: "#f3e0b8", stitch: "rib", repeat: shadeRep }), side)
    );
    for (const mat of shadeMats) {
      const m = addMesh(grp, shadeGeo, mat, headPos.x, headPos.y, headPos.z);
      m.castShadow = m.receiveShadow = false;
    }
    const trimMat = makeShadeMat(
      yarn.makeMaterial({ color: "#f3e0b8", stitch: "strand", repeat: strandRep(TAU * 0.78 * 0.7, 2) }),
      THREE.FrontSide
    );
    shadeMats.push(trimMat);
    for (const [r, dy] of [
      [0.7, 0.45],
      [0.85, -0.45],
    ]) {
      const m = addMesh(grp, new THREE.TorusGeometry(r, 0.05, 10, 64), trimMat, headPos.x, headPos.y + dy, headPos.z);
      m.rotation.x = Math.PI / 2;
      m.castShadow = m.receiveShadow = false;
    }

    const spot = new THREE.SpotLight("#ffc27a", 0, 0, 0.85, 0.8, 1);
    spot.position.set(headPos.x, headPos.y - 0.1, headPos.z);
    spot.target.position.set(0.2, 0, 0.2);
    spot.shadow.mapSize.set(2048, 2048);
    spot.shadow.bias = -8e-4;
    spot.shadow.normalBias = 0.06;
    spot.shadow.camera.near = 0.5;
    spot.shadow.camera.far = 20;
    grp.add(spot);

    const glow = new THREE.PointLight("#ffb766", 0, 4, 2);
    glow.position.copy(headPos);
    grp.add(glow);

    return { group: grp, spot, glow, shadeMats };
  };

  // 7. Stacked Knitted Hardcover Books (Night)
  const buildBooks = () => {
    const grp = placeOnDesk(new THREE.Group(), 4.7, -2.6, 0.12);
    const pageMat = yarn.getCachedMaterial("#f0e4cc", "garter", [4, 1]);
    let stackY = 0;
    const specs: [number, number, number, string, Exclude<StitchName, "strand">, string, number, number, number][] = [
      [1.9, 0.32, 1.4, "#2e2a27", "stockinette", "#dfd6c7", 0.08, 0, 0],
      [1.75, 0.28, 1.28, "#b85432", "seed", "#efe4d0", -0.1, 0.06, -0.04],
      [1.65, 0.26, 1.2, "#5c7258", "rib", "#efe4d0", 0.38, -0.04, 0.03],
    ];
    for (const [w, h, d, col, st, bandCol, ry, ox, oz] of specs) {
      const book = new THREE.Group();
      const covMat = yarn.getCachedMaterial(col, st, stitchRep(st, w, d));
      const t = 0.06;
      addMesh(book, new RoundedBoxGeometry(w, t, d, 3, 0.025), covMat, 0, h / 2 - t / 2, 0);
      addMesh(book, new RoundedBoxGeometry(w, t, d, 3, 0.025), covMat, 0, -h / 2 + t / 2, 0);
      addMesh(book, new RoundedBoxGeometry(w, h, 0.08, 3, 0.03), covMat, 0, 0, d / 2 - 0.04);
      addMesh(book, new THREE.BoxGeometry(w - 0.12, h - 2 * t + 0.02, d - 0.1), pageMat, 0, 0, -0.01);
      for (const b of [-0.55, -0.45, 0.45, 0.55]) {
        addTube(
          book,
          new THREE.LineCurve3(
            new THREE.Vector3((w / 1.9) * b, -h / 2 + 0.03, d / 2 + 0.005),
            new THREE.Vector3((w / 1.9) * b, h / 2 - 0.03, d / 2 + 0.005)
          ),
          0.025,
          bandCol
        );
      }
      book.position.set(ox, stackY + h / 2, oz);
      book.rotation.y = ry;
      grp.add(book);
      stackY += h;
    }
    return grp;
  };

  // 8. Flickering Knitted Pillar Candle (Night)
  const buildCandle = () => {
    const grp = placeOnDesk(new THREE.Group(), 5, -1.1);
    const wax = yarn.makeMaterial({ color: "#f4e6c8", stitch: "rib", repeat: stitchRep("rib", TAU * 0.4, 0.6) });
    wax.emissive = new THREE.Color("#ffb060");
    wax.emissiveIntensity = 0;
    addMesh(grp, new THREE.CylinderGeometry(0.4, 0.4, 0.6, 40), wax, 0, 0.34, 0);
    addRing(grp, 0.4, 0.61, 0.055, "#f4e6c8");
    addRing(grp, 0.4, 0.07, 0.055, "#f4e6c8");
    addSpiralDisk(grp, 0.38, 0.045, "#f4e6c8", 0.6);
    addTube(grp, new THREE.LineCurve3(new THREE.Vector3(0, 0.6, 0), new THREE.Vector3(0, 0.7, 0)), 0.02, "#3a2a22");

    const flame = new THREE.Group();
    flame.position.y = 0.66;
    const fGeo = makeLathe(
      [
        [0.001, 0],
        [0.03, 0.015],
        [0.048, 0.07],
        [0.042, 0.14],
        [0.022, 0.22],
        [0.001, 0.3],
      ],
      24
    ).geo;
    const outerF = new THREE.Mesh(fGeo, new THREE.MeshBasicMaterial({ color: "#ffc864", toneMapped: false }));
    const innerF = new THREE.Mesh(fGeo, new THREE.MeshBasicMaterial({ color: "#fff3cf", toneMapped: false }));
    innerF.scale.set(0.55, 0.6, 0.55);
    flame.add(outerF, innerF);
    flame.scale.setScalar(0.75);
    grp.add(flame);

    const haloC = document.createElement("canvas");
    haloC.width = haloC.height = 128;
    const hCtx = haloC.getContext("2d")!;
    const hg = hCtx.createRadialGradient(64, 64, 0, 64, 64, 64);
    hg.addColorStop(0, "rgba(255,255,255,1)");
    hg.addColorStop(0.35, "rgba(255,255,255,0.45)");
    hg.addColorStop(1, "rgba(255,255,255,0)");
    hCtx.fillStyle = hg;
    hCtx.fillRect(0, 0, 128, 128);
    const haloTex = new THREE.CanvasTexture(haloC);
    haloTex.colorSpace = THREE.SRGBColorSpace;
    haloTex.anisotropy = maxAniso;

    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: haloTex,
        color: "#ff9a40",
        blending: THREE.AdditiveBlending,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        opacity: 0.5,
      })
    );
    halo.scale.setScalar(1.1);
    halo.position.y = 0.78;
    halo.renderOrder = 6;
    grp.add(halo);

    const light = new THREE.PointLight("#ffa04a", 0, 5, 2);
    light.position.set(0, 0.85, 0);
    grp.add(light);

    return { group: grp, flame, halo, light, wax };
  };

  root.add(buildPlant(), buildYarnCorner(), buildNotebooks(), buildCoaster());
  const dayGrp = new THREE.Group();
  const dayMug = buildDayMug();
  dayGrp.add(dayMug.group);

  const nightGrp = new THREE.Group();
  const lamp = buildLamp();
  const candle = buildCandle();
  nightGrp.add(buildNightMug(), lamp.group, buildBooks(), candle.group);
  root.add(dayGrp, nightGrp, lamp.spot.target);
  nightGrp.visible = false;

  let nightAmt = 0;
  let elapsed = 0;
  let flick = 0;
  let flickTarget = 0;
  let flickCd = 0;

  function setTime(t: number) {
    const isNight = t >= 0.5;
    nightAmt = THREE.MathUtils.smoothstep(t, 0.5, 1);
    dayGrp.visible = !isNight;
    nightGrp.visible = isNight;
    lamp.spot.castShadow = isNight;
    lamp.spot.intensity = 40 * nightAmt;
    lamp.glow.intensity = 2.2 * nightAmt;
    lamp.shadeMats[0].emissiveIntensity = 0.45 * nightAmt;
    lamp.shadeMats[1].emissiveIntensity = 0.9 * nightAmt;
    lamp.shadeMats[2].emissiveIntensity = 0.6 * nightAmt;
    candle.wax.emissiveIntensity = 0.15 * nightAmt;
  }

  function update(dt: number) {
    const step = Math.min(dt, 0.1);
    elapsed += step;
    if (dayGrp.visible) {
      dayMug.steam.forEach((sp, i) => {
        const p = (elapsed / 4 + i / dayMug.steam.length) % 1;
        sp.position.set(Math.sin(p * 5 + i * 2) * 0.09 + p * 0.1, 0.95 + p * 1.6, Math.cos(p * 4 + i) * 0.05);
        sp.scale.setScalar(0.3 + p * 0.7);
        (sp.material as THREE.SpriteMaterial).opacity = Math.sin(p * Math.PI) ** 1.3 * 0.4;
      });
    }
    if (nightGrp.visible) {
      flickCd -= step;
      if (flickCd <= 0) {
        flickTarget = Math.random() * 2 - 1;
        flickCd = 0.05 + Math.random() * 0.12;
      }
      flick += (flickTarget - flick) * Math.min(1, step * 14);
      const wave =
        1 +
        0.07 * Math.sin(elapsed * 9.3) +
        0.05 * Math.sin(elapsed * 15.7 + 1.3) +
        0.04 * Math.sin(elapsed * 4.1 + 0.6) +
        0.07 * flick;
      candle.light.intensity = 3 * nightAmt * wave;
      (candle.halo.material as THREE.SpriteMaterial).opacity = 0.5 * (0.4 + 0.6 * nightAmt) * wave;
      candle.flame.scale.set(
        0.75 * (1 + 0.06 * Math.sin(elapsed * 13) + 0.04 * flick),
        0.75 * (1 + 0.5 * (wave - 1)),
        0.75
      );
      candle.flame.rotation.z = 0.06 * Math.sin(elapsed * 5.3) + 0.05 * flick;
    }
  }

  setTime(0);
  return { group: root, setTime, update };
}

function buildKnittedTray(yarn: ReturnType<typeof createYarnLibrary>) {
  const group = new THREE.Group();
  const makeTrayMat = (w: number, h: number, stitch: StitchName = "stockinette", color = "#ebe2d4") =>
    yarn.makeMaterial({
      color,
      stitch,
      repeat: [Math.max(1, Math.round(w / 0.88)), Math.max(1, Math.round(h / 1.1))],
    });

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(6, 4), makeTrayMat(6, 4, "stockinette", "#eae0d1"));
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0.001;
  floor.receiveShadow = true;
  group.add(floor);

  const rimThick = 0.26;
  const rimH = 0.5;
  const rims: THREE.Mesh[] = [];
  const specs: [number, number, number, number, number][] = [
    [6.52, rimH, rimThick, 0, -2 - rimThick / 2],
    [6.52, rimH, rimThick, 0, 2.13],
    [rimThick, rimH, 4.52, -3 - rimThick / 2, 0],
    [rimThick, rimH, 4.52, 3.13, 0],
  ];
  for (const [w, h, d, x, z] of specs) {
    const m = new THREE.Mesh(
      new RoundedBoxGeometry(w, h, d, 4, 0.12),
      makeTrayMat(Math.max(w, d), h, "cable", "#d8c8b0")
    );
    m.position.set(x, h / 2 - 0.02, z);
    m.castShadow = m.receiveShadow = true;
    m.userData.rim = true;
    group.add(m);
    rims.push(m);
  }
  const base = new THREE.Mesh(
    new RoundedBoxGeometry(6.52, 0.16, 4.52, 4, 0.07),
    makeTrayMat(6, 0.3, "rib", "#c9b89f")
  );
  base.position.y = -0.08;
  base.receiveShadow = true;
  group.add(base);

  return { group, rims };
}

// ============================================================================
// 10. PET INSTANCE MODEL & MAIN REACT 19 TEMPLATE COMPONENT
// ============================================================================

interface PetInstance {
  data: ReturnType<typeof createAnimalSpecimen>;
  body: SoftBody;
  mesh: THREE.Mesh;
  skin: ReturnType<typeof bindSoftSkin>;
  face: ReturnType<typeof createFaceRig>;
  comb: ReturnType<typeof createCombBrush>;
  stars: ReturnType<typeof createDizzyStars>;
  dizzyUntil: number;
  zTimer: number;
  head: THREE.Vector3;
  phase: number;
  pokes: number[];
  squash: number;
  squashing: boolean;
  nextHop: number;
  pet: number;
  petted: boolean;
  chirpAt: number;
  heartAt: number;
  puff: number;
  purr: ContinuousVoice | null;
  look: THREE.Vector3 | null;
  lookUntil: number;
  squished: boolean;
  squishAt: number;
  calm: number;
  cuddleCd: number;
  lean: PetInstance | null;
  leanUntil: number;
  returnedAt: number;
}

const THEME_ROOM_TINTS: Record<
  string,
  { dayBg: string; nightBg: string; wallTint: string; deskTint: string }
> = {
  original: { dayBg: "#ebe3d7", nightBg: "#121622", wallTint: "#f2ebe0", deskTint: "#ffffff" },
  obsidian: { dayBg: "#1a1a1f", nightBg: "#09090b", wallTint: "#cfc9c2", deskTint: "#b8b0a8" },
  alabaster: { dayBg: "#f8f7f4", nightBg: "#1b1d26", wallTint: "#ffffff", deskTint: "#e8ded2" },
  cream: { dayBg: "#f7f4ef", nightBg: "#1c1917", wallTint: "#f7f0e6", deskTint: "#efe3d3" },
  stone: { dayBg: "#292524", nightBg: "#141210", wallTint: "#ddd5cb", deskTint: "#cfc3b6" },
  cobalt: { dayBg: "#172a46", nightBg: "#071324", wallTint: "#dbe4f2", deskTint: "#c8d0de" },
};

export function ThreeDPetsTemplate({
  timeOfDay = "night",
  petCount = 10,
  stiffness = 0.23,
  fuzzLength = 0.02,
  enableAudio = true,
  showHud = false,
  className = "",
}: ThreeDPetsProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [localTime, setLocalTime] = useState<ThreeDPetsTimeOfDay>(timeOfDay);
  const [liveCount, setLiveCount] = useState(petCount);

  const timeRef = useRef<ThreeDPetsTimeOfDay>(localTime);
  const stiffnessRef = useRef(stiffness);
  const fuzzLenRef = useRef(fuzzLength);
  const audioEnabledRef = useRef(enableAudio);
  const shakeActionRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    setLocalTime(timeOfDay);
  }, [timeOfDay]);

  useEffect(() => {
    timeRef.current = localTime;
  }, [localTime]);

  useEffect(() => {
    stiffnessRef.current = stiffness;
  }, [stiffness]);

  useEffect(() => {
    fuzzLenRef.current = fuzzLength;
  }, [fuzzLength]);

  useEffect(() => {
    audioEnabledRef.current = enableAudio;
  }, [enableAudio]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const themeHost = container.closest("[data-wui-theme]") as HTMLElement | null;
    const readThemeTint = () => {
      const key = themeHost?.getAttribute("data-wui-theme") || "original";
      return THEME_ROOM_TINTS[key] || THEME_ROOM_TINTS.original;
    };
    const themeTint = readThemeTint();
    const reducedMotionQuery = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    let prefersReducedMotion = Boolean(reducedMotionQuery?.matches);
    const onMotionChange = (ev: MediaQueryListEvent) => {
      prefersReducedMotion = ev.matches;
    };
    reducedMotionQuery?.addEventListener?.("change", onMotionChange);

    const width = Math.max(320, container.clientWidth || window.innerWidth);
    const height = Math.max(320, container.clientHeight || window.innerHeight);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      preserveDrawingBuffer: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.style.touchAction = "none";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.25;

    const yarn = createYarnLibrary();
    const room = buildRoomEnvironment(scene, renderer, themeTint);
    const props = buildDeskProps(scene, renderer, yarn);
    const audio = createPetAudioEngine(audioEnabledRef);
    const faceAtlas = createFaceAtlasTexture();
    const particleTex = createParticleTextures();
    const feltBaseMat = createFeltBaseMaterial();
    const fuzzGlowUniform = { value: 0.35 };
    const fuzzLenUniform = { value: fuzzLenRef.current };

    const getTargetNight = () => {
      if (timeRef.current === "day") return 0;
      if (timeRef.current === "night") return 1;
      const h = new Date().getHours();
      return h >= 7 && h < 18 ? 0 : 1;
    };
    let nightProgress = getTargetNight();
    room.setTime(nightProgress);
    props.setTime(nightProgress);

    const camera = new THREE.PerspectiveCamera(32, width / height, 0.1, 100);
    camera.position.set(0, 5.4, 7.6);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.2, 0);
    controls.mouseButtons = {
      LEFT: null as unknown as THREE.MOUSE,
      MIDDLE: THREE.MOUSE.DOLLY,
      RIGHT: THREE.MOUSE.ROTATE,
    };
    controls.enablePan = false;
    controls.enableDamping = true;
    controls.minDistance = 5;
    controls.maxDistance = 20;
    controls.maxPolarAngle = Math.PI * 0.42;

    const trayRig = new THREE.Group();
    scene.add(trayRig);
    const tray = buildKnittedTray(yarn);
    trayRig.add(tray.group);

    const invTrayMat = new THREE.Matrix4();
    const world = new SoftBodyWorld({ halfX: 3, halfZ: 2, wallThickness: 0.26 });
    const particles = createParticleSystem(trayRig, particleTex);
    const animals: PetInstance[] = [];
    const spawnTimers: ReturnType<typeof setTimeout>[] = [];
    const MAX_PETS = 30;
    const MIN_PETS = 8;

    function setDizzy(pet: PetInstance, sec: number) {
      pet.face.setExpression("dizzy", sec);
      pet.dizzyUntil = performance.now() + sec * 1000;
    }

    function addImpulse(body: SoftBody, vx: number, vy: number, vz: number) {
      for (let i = 0; i < body.n; i++) {
        body.vel[i * 3] += vx;
        body.vel[i * 3 + 1] += vy;
        body.vel[i * 3 + 2] += vz;
      }
    }

    function lookAtTarget(pet: PetInstance, pt: THREE.Vector3, sec: number) {
      pet.look = pt;
      pet.lookUntil = performance.now() + sec * 1000;
    }

    function leanToward(pet: PetInstance, pt: THREE.Vector3, strength: number, dt: number) {
      const b = pet.body;
      const c = b.center;
      let dx = pt.x - c.x;
      let dz = pt.z - c.z;
      const len = Math.hypot(dx, dz);
      if (len < 0.001) return;
      dx /= len;
      dz /= len;
      for (let i = 0; i < b.n; i++) {
        const dy = b.pos[i * 3 + 1] - c.y;
        if (dy <= 0) continue;
        const f = strength * dt * Math.min(1, dy / 0.4);
        b.vel[i * 3] += dx * f;
        b.vel[i * 3 + 2] += dz * f;
      }
    }

    function spawnPet(species: ThreeDPetsSpecies, x: number, z: number, y = randRange(2.5, 3.5)) {
      if (animals.length >= MAX_PETS) return null;
      const spec = createAnimalSpecimen(species, feltBaseMat, randRange(0.9, 1.12));
      const baseStiff = clampNum(stiffnessRef.current, 0.1, 0.45);
      const body = world.addBody({
        rest: spec.rest,
        radius: spec.radius,
        stiffness: clampNum(baseStiff + randRange(-0.05, 0.05), 0.1, 0.48),
        position: { x, y, z },
        yaw: randRange(-0.25, 0.25),
        velocity: { x: 0, y: -1, z: 0 },
      });
      const mesh = new THREE.Mesh(spec.geometry, spec.material);
      attachFuzzShells(mesh, fuzzGlowUniform, fuzzLenUniform);
      mesh.castShadow = true;
      mesh.frustumCulled = false;
      trayRig.add(mesh);

      const f = spec.face;
      const skin = bindSoftSkin(body, spec.geometry, [
        f.eyes[0],
        f.eyes[1],
        f.cheeks[0],
        f.cheeks[1],
        f.mouth,
      ]);
      const face = createFaceRig(f, faceAtlas);
      trayRig.add(face.object);

      const pet: PetInstance = {
        data: spec,
        body,
        mesh,
        skin,
        face,
        comb: createCombBrush(spec.geometry),
        stars: createDizzyStars(trayRig, particleTex.star),
        dizzyUntil: 0,
        zTimer: randRange(0, 1.5),
        head: new THREE.Vector3(),
        phase: randRange(0, 6.28),
        pokes: [],
        squash: 0,
        squashing: false,
        nextHop: randRange(3, 9),
        pet: 0,
        petted: false,
        chirpAt: 0,
        heartAt: 0,
        puff: 0,
        purr: null,
        look: null,
        lookUntil: 0,
        squished: false,
        squishAt: 0,
        calm: 0,
        cuddleCd: randRange(4, 10),
        lean: null,
        leanUntil: 0,
        returnedAt: 0,
      };
      body.animal = pet;
      animals.push(pet);
      face.setExpression("surprised", 0.6);
      setLiveCount(animals.length);
      return pet;
    }

    function recycleOrRemove(pet: PetInstance) {
      particles.poof(pet.body.center, pet.data.color);
      audio.pop();
      if (animals.length <= MIN_PETS) {
        world.place(
          pet.body,
          { x: randRange(-2, 2), y: randRange(3.5, 4.5), z: randRange(-1.2, 1.2) },
          randRange(-0.3, 0.3),
          { x: 0, y: -1, z: 0 }
        );
        pet.face.setExpression("surprised", 1);
      } else {
        if (pressState?.a === pet) {
          world.release();
          pressState = null;
        }
        if (hoveredPet === pet) hoveredPet = null;
        world.removeBody(pet.body);
        pet.mesh.removeFromParent();
        pet.mesh.geometry.dispose();
        for (const ch of pet.mesh.children) ((ch as THREE.Mesh).material as THREE.Material).dispose();
        pet.face.dispose();
        pet.stars.dispose();
        pet.purr?.stop();
        const idx = animals.indexOf(pet);
        if (idx >= 0) animals.splice(idx, 1);
        setLiveCount(animals.length);
      }
    }

    // Staggered boot drop matching exact reference spacing
    const initialCount = Math.max(1, Math.min(MAX_PETS, Math.round(petCount)));
    for (let i = 0; i < initialCount; i++) {
      const col = i % 5;
      const row = Math.floor(i / 5) % 2;
      const tier = Math.floor(i / 10);
      const sp = SPECIES_LIST[i % SPECIES_LIST.length];
      const tid = setTimeout(() => {
        spawnPet(
          sp,
          -2.2 + col * 1.1 + randRange(-0.15, 0.15),
          -0.9 + row * 1.6 + randRange(-0.15, 0.15),
          randRange(2.5, 3.5) + tier * 1.2
        );
        audio.pop();
      }, 250 + i * 160);
      spawnTimers.push(tid);
    }

    let impactBudget = 0;
    world.onImpact = (body, strength) => {
      const pet = body.animal;
      if (!pet) return;
      if (strength > 7) setDizzy(pet, 1.2);
      if (pet.returnedAt && performance.now() - pet.returnedAt < 3000 && body.grounded) {
        pet.returnedAt = 0;
        for (const other of animals) {
          if (other === pet || other.body.center.distanceTo(pet.body.center) > 1.9 || !other.body.grounded) {
            continue;
          }
          lookAtTarget(other, pet.head, 1.5);
          setTimeout(() => {
            addImpulse(other.body, 0, randRange(2.2, 3), 0);
            other.face.setExpression("happy", 1.2);
          }, randRange(60, 260));
        }
        setTimeout(
          () => particles.burst(pet.head, { count: 4, kinds: ["heart"], speed: 1.6, size: 0.2 }),
          250
        );
      }
      if (strength > 2.5 && impactBudget > 0) {
        impactBudget--;
        audio.squeak(pet.data.pitch * 0.85, Math.min(1, strength / 9));
      }
    };

    // Pointer, Tray-Tilt & Keyboard Interaction State
    const ndc = new THREE.Vector2();
    const raycaster = new THREE.Raycaster();
    const floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const dragPlane = new THREE.Plane();
    const tmpVec = new THREE.Vector3();
    const localRay = new THREE.Ray();

    let pressState: {
      a: PetInstance;
      hit: PickHit;
      t0: number;
      x0: number;
      y0: number;
      mode: "press" | "drag" | "squash";
      dir: THREE.Vector3;
    } | null = null;
    let stretchVoice: ContinuousVoice | null = null;
    let pointerPt: THREE.Vector3 | null = null;
    let hoveredPet: PetInstance | null = null;
    let lastActiveMs = performance.now();

    const MAX_TILT = 1;
    const KEY_TILT = 0.5;
    const tiltSpring = { x: 0, z: 0, vx: 0, vz: 0, wasTilted: false };
    const hopSpring = { y: 0, vy: 0, rx: 0, vrx: 0, rz: 0, vrz: 0 };
    const heldKeys = new Set<string>();
    let rimDrag: { dir: THREE.Vector2; y0: number; amount: number } | null = null;
    let spawnHold: { x: number; z: number; next: number } | null = null;

    const baseGrav = new THREE.Vector3(0, -12, 0);
    const tiltAxis = new THREE.Vector3();
    const pivotPt = new THREE.Vector3();
    const invQ = new THREE.Quaternion();
    const hopQ = new THREE.Quaternion();
    const hopE = new THREE.Euler();
    const prevCamOff = new THREE.Vector3();
    const curCamOff = new THREE.Vector3();
    const worldTmp = new THREE.Vector3();
    const camLocal = new THREE.Vector3();

    function getLocalRay(ev: PointerEvent): THREE.Ray {
      const rect = renderer.domElement.getBoundingClientRect();
      ndc.set(((ev.clientX - rect.left) / rect.width) * 2 - 1, -((ev.clientY - rect.top) / rect.height) * 2 + 1);
      raycaster.setFromCamera(ndc, camera);
      return localRay.copy(raycaster.ray).applyMatrix4(invTrayMat);
    }

    function wakePets() {
      const now = performance.now();
      if (now - lastActiveMs > 20000) {
        for (const p of animals) p.face.setExpression("surprised", 0.8);
      }
      lastActiveMs = now;
    }

    function pokePet(pet: PetInstance, hit: PickHit, dir: THREE.Vector3) {
      world.poke(pet.body, hit.point, dir, 4.5);
      particles.burst(hit.point.clone().addScaledVector(dir, -0.1));
      pet.face.setExpression("squint", 0.45);
      pet.face.setBlush(1);
      audio.squeak(pet.data.pitch, 0.75);

      const now = performance.now();
      pet.pokes = pet.pokes.filter((t) => now - t < 2000);
      pet.pokes.push(now);
      if (pet.pokes.length >= 5) {
        setDizzy(pet, 1.6);
        particles.burst(pet.head, { count: 8, kinds: ["star"], speed: 2.6 });
        pet.pokes.length = 0;
      }
      for (const other of animals) {
        if (other !== pet && other.body.center.distanceTo(pet.body.center) < 1.6) {
          other.face.setExpression("surprised", 0.5);
          lookAtTarget(other, pet.head, 1.2);
        }
      }
    }

    function setHovered(next: PetInstance | null) {
      if (next !== hoveredPet) {
        hoveredPet = next;
        if (next) {
          next.face.setExpression("happy", 0.7);
          next.face.setBlush(0.6);
        }
      }
    }

    const triggerShake = () => {
      audio.unlock();
      wakePets();
      world.shake(new THREE.Vector3(randRange(-1.5, 1.5), 6, randRange(-1, 1)));
      hopSpring.vy = 2.2;
      hopSpring.vrx += randRange(-0.8, 0.8);
      hopSpring.vrz += randRange(-1.2, 1.2);
      audio.whoosh();
      for (const p of animals) p.face.setExpression("surprised", 0.6);
    };
    shakeActionRef.current = triggerShake;

    const onContextMenu = (e: MouseEvent) => e.preventDefault();
    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      audio.unlock();
      wakePets();
      const ray = getLocalRay(e);
      const hit = world.pick(ray.origin, ray.direction);
      if (hit && hit.body.animal) {
        renderer.domElement.setPointerCapture(e.pointerId);
        pressState = {
          a: hit.body.animal,
          hit,
          t0: performance.now(),
          x0: e.clientX,
          y0: e.clientY,
          mode: "press",
          dir: ray.direction.clone(),
        };
        return;
      }
      const rimHit = raycaster.intersectObjects(tray.rims, false)[0];
      if (rimHit) {
        const pt = trayRig.worldToLocal(rimHit.point.clone());
        rimDrag = {
          dir: Math.abs(pt.x) / 3 > Math.abs(pt.z) / 2 ? new THREE.Vector2(Math.sign(pt.x), 0) : new THREE.Vector2(0, Math.sign(pt.z)),
          y0: e.clientY,
          amount: 0,
        };
        renderer.domElement.setPointerCapture(e.pointerId);
        renderer.domElement.style.cursor = "grabbing";
      } else if (ray.intersectPlane(floorPlane, tmpVec)) {
        spawnHold = { x: tmpVec.x, z: tmpVec.z, next: 0 };
        renderer.domElement.setPointerCapture(e.pointerId);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const ray = getLocalRay(e);
      if (rimDrag) {
        rimDrag.amount = THREE.MathUtils.clamp((rimDrag.y0 - e.clientY) * 0.005, -MAX_TILT, MAX_TILT);
        lastActiveMs = performance.now();
        return;
      }
      if (spawnHold) {
        if (ray.intersectPlane(floorPlane, tmpVec)) {
          spawnHold.x = tmpVec.x;
          spawnHold.z = tmpVec.z;
        }
        return;
      }
      if (!pressState) {
        const hit = world.pick(ray.origin, ray.direction);
        const pet = hit?.body.animal ?? null;
        if (pet && pet === hoveredPet && pointerPt && hit) {
          const delta = hit.point.clone().sub(pointerPt);
          const len = delta.length();
          if (len > 1e-4 && len < 0.5) {
            pet.comb.brush(hit.point, delta);
            pet.pet = Math.min(1.5, pet.pet + len * 1.3);
            lastActiveMs = performance.now();
          }
        }
        pointerPt = hit ? hit.point.clone() : ray.intersectPlane(floorPlane, tmpVec)?.clone() ?? null;
        setHovered(pet);
        renderer.domElement.style.cursor = pet
          ? "pointer"
          : raycaster.intersectObjects(tray.rims, false).length
          ? "grab"
          : "default";
        return;
      }

      lastActiveMs = performance.now();
      const moveDist = Math.hypot(e.clientX - pressState.x0, e.clientY - pressState.y0);
      if (pressState.mode === "press" && moveDist > 6) {
        pressState.mode = "drag";
        camera.getWorldDirection(tmpVec).transformDirection(invTrayMat);
        dragPlane.setFromNormalAndCoplanarPoint(tmpVec.negate(), pressState.hit.point);
        world.grab(pressState.a.body, pressState.hit.index, pressState.hit.point);
        pressState.a.face.setExpression("happy");
        stretchVoice = audio.startStretch();
        for (const other of animals) {
          if (other !== pressState.a && other.body.center.distanceTo(pressState.a.body.center) < 1.8) {
            other.face.setExpression("surprised", 0.6);
          }
        }
      }
      if (pressState.mode === "drag" && ray.intersectPlane(dragPlane, tmpVec)) {
        tmpVec.x = THREE.MathUtils.clamp(tmpVec.x, -2.8, 2.8);
        tmpVec.z = THREE.MathUtils.clamp(tmpVec.z, -1.8, 1.8);
        tmpVec.y = THREE.MathUtils.clamp(tmpVec.y, 0.15, 2.4);
        world.moveGrab(tmpVec);
        const b = pressState.a.body;
        const p3 = pressState.hit.index * 3;
        const stretch = Math.hypot(b.pos[p3] - tmpVec.x, b.pos[p3 + 1] - tmpVec.y, b.pos[p3 + 2] - tmpVec.z);
        stretchVoice?.set(Math.min(1, stretch / 1.2));
        pointerPt = tmpVec.clone();
      }
    };

    const onPointerUp = () => {
      if (rimDrag) {
        rimDrag = null;
        renderer.domElement.style.cursor = "grab";
      }
      spawnHold = null;
      if (!pressState) return;
      const { a, mode, hit, dir } = pressState;
      if (mode === "press") pokePet(a, hit, dir);
      if (mode === "drag") {
        world.release();
        stretchVoice?.stop();
        stretchVoice = null;
        a.face.setExpression("surprised", 0.4);
        a.returnedAt = performance.now();
      }
      if (mode === "squash") {
        a.squashing = false;
        addImpulse(a.body, 0, 4 + 6 * a.squash, 0);
        a.face.setExpression("happy", 1);
        audio.squeak(a.data.pitch * 1.5, 1);
        particles.burst(a.body.center.clone().setY(0.1), {
          count: 10,
          kinds: ["star", "sparkle"],
          speed: 3.4,
          size: 0.3,
        });
      }
      pressState = null;
    };

    const KEY_MAP: Record<string, [number, number]> = {
      ArrowLeft: [1, 0],
      ArrowRight: [-1, 0],
      ArrowUp: [0, 1],
      ArrowDown: [0, -1],
    };

    const onKeyUp = (e: KeyboardEvent) => heldKeys.delete(e.code);
    const onKeyDown = (e: KeyboardEvent) => {
      const activeTag = (document.activeElement as HTMLElement | null)?.tagName;
      if (activeTag === "INPUT" || activeTag === "TEXTAREA" || activeTag === "SELECT") return;
      if (KEY_MAP[e.code]) {
        e.preventDefault();
        heldKeys.add(e.code);
        lastActiveMs = performance.now();
      } else if (e.code === "Space") {
        e.preventDefault();
        triggerShake();
      }
    };

    renderer.domElement.addEventListener("contextmenu", onContextMenu);
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerup", onPointerUp);
    renderer.domElement.addEventListener("pointercancel", onPointerUp);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("keydown", onKeyDown);

    const resizeObserver = new ResizeObserver(() => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    });
    resizeObserver.observe(container);

    const themeObserver = themeHost
      ? new MutationObserver(() => {
          room.setThemeTint(readThemeTint());
        })
      : null;
    if (themeHost && themeObserver) {
      themeObserver.observe(themeHost, { attributes: true, attributeFilter: ["data-wui-theme"] });
    }

    let isTabHidden = document.hidden;
    const onVisibilityChange = () => {
      isTabHidden = document.hidden;
      if (!isTabHidden) lastTs = performance.now();
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    // Simulation Loop Helpers
    function stepTrayRig(dt: number) {
      let tx = 0,
        tz = 0;
      if (rimDrag) {
        tx = rimDrag.dir.x * rimDrag.amount;
        tz = rimDrag.dir.y * rimDrag.amount;
      } else if (heldKeys.size) {
        for (const code of heldKeys) {
          tx += KEY_MAP[code][0] * KEY_TILT;
          tz += KEY_MAP[code][1] * KEY_TILT;
        }
      }

      const h = dt / 2;
      for (let i = 0; i < 2; i++) {
        tiltSpring.vx += (70 * (tx - tiltSpring.x) - 6 * tiltSpring.vx) * h;
        tiltSpring.vz += (70 * (tz - tiltSpring.z) - 6 * tiltSpring.vz) * h;
        tiltSpring.x += tiltSpring.vx * h;
        tiltSpring.z += tiltSpring.vz * h;

        hopSpring.vy -= 12 * h;
        hopSpring.y += hopSpring.vy * h;
        if (hopSpring.y < 0) {
          hopSpring.y = 0;
          hopSpring.vy = hopSpring.vy < -0.3 ? -hopSpring.vy * 0.3 : 0;
        }
        hopSpring.vrx += (-260 * hopSpring.rx - 10 * hopSpring.vrx) * h;
        hopSpring.vrz += (-260 * hopSpring.rz - 10 * hopSpring.vrz) * h;
        hopSpring.rx += hopSpring.vrx * h;
        hopSpring.rz += hopSpring.vrz * h;
      }

      const mag = Math.min(MAX_TILT * 1.15, Math.hypot(tiltSpring.x, tiltSpring.z));
      if (mag < 1e-4) {
        trayRig.position.set(0, 0, 0);
        trayRig.quaternion.identity();
      } else {
        const len = Math.hypot(tiltSpring.x, tiltSpring.z);
        const dx = tiltSpring.x / len;
        const dz = tiltSpring.z / len;
        const edge = Math.min(3.26 / Math.max(Math.abs(dx), 1e-6), 2.26 / Math.max(Math.abs(dz), 1e-6));
        pivotPt.set(-dx * edge, DESK_Y, -dz * edge);
        trayRig.quaternion.setFromAxisAngle(tiltAxis.set(-dz, 0, dx), mag);
        trayRig.position.copy(pivotPt).sub(pivotPt.clone().applyQuaternion(trayRig.quaternion));
      }

      trayRig.updateMatrixWorld();
      curCamOff.set(0, 0.2, 0).applyMatrix4(trayRig.matrixWorld);
      trayRig.position.y += hopSpring.y;
      trayRig.quaternion.multiply(hopQ.setFromEuler(hopE.set(hopSpring.rx, 0, hopSpring.rz)));
      trayRig.updateMatrixWorld();
      invTrayMat.copy(trayRig.matrixWorld).invert();
      world.gravity.copy(baseGrav).applyQuaternion(invQ.copy(trayRig.quaternion).invert());

      curCamOff.y -= 0.2;
      curCamOff.multiplyScalar(0.85);
      camera.position.add(curCamOff).sub(prevCamOff);
      controls.target.add(curCamOff).sub(prevCamOff);
      prevCamOff.copy(curCamOff);
      camera.zoom = 1 / (1 + 0.6 * mag);
      camera.updateProjectionMatrix();

      if (!tiltSpring.wasTilted && mag > 0.28) {
        tiltSpring.wasTilted = true;
        for (const p of animals) p.face.setExpression("surprised", 1);
        audio.whoosh();
      }
      if (mag > 0.65) {
        for (const p of animals) {
          if (!p.body.grounded || pressState?.a === p || Math.random() > dt * 2) continue;
          addImpulse(p.body, randRange(-0.5, 0.5), randRange(2.5, 4), randRange(-0.5, 0.5));
          p.face.setExpression("surprised", 0.8);
        }
      }
      const speed = Math.hypot(tiltSpring.vx, tiltSpring.vz);
      if (tiltSpring.wasTilted && mag < 0.05 && speed > 1.2) {
        tiltSpring.wasTilted = false;
        world.shake(new THREE.Vector3(0, Math.min(5, speed * 1.6), 0));
        audio.whoosh();
        for (const p of animals) p.face.setExpression("happy", 0.8);
      } else if (tiltSpring.wasTilted && mag < 0.05 && speed < 0.3) {
        tiltSpring.wasTilted = false;
      }
    }

    function stepSpawnHold(dt: number) {
      if (!spawnHold) return;
      spawnHold.next -= dt;
      if (spawnHold.next > 0 || animals.length >= MAX_PETS) return;
      spawnHold.next = 0.09;
      const sx = THREE.MathUtils.clamp(spawnHold.x + randRange(-0.45, 0.45), -2.5, 2.5);
      const sz = THREE.MathUtils.clamp(spawnHold.z + randRange(-0.45, 0.45), -1.5, 1.5);
      const pet = spawnPet(
        SPECIES_LIST[Math.floor(Math.random() * SPECIES_LIST.length)],
        sx,
        sz,
        randRange(3.2, 4.2)
      );
      if (pet) {
        pet.face.setExpression("happy", 1);
        audio.pop();
      }
    }

    function stepPetting(pet: PetInstance, dt: number, now: number) {
      pet.pet = Math.max(0, pet.pet - dt * 0.35);
      pet.puff = Math.max(0, pet.puff - dt * 0.5);
      const activeHover = pet === hoveredPet && !pressState;
      if (!pet.petted && pet.pet > 0.35) {
        pet.petted = true;
        pet.face.setExpression("happy", 1);
      } else if (pet.petted && pet.pet < 0.12) {
        pet.petted = false;
      }
      if (pet.petted) {
        pet.face.setExpression("happy", 0.6);
        pet.face.setBlush(0.5 + 0.5 * Math.min(1, pet.pet));
        if (activeHover && pointerPt) leanToward(pet, pointerPt, 2.2 * Math.min(1, pet.pet), dt);
        if (pet.pet > 0.7 && now - pet.heartAt > 2200) {
          pet.heartAt = now;
          particles.burst(pet.head, { count: 3, kinds: ["heart"], speed: 1.4, size: 0.18 });
          if (pet.data.species === "chick") pet.puff = 1;
        }
        if (pet.data.species !== "cat" && activeHover && now - pet.chirpAt > randRange(700, 1400)) {
          pet.chirpAt = now;
          audio.chirp(pet.data.pitch);
        }
      }
      if (pet.data.species === "cat") {
        if (pet.petted && !pet.purr) pet.purr = audio.startPurr();
        pet.purr?.set(pet.petted ? Math.min(1, pet.pet) : 0);
        if (!pet.petted && pet.purr && pet.pet < 0.05) {
          pet.purr.stop();
          pet.purr = null;
        }
      }
    }

    const distXZ = (a: THREE.Vector3, b: THREE.Vector3) => Math.hypot(a.x - b.x, a.z - b.z);

    function stepSocial(dt: number, now: number) {
      for (const pet of animals) {
        const c = pet.body.center;
        let under = false;
        for (const other of animals) {
          if (other !== pet && other.body.center.y - c.y > 0.3 && distXZ(other.body.center, c) < 0.55) {
            under = true;
          }
        }
        if (under && (!pet.squished || now - pet.squishAt > 500)) {
          pet.squishAt = now;
          pet.face.setExpression("squint", 0.7);
          pet.face.setBlush(0.9);
        } else if (!under && pet.squished) {
          pet.face.setExpression("surprised", 0.4);
        }
        pet.squished = under;
        pet.calm =
          pet.body.grounded && pet.body.velocity.length() < 0.35 && pressState?.a !== pet && !under
            ? pet.calm + dt
            : 0;
        pet.cuddleCd -= dt;
        if (pet.calm > 2.5 && pet.cuddleCd <= 0) {
          let partner: PetInstance | null = null;
          let bestD = 1.05;
          for (const other of animals) {
            if (other === pet || other.calm < 1 || other.cuddleCd > 0) continue;
            const d = distXZ(other.body.center, c);
            if (d < bestD) {
              bestD = d;
              partner = other;
            }
          }
          if (partner) {
            const pair = [
              [pet, partner],
              [partner, pet],
            ] as [PetInstance, PetInstance][];
            for (const [a, b] of pair) {
              a.lean = b;
              a.leanUntil = now + 900;
              a.cuddleCd = randRange(12, 24);
              a.face.setExpression("happy", 1.8);
              a.face.setBlush(0.9);
              lookAtTarget(a, b.head, 1.8);
            }
            const midTarget = partner;
            setTimeout(
              () =>
                particles.burst(pet.head.clone().lerp(midTarget.head, 0.5), {
                  count: 2,
                  kinds: ["heart"],
                  speed: 1,
                  size: 0.2,
                }),
              350
            );
            audio.chirp(pet.data.pitch);
          }
        }
        if (pet.lean && now < pet.leanUntil) leanToward(pet, pet.lean.body.center, 3, dt);
        else pet.lean = null;
      }
    }

    // Main Render Loop
    let lastTs = performance.now();
    let elapsed = 0;

    renderer.setAnimationLoop(() => {
      if (isTabHidden) return;
      const now = performance.now();
      const dt = Math.min((now - lastTs) / 1000, 1 / 30);
      lastTs = now;
      elapsed += dt;

      impactBudget = Math.min(4, impactBudget + dt * 14);
      nightProgress += THREE.MathUtils.clamp(getTargetNight() - nightProgress, -dt / 2.2, dt / 2.2);
      room.setTime(nightProgress);
      props.setTime(nightProgress);
      props.update(dt);
      fuzzGlowUniform.value = THREE.MathUtils.lerp(0.35, 0.14, nightProgress);
      fuzzLenUniform.value = fuzzLenRef.current;

      stepTrayRig(dt);
      stepSpawnHold(dt);

      for (const pet of [...animals]) {
        const c = pet.body.center;
        if (
          ((Math.abs(c.x) > 3.3 || Math.abs(c.z) > 2.3) &&
            worldTmp.copy(c).applyMatrix4(trayRig.matrixWorld).y < 0.2) ||
          c.y < -2.5
        ) {
          recycleOrRemove(pet);
        }
      }

      if (pressState?.mode === "press" && now - pressState.t0 > 300) {
        pressState.mode = "squash";
        pressState.a.squashing = true;
        pressState.a.face.setExpression("squint");
        stretchVoice = null;
      }

      const sleepy = now - lastActiveMs > 25000;
      const breathAmp = prefersReducedMotion ? 0.008 : 0.03;
      for (const pet of animals) {
        const b = pet.body;
        b.stiffness = clampNum(stiffnessRef.current, 0.1, 0.45);
        pet.squash = THREE.MathUtils.damp(pet.squash, pet.squashing ? 1 : 0, pet.squashing ? 3 : 14, dt);
        if (pet.squashing) pet.face.setBlush(0.4 + 0.6 * pet.squash);
        const sy = (1 + breathAmp * Math.sin(elapsed * (sleepy ? 1.2 : 2.2) + pet.phase)) * (1 - 0.5 * pet.squash);
        const sxz = 1 / Math.sqrt(sy);
        const puffScale = 1 + 0.1 * pet.puff;
        b.restScale.set(sxz * puffScale, sy * puffScale, sxz * puffScale);

        pet.nextHop -= dt;
        if (pet.nextHop < 0) {
          pet.nextHop = randRange(4, 12);
          if (!prefersReducedMotion && !sleepy && b.grounded && pressState?.a !== pet) {
            addImpulse(b, randRange(-0.6, 0.6), randRange(2.5, 3.8), randRange(-0.6, 0.6));
            pet.face.setExpression("happy", 0.6);
          }
        }
        if (sleepy && Math.random() < dt * 0.3) pet.face.setExpression("sleepy", 4);
        stepPetting(pet, dt, now);
      }

      stepSocial(dt, now);
      world.step(dt);

      const tPost = performance.now();
      camLocal.copy(camera.position).applyMatrix4(invTrayMat);
      for (const pet of animals) {
        pet.skin.update();
        pet.comb.update(dt);
        const dragHead = pressState?.mode === "drag" && pressState.a !== pet ? pressState.a.head : null;
        pet.face.lookAt(dragHead ?? (tPost < pet.lookUntil ? pet.look : null) ?? pointerPt ?? camLocal);
        pet.face.update(pet.skin.anchorPos, pet.skin.anchorNormal, dt);
        const ap = pet.skin.anchorPos;
        pet.head.set((ap[0] + ap[3]) / 2, (ap[1] + ap[4]) / 2 + 0.32, (ap[2] + ap[5]) / 2);
        pet.stars.update(pet.head, elapsed, tPost < pet.dizzyUntil);
        if (sleepy) {
          pet.zTimer -= dt;
          if (pet.zTimer < 0) {
            pet.zTimer = randRange(1.2, 2.2);
            particles.zzz(pet.head);
          }
        }
      }

      particles.update(dt);
      controls.update(dt);
      renderer.render(scene, camera);
    });

    // Strict deterministic cleanup & GPU disposal on unmount
    return () => {
      spawnTimers.forEach((id) => clearTimeout(id));
      renderer.setAnimationLoop(null);
      resizeObserver.disconnect();
      themeObserver?.disconnect();
      document.removeEventListener("visibilitychange", onVisibilityChange);
      reducedMotionQuery?.removeEventListener?.("change", onMotionChange);
      renderer.domElement.removeEventListener("contextmenu", onContextMenu);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      renderer.domElement.removeEventListener("pointercancel", onPointerUp);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("keydown", onKeyDown);

      stretchVoice?.stop();
      for (const pet of animals) {
        pet.purr?.stop();
        pet.face.dispose();
        pet.stars.dispose();
      }
      particles.dispose();
      audio.dispose();
      controls.dispose();
      feltBaseMat.dispose();
      faceAtlas.dispose();
      Object.values(particleTex).forEach((t) => t.dispose());
      yarn.dispose();
      envTarget.dispose();
      roomEnv.dispose();
      pmrem.dispose();

      scene.traverse((obj) => {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry) mesh.geometry.dispose();
        if (mesh.material) {
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          mats.forEach((m) => {
            const std = m as THREE.MeshStandardMaterial;
            std.map?.dispose();
            std.normalMap?.dispose();
            std.roughnessMap?.dispose();
            m.dispose();
          });
        }
      });

      renderer.dispose();
      renderer.domElement.remove();
      shakeActionRef.current = null;
    };
  }, [petCount]);

  return (
    <div
      className={`relative w-full h-screen min-h-[600px] overflow-hidden select-none bg-[#121622] ${className}`}
    >
      <div ref={containerRef} className="absolute inset-0 w-full h-full" />

      {showHud ? (
        <div className="pointer-events-auto absolute bottom-5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2.5 rounded-full border border-white/15 bg-zinc-950/80 px-4 py-2 text-xs text-zinc-100 backdrop-blur-md shadow-2xl">
          <span className="font-serif italic text-sm tracking-tight text-amber-100">
            Atelier Tactile
          </span>
          <span className="h-3 w-px bg-white/15" />
          <span className="font-mono text-[10px] uppercase tracking-widest text-zinc-300">
            {liveCount} Felt
          </span>
          <span className="h-3 w-px bg-white/15" />
          <button
            type="button"
            onClick={() => setLocalTime((prev) => (prev === "night" ? "day" : "night"))}
            className="rounded-full bg-white/10 px-3 py-1 text-[11px] font-medium text-white transition-[background-color,transform] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-white/20 active:scale-[0.97]"
          >
            {localTime === "night" ? "Atelier Lamp" : "Pavilion Day"}
          </button>
          <button
            type="button"
            onClick={() => shakeActionRef.current?.()}
            className="rounded-full bg-[#c85d38] px-3 py-1 text-[11px] font-medium text-white transition-[background-color,transform] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-[#d96c45] active:scale-[0.97]"
          >
            Shake Tray
          </button>
        </div>
      ) : null}
    </div>
  );
}

export default ThreeDPetsTemplate;
