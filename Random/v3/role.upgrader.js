/******************************************************************************
 *  role.upgrader.js — controller level advancement specialist
 *  -----------------------------------------------------------
 *  Upgraders are dedicated to increasing the Room Controller Level (RCL):
 *    • Withdraw energy from spawns/extensions/containers/storage when empty
 *    • Continuously upgrade the room controller to advance RCL
 *  
 *  Higher RCL unlocks new structures and capabilities, making this role
 *  essential for long-term colony progression.
 ******************************************************************************/

module.exports = {
  run(creep) {
    // Phase 1: Refill energy if empty
    // Withdraw from any structure with available energy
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

    // Phase 2: Upgrade the room controller
    // This is the primary and sole purpose of upgraders
    const ctrl = creep.room.controller;
    if (ctrl && creep.upgradeController(ctrl) === ERR_NOT_IN_RANGE) {
      creep.moveTo(ctrl, { visualizePathStyle: { stroke: "#ffffff" } });
    }
  },
};
