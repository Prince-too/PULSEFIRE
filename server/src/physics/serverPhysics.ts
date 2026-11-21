import { MapDef, MapObstacle, MAP_REGISTRY, MapId } from '../../../shared/src/maps';
import { PlayerState } from '../schema/PlayerState';

export interface Ray {
  origin: { x: number; y: number; z: number };
  direction: { x: number; y: number; z: number }; // normalized
  maxDistance: number;
}

export interface RayHit {
  point: { x: number; y: number; z: number };
  distance: number;
  normal?: { x: number; y: number; z: number };
}

export interface PlayerHitResult {
  hit: boolean;
  player?: PlayerState;
  distance: number;
  isHeadshot: boolean;
  hitPoint?: { x: number; y: number; z: number };
}

// Bounding box for obstacles
function rayIntersectAABB(
  ray: Ray,
  min: { x: number; y: number; z: number },
  max: { x: number; y: number; z: number }
): { hit: boolean; distance: number; normal: { x: number; y: number; z: number } } | null {
  let tmin = (min.x - ray.origin.x) / (ray.direction.x || 1e-8);
  let tmax = (max.x - ray.origin.x) / (ray.direction.x || 1e-8);
  let normal = { x: -Math.sign(ray.direction.x), y: 0, z: 0 };

  if (tmin > tmax) {
    [tmin, tmax] = [tmax, tmin];
    normal = { x: Math.sign(ray.direction.x), y: 0, z: 0 };
  }

  let tymin = (min.y - ray.origin.y) / (ray.direction.y || 1e-8);
  let tymax = (max.y - ray.origin.y) / (ray.direction.y || 1e-8);
  let ynormal = { x: 0, y: -Math.sign(ray.direction.y), z: 0 };

  if (tymin > tymax) {
    [tymin, tymax] = [tymax, tymin];
    ynormal = { x: 0, y: Math.sign(ray.direction.y), z: 0 };
  }

  if (tmin > tymax || tymin > tmax) return null;

  if (tymin > tmin) {
    tmin = tymin;
    normal = ynormal;
  }
  if (tymax < tmax) tmax = tymax;

  let tzmin = (min.z - ray.origin.z) / (ray.direction.z || 1e-8);
  let tzmax = (max.z - ray.origin.z) / (ray.direction.z || 1e-8);
  let znormal = { x: 0, y: 0, z: -Math.sign(ray.direction.z) };

  if (tzmin > tzmax) {
    [tzmin, tzmax] = [tzmax, tzmin];
    znormal = { x: 0, y: 0, z: Math.sign(ray.direction.z) };
  }

  if (tmin > tzmax || tzmin > tmax) return null;

  if (tzmin > tmin) {
    tmin = tzmin;
    normal = znormal;
  }

  if (tmin < 0) {
    tmin = tmax;
    if (tmin < 0) return null;
  }

  if (tmin > ray.maxDistance) return null;

  return { hit: true, distance: tmin, normal };
}

// Ray vs cylinder/capsule for player hitbox
function rayIntersectPlayer(
  ray: Ray,
  player: PlayerState
): { hit: boolean; distance: number; isHeadshot: boolean; point: { x: number; y: number; z: number } } | null {
  const radius = 0.55; // player radius in meters
  const totalHeight = 1.85; // standing player height
  const headHeightStart = 1.35; // y offset from player ground base

  const px = player.x;
  const py = player.y; // player base
  const pz = player.z;

  // Approximate cylinder test in XZ
  const dx = ray.origin.x - px;
  const dz = ray.origin.z - pz;

  const a = ray.direction.x * ray.direction.x + ray.direction.z * ray.direction.z;
  const b = 2 * (dx * ray.direction.x + dz * ray.direction.z);
  const c = dx * dx + dz * dz - radius * radius;

  const discriminant = b * b - 4 * a * c;
  if (discriminant < 0) return null;

  const sqrtDisc = Math.sqrt(discriminant);
  const t1 = (-b - sqrtDisc) / (2 * a);
  const t2 = (-b + sqrtDisc) / (2 * a);

  let t = t1 > 0 ? t1 : t2;
  if (t < 0 || t > ray.maxDistance) return null;

  // Check hit point Y
  const hitY = ray.origin.y + ray.direction.y * t;
  if (hitY < py - 0.2 || hitY > py + totalHeight + 0.1) {
    return null;
  }

  const isHeadshot = hitY >= (py + headHeightStart);

  return {
    hit: true,
    distance: t,
    isHeadshot,
    point: {
      x: ray.origin.x + ray.direction.x * t,
      y: hitY,
      z: ray.origin.z + ray.direction.z * t,
    },
  };
}

export class ServerPhysics {
  private mapDef: MapDef;

  constructor(mapId: MapId) {
    this.mapDef = MAP_REGISTRY[mapId] || MAP_REGISTRY[MapId.NEON_FACTORY];
  }

  public setMap(mapId: MapId) {
    this.mapDef = MAP_REGISTRY[mapId] || MAP_REGISTRY[MapId.NEON_FACTORY];
  }

  // Check line of sight against static obstacles & arena floor
  public checkObstacleCollision(ray: Ray): RayHit | null {
    let closestHit: RayHit | null = null;
    let minDistance = ray.maxDistance;

    // Floor collision if ray pointing downward
    if (ray.direction.y < -1e-5 && ray.origin.y > 0) {
      const t = (0 - ray.origin.y) / ray.direction.y;
      if (t >= 0 && t < minDistance) {
        const hitX = ray.origin.x + ray.direction.x * t;
        const hitZ = ray.origin.z + ray.direction.z * t;
        const [w, d] = this.mapDef.groundSize;
        if (Math.abs(hitX) <= w / 2 && Math.abs(hitZ) <= d / 2) {
          minDistance = t;
          closestHit = {
            point: { x: hitX, y: 0, z: hitZ },
            distance: t,
            normal: { x: 0, y: 1, z: 0 },
          };
        }
      }
    }

    // Obstacle bounding boxes
    for (const obs of this.mapDef.obstacles) {
      const min = {
        x: obs.x - obs.sizeX / 2,
        y: obs.y - obs.sizeY / 2,
        z: obs.z - obs.sizeZ / 2,
      };
      const max = {
        x: obs.x + obs.sizeX / 2,
        y: obs.y + obs.sizeY / 2,
        z: obs.z + obs.sizeZ / 2,
      };

      const result = rayIntersectAABB(ray, min, max);
      if (result && result.distance < minDistance) {
        minDistance = result.distance;
        closestHit = {
          point: {
            x: ray.origin.x + ray.direction.x * result.distance,
            y: ray.origin.y + ray.direction.y * result.distance,
            z: ray.origin.z + ray.direction.z * result.distance,
          },
          distance: result.distance,
          normal: result.normal,
        };
      }
    }

    return closestHit;
  }

  // Authoritative hitscan verification against active players
  public testHitscan(
    shooterId: string,
    shooterTeam: string,
    ray: Ray,
    players: Map<string, PlayerState>,
    friendlyFire: boolean
  ): PlayerHitResult {
    // First find closest obstacle blocking the shot
    const obstacleHit = this.checkObstacleCollision(ray);
    const maxAllowedDist = obstacleHit ? obstacleHit.distance : ray.maxDistance;

    let closestPlayer: PlayerState | null = null;
    let closestDist = maxAllowedDist;
    let closestHeadshot = false;
    let closestPoint: { x: number; y: number; z: number } | undefined;

    players.forEach((player, id) => {
      if (id === shooterId || player.isDead) return;
      if (!friendlyFire && shooterTeam !== 'none' && player.team === shooterTeam) return;

      const hit = rayIntersectPlayer(ray, player);
      if (hit && hit.distance < closestDist) {
        closestDist = hit.distance;
        closestPlayer = player;
        closestHeadshot = hit.isHeadshot;
        closestPoint = hit.point;
      }
    });

    if (closestPlayer) {
      return {
        hit: true,
        player: closestPlayer,
        distance: closestDist,
        isHeadshot: closestHeadshot,
        hitPoint: closestPoint,
      };
    }

    return {
      hit: false,
      distance: maxAllowedDist,
      isHeadshot: false,
    };
  }

  // Clamps player movement within map bounds
  public clampPosition(pos: { x: number; y: number; z: number }): { x: number; y: number; z: number } {
    const [halfW, halfD] = [this.mapDef.groundSize[0] / 2 - 1, this.mapDef.groundSize[1] / 2 - 1];
    return {
      x: Math.max(-halfW, Math.min(halfW, pos.x)),
      y: Math.max(0, pos.y),
      z: Math.max(-halfD, Math.min(halfD, pos.z)),
    };
  }

  // Resolves player collision with solid static map obstacles
  public resolveObstacleCollision(pos: { x: number; y: number; z: number }, radius = 0.45): { x: number; y: number; z: number } {
    const res = { x: pos.x, y: pos.y, z: pos.z };

    for (const obs of this.mapDef.obstacles) {
      const halfX = obs.sizeX / 2 + radius;
      const halfZ = obs.sizeZ / 2 + radius;
      const minY = obs.y - obs.sizeY / 2;
      const maxY = obs.y + obs.sizeY / 2;

      // Check vertical overlap
      if (pos.y < minY - 0.2 || pos.y > maxY + 1.8) continue;

      const dx = res.x - obs.x;
      const dz = res.z - obs.z;

      if (Math.abs(dx) < halfX && Math.abs(dz) < halfZ) {
        // Penetration depth along both axes
        const penX = halfX - Math.abs(dx);
        const penZ = halfZ - Math.abs(dz);

        // Resolve along shallowest penetration axis
        if (penX < penZ) {
          res.x = obs.x + (dx >= 0 ? 1 : -1) * halfX;
        } else {
          res.z = obs.z + (dz >= 0 ? 1 : -1) * halfZ;
        }
      }
    }

    return res;
  }

  // Check if position steps on a jump pad
  public checkJumpPads(pos: { x: number; y: number; z: number }): { x: number; y: number; z: number } | null {
    for (const pad of this.mapDef.jumpPads) {
      const distSq = (pos.x - pad.x) ** 2 + (pos.z - pad.z) ** 2;
      if (distSq < pad.radius ** 2 && Math.abs(pos.y - pad.y) < 1.5) {
        return pad.boostVelocity;
      }
    }
    return null;
  }
}
