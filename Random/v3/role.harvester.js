/******************************************************************************
 *  role.harvester.js — energy collector and distributor
 *  ----------------------------------------------------
 *  Harvesters form the economic backbone of the colony:
 *    • When not full, they mine energy from the nearest active source
 *    • When full, they transfer energy to spawn/extensions/containers/storage
 *  
 *  This ensures spawns always have energy to create new creeps, and other
 *  creeps have energy stores to draw from.
 ******************************************************************************/

module.exports = {
  run(creep) {
    // Phase 1: Collect energy if not at full capacity
    if (creep.store.getFreeCapacity() > 0) {
      const src = creep.pos.findClosestByPath(FIND_SOURCES_ACTIVE);
      if (src && creep.harvest(src) === ERR_NOT_IN_RANGE) {
        creep.moveTo(src);
      }
      return;
    }

    // Phase 2: Deposit energy to structures that need it
    // Priority: spawn/extensions first (for creep production), then containers/storage
    const target = creep.pos.findClosestByPath(FIND_STRUCTURES, {
      filter: (s) =>
        (((s.structureType === STRUCTURE_SPAWN ||
          s.structureType === STRUCTURE_EXTENSION) &&
          s.my) ||
          s.structureType === STRUCTURE_CONTAINER ||
          s.structureType === STRUCTURE_STORAGE) &&
        s.store.getFreeCapacity(RESOURCE_ENERGY) > 0,
    });

    if (target) {
      if (creep.transfer(target, RESOURCE_ENERGY) === ERR_NOT_IN_RANGE) {
        creep.moveTo(target, { visualizePathStyle: { stroke: "#ffffff" } });
      }
    }
  },
};
