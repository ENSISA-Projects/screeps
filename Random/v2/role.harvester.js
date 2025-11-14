/******************************************************************************
 *  role.harvester.js — Simple energy collector and distributor (Random v2)
 *  -----------------------------------------------------------------------
 *  Basic harvester implementation:
 *    • Collect energy from first available source when not full
 *    • Transfer to spawn/extensions/towers when at capacity
 *
 *  This simple logic ensures spawns always have energy for creep production.
 ******************************************************************************/

var roleHarvester = {
  run: function (creep) {
    // Phase 1: Collect energy if not at full capacity
    if (creep.store.getFreeCapacity() > 0) {
      var sources = creep.room.find(FIND_SOURCES);
      if (creep.harvest(sources[0]) == ERR_NOT_IN_RANGE) {
        creep.moveTo(sources[0], { visualizePathStyle: { stroke: "#ffaa00" } });
      }
    } else {
      // Phase 2: Deposit energy to structures that need it
      var targets = creep.room.find(FIND_STRUCTURES, {
        filter: (structure) => {
          return (
            (structure.structureType == STRUCTURE_EXTENSION ||
              structure.structureType == STRUCTURE_SPAWN ||
              structure.structureType == STRUCTURE_TOWER) &&
            structure.store.getFreeCapacity(RESOURCE_ENERGY) > 0
          );
        },
      });
      if (targets.length > 0) {
        if (creep.transfer(targets[0], RESOURCE_ENERGY) == ERR_NOT_IN_RANGE) {
          creep.moveTo(targets[0], {
            visualizePathStyle: { stroke: "#ffffff" },
          });
        }
      }
    }
  },
};

module.exports = roleHarvester;
