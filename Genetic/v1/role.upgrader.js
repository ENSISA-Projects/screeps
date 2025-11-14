/******************************************************************************
 *  role.upgrader.js — Controller upgrader for GA implementation
 *  -------------------------------------------------------------
 *  Upgrader role for the Genetic Algorithm version:
 *    • Withdraw energy from spawn/extensions/containers/storage when empty
 *    • Continuously upgrade the controller until energy depleted
 *
 *  Works with the GA-evolved spawn policies to balance upgraders with
 *  harvesters for optimal controller level progression.
 ******************************************************************************/

module.exports = {
  run(creep) {
    // Phase 1: Refill energy if empty
    if (creep.store[RESOURCE_ENERGY] === 0) {
      const source = creep.pos.findClosestByPath(FIND_STRUCTURES, {
        filter: (s) =>
          (((s.structureType === STRUCTURE_SPAWN ||
            s.structureType === STRUCTURE_EXTENSION) &&
            s.my) ||
            s.structureType === STRUCTURE_CONTAINER ||
            s.structureType === STRUCTURE_STORAGE) &&
          s.store[RESOURCE_ENERGY] > 0,
      });

      if (source) {
        if (creep.withdraw(source, RESOURCE_ENERGY) === ERR_NOT_IN_RANGE) {
          creep.moveTo(source, { visualizePathStyle: { stroke: "#ffaa00" } });
        }
      }
      return;
    }

    // Phase 2: Upgrade the controller
    const ctrl = creep.room.controller;
    if (ctrl && creep.upgradeController(ctrl) === ERR_NOT_IN_RANGE) {
      creep.moveTo(ctrl, { visualizePathStyle: { stroke: "#ffffff" } });
    }
  },
};
