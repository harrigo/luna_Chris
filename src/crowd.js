// =====================================================================================================================
//  crowd.js - stops a crowd acting like one creature (v3.229). Runs on every non-boss enemy on every level, after its
//  own brain has moved it, on top of the older PERSONALITY (own walking pace + dawdles) and own-spot homing.
//
//  ELBOW ROOM   two enemies never stand inside each other: if they overlap they're eased apart along the ground
//               (and up/down if they're both flying), so a pack spreads into a line instead of one stacked sprite.
//  OWN TEMPO    every enemy's attack timers (any ...cd / ...Cd it has, including inside its state object) run at its
//               own speed, 0.75-1.3x, so a group that spawned together drifts out of step: no firing in unison.
//  FIRST MOVE   the first time a timer turns up on an enemy it's shuffled (0.45-1.6x), so a pack that arrives
//               together doesn't throw its first shots, hops or charges on the same frame.
//
//  Enemies opt out with e.noCrowd (or ENEMY[kind].noCrowd): things pinned in place, or whose bumping IS the game.
// =====================================================================================================================
const CROWD_SKIP = new Set(['iceblock', 'lturret', 'dangler', 'rindtick', 'gnawer', 'grub']);   // pinned / ring-bound / curling stones
const CROWD_KEEP = new Set(['flashCd', 'stompCd']);                                             // not attack timers: leave alone
const CROWD_CD = /[cC]d$/;

const CrowdMixin = {
  crowdStep(e, dt) {
    if (e.type === 'boss' || e.noCrowd || e.hp <= 0 || CROWD_SKIP.has(e.kind) || (ENEMY[e.kind] && ENEMY[e.kind].noCrowd)) return;
    const C = e.crowd || (e.crowd = { tempo: rnd(0.75, 1.3), seen: new Set(), refs: [], scan: 0, side: Math.random() < 0.5 ? -1 : 1 });
    // ---- own tempo: find its timers now and then (brains make some of them lazily), then nudge them each frame
    if ((C.scan -= dt) <= 0) {
      C.scan = 0.5; C.refs.length = 0;
      const look = (o, depth) => {
        for (const k in o) {
          const v = o[k];
          if (typeof v === 'number') { if (CROWD_CD.test(k) && !CROWD_KEEP.has(k)) { C.refs.push([o, k]); const id = depth + k; if (!C.seen.has(id)) { C.seen.add(id); if (v > 0) o[k] = v * rnd(0.45, 1.6); } } }
          else if (depth === '' && v && typeof v === 'object' && v.constructor === Object && k !== 'crowd') look(v, k + '.');
        }
      };
      look(e, '');
    }
    const extra = (C.tempo - 1) * dt;
    for (const [o, k] of C.refs) if (o[k] > 0) o[k] -= extra;
    // ---- elbow room
    if (e.grabbed || e.carry || e.st === 'grab' || e.state === 'grab') return;
    for (const o of this.enemies) {
      if (o === e || o.type === 'boss' || o.hp <= 0 || o.noCrowd || CROWD_SKIP.has(o.kind)) continue;
      const need = Math.max(22, (e.r + o.r) * 0.85), dpx = angDiff(e.theta, o.theta) * R;
      if (Math.abs(dpx) >= need) continue;
      const dh = (e.h || 0) - (o.h || 0), tall = ((e.ch || 0) + (o.ch || 0)) * 0.5 + 14;
      if (Math.abs(dh) >= tall) continue;
      const push = (need - Math.abs(dpx)) * Math.min(1, dt * 10) * 0.5, s = Math.sign(dpx) || C.side;
      e.theta = wrap(e.theta + s * push / R);
      if (e.h > 24 && o.h > 24) e.h += (Math.sign(dh) || C.side) * push * 0.6;          // two flyers: one drifts up, one down
    }
  },
};
