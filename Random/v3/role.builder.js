/******************************************************************************
 *  role.builder.js — construction and infrastructure manager
 *  ---------------------------------------------------------
 *  Builders handle all construction work in the room:
 *    • Withdraw energy from storage/containers/spawns when empty
 *    • Build construction sites (prioritized)
 *    • Create new construction sites for extensions when RCL >= 2
 *    • Plan and build road networks connecting sources, storage, and controller
 *  
 *  This role is crucial for advancing the colony's infrastructure.
 ******************************************************************************/

module.exports = {
  run(creep) {
    const room = creep.room;

    // Phase 1: Refill energy if empty
    // Prefer storage first, then fall back to any available energy structure
    if (creep.store[RESOURCE_ENERGY] === 0) {
      const source =
        room.storage && room.storage.store[RESOURCE_ENERGY] > 0
          ? room.storage
          : creep.pos.findClosestByPath(FIND_STRUCTURES, {
              filter: (s) =>
                (s.structureType === STRUCTURE_CONTAINER ||
                  s.structureType === STRUCTURE_STORAGE ||
                  ((s.structureType === STRUCTURE_SPAWN ||
                    s.structureType === STRUCTURE_EXTENSION) &&
                    s.my)) &&
                s.store[RESOURCE_ENERGY] > 0,
            });

      if (source) {
        if (creep.withdraw(source, RESOURCE_ENERGY) === ERR_NOT_IN_RANGE) {
          creep.moveTo(source);
        }
      }
      return;
    }

    // Phase 2: Check for existing construction sites and extensions
    const sites = room.find(FIND_CONSTRUCTION_SITES);
    const extensions = room.find(FIND_MY_STRUCTURES, {
      filter: (s) => s.structureType === STRUCTURE_EXTENSION,
    });

    // Automatically plan extension construction sites if RCL >= 2
    // We aim for 2 extensions near the controller
    if (room.controller.level >= 2) {
      const extSites = sites.filter(
        (s) => s.structureType === STRUCTURE_EXTENSION
      );
      if (extensions.length + extSites.length < 2) {
        const terrain = room.getTerrain();
        const targetPos = room.controller.pos;

        // Search in a 7x7 grid around the controller for valid placement
        for (let dx = -3; dx <= 3; dx++) {
          for (let dy = -3; dy <= 3; dy++) {
            const x = targetPos.x + dx;
            const y = targetPos.y + dy;

            // Valid spot: plain terrain, no existing structures or sites
            if (
              terrain.get(x, y) === 0 &&
              room.lookForAt(LOOK_CONSTRUCTION_SITES, x, y).length === 0 &&
              room.lookForAt(LOOK_STRUCTURES, x, y).length === 0
            ) {
              if (creep.pos.isNearTo(x, y)) {
                room.createConstructionSite(x, y, STRUCTURE_EXTENSION);
              } else {
                creep.moveTo(x, y);
              }
              return;
            }
          }
        }
      }
    }

    // Phase 3: Build existing construction sites
    if (sites.length > 0) {
      const site = creep.pos.findClosestByPath(sites);
      if (site) {
        if (creep.build(site) === ERR_NOT_IN_RANGE) {
          creep.moveTo(site);
        }
        return;
      }
    }

    // Phase 4: Plan road infrastructure if no construction sites exist
    // Roads improve movement efficiency and reduce energy costs
    const sources = room.find(FIND_SOURCES);
    const storageTargets = room.find(FIND_MY_STRUCTURES, {
      filter: (s) =>
        s.structureType === STRUCTURE_STORAGE ||
        s.structureType === STRUCTURE_SPAWN ||
        s.structureType === STRUCTURE_CONTAINER,
    });

    // Helper: Safely create road construction sites
    // Avoids placing roads on critical structures (controller, spawn)
    function tryBuildRoad(room, x, y) {
      // Never place on the room controller
      if (
        room.controller &&
        room.controller.pos.x === x &&
        room.controller.pos.y === y
      )
        return;

      // Never place on spawn structures
      if (
        room
          .lookForAt(LOOK_STRUCTURES, x, y)
          .some((s) => s.structureType === STRUCTURE_SPAWN)
      )
        return;

      // Skip if a road already exists or is queued for construction
      if (
        room
          .lookForAt(LOOK_STRUCTURES, x, y)
          .some((s) => s.structureType === STRUCTURE_ROAD) ||
        room.lookForAt(LOOK_CONSTRUCTION_SITES, x, y).length > 0
      )
        return;

      room.createConstructionSite(x, y, STRUCTURE_ROAD);
    }

    // Plan roads from each energy source to all storage/spawn targets
    // This creates an efficient energy transportation network
    for (const src of sources) {
      for (const target of storageTargets) {
        const path = room.findPath(src.pos, target.pos, { ignoreCreeps: true });
        for (const pos of path) {
          tryBuildRoad(room, pos.x, pos.y);
        }
      }
    }

    // Plan roads from storage targets to the room controller
    // Enables efficient upgrader movement
    for (const target of storageTargets) {
      const path = room.findPath(target.pos, room.controller.pos, {
        ignoreCreeps: true,
      });
      for (const pos of path) {
        tryBuildRoad(room, pos.x, pos.y);
      }
    }

    // Phase 5: Idle at controller if nothing to do
    // TODO: Could implement suicide() to free up population cap
    creep.moveTo(room.controller);
  },
};
