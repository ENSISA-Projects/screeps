/******************************************************************************
 *  role.upgrader.js — Simple state-based upgrader (Random v2)
 *  ----------------------------------------------------------
 *  Upgraders toggle between two states using memory flags:
 *    • upgrading=false: Harvest energy from first source until full
 *    • upgrading=true:  Upgrade controller until energy depleted
 *
 *  This creates a simple harvest-upgrade cycle without complex logic.
 ******************************************************************************/

var roleUpgrader = {
  run: function (creep) {
    // Switch to harvest mode when energy depleted
    if (creep.memory.upgrading && creep.store[RESOURCE_ENERGY] == 0) {
      creep.memory.upgrading = false;
      creep.say("harvest");
    }
    
    // Switch to upgrade mode when at full capacity
    if (!creep.memory.upgrading && creep.store.getFreeCapacity() == 0) {
      creep.memory.upgrading = true;
      creep.say("upgrade");
    }

    if (creep.memory.upgrading) {
      // Upgrade the room controller
      if (creep.upgradeController(creep.room.controller) == ERR_NOT_IN_RANGE) {
        creep.moveTo(creep.room.controller, {
          visualizePathStyle: { stroke: "#ffffff" },
        });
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

module.exports = roleUpgrader;
