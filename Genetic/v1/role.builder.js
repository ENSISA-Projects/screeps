/******************************************************************************
 *  role.builder.js — Construction worker for GA implementation (unused)
 *  --------------------------------------------------------------------
 *  Builder role that toggles between harvest and build states.
 *  
 *  Note: This file exists in the Genetic v1 directory but is NOT used by
 *  the GA implementation, which only spawns harvesters and upgraders.
 *  
 *  Functionality (if enabled):
 *    • building=false: Harvest energy from first source until full
 *    • building=true:  Build construction sites until energy depleted
 ******************************************************************************/

var roleBuilder = {
  run: function (creep) {
    // Switch to harvest mode when energy depleted
    if (creep.memory.building && creep.store[RESOURCE_ENERGY] == 0) {
      creep.memory.building = false;
      creep.say("🔄 harvest");
    }
    
    // Switch to build mode when at full capacity
    if (!creep.memory.building && creep.store.getFreeCapacity() == 0) {
      creep.memory.building = true;
      creep.say("🚧 build");
    }

    if (creep.memory.building) {
      // Build the first available construction site
      var targets = creep.room.find(FIND_CONSTRUCTION_SITES);
      if (targets.length) {
        if (creep.build(targets[0]) == ERR_NOT_IN_RANGE) {
          creep.moveTo(targets[0], {
            visualizePathStyle: { stroke: "#ffffff" },
          });
        }
      }
    } else {
      // Harvest from the first available source
      var sources = creep.room.find(FIND_SOURCES);
      if (creep.harvest(sources[0]) == ERR_NOT_IN_RANGE) {
        creep.moveTo(sources[0], { visualizePathStyle: { stroke: "#ffaa00" } });
      }
    }
  },
};

module.exports = roleBuilder;
