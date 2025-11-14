/******************************************************************************
 *  role.harvester.js — Energy collector for GA implementation
 *  ----------------------------------------------------------
 *  Harvester role for the Genetic Algorithm version:
 *    • Harvest from nearest active source when not full
 *    • Transfer to spawn/extensions/containers/storage when full
 *
 *  This role works in coordination with the GA-driven spawn decisions
 *  to optimize colony efficiency through evolutionary learning.
 ******************************************************************************/

module.exports = {
  run(creep) {

    // Phase 1: Harvest energy if not at full capacity
    if (creep.store.getFreeCapacity() > 0) {
      const src = creep.pos.findClosestByPath(FIND_SOURCES_ACTIVE);
      if (src && creep.harvest(src) === ERR_NOT_IN_RANGE) {
        creep.moveTo(src);
      }
      return;
    }

    // Phase 2: Transfer energy to structures that need it
    // Priority: spawn/extensions for creep production, then storage
    const target = creep.pos.findClosestByPath(FIND_STRUCTURES, {
      filter: s =>
        (
          ((s.structureType === STRUCTURE_SPAWN || s.structureType === STRUCTURE_EXTENSION) && s.my) ||
          s.structureType === STRUCTURE_CONTAINER ||
          s.structureType === STRUCTURE_STORAGE
        ) &&
        s.store.getFreeCapacity(RESOURCE_ENERGY) > 0
    });

    if (target) {
      if (creep.transfer(target, RESOURCE_ENERGY) === ERR_NOT_IN_RANGE) {
        creep.moveTo(target, { visualizePathStyle: { stroke: '#ffffff' } });
      }
    }
  }
};