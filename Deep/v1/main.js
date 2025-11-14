/******************************************************************************
 *  main.js — Main game loop for Deep Q-Learning implementation
 *  ------------------------------------------------------------
 *  This script runs in the Screeps game and manages creeps that are
 *  controlled by the external Python DQN agent through API calls.
 *
 *  Responsibilities:
 *    • Track controller level in Memory.dqn_ctrl_level
 *    • Track living creep count in Memory.dqn_creep_count
 *    • Remove damaged creeps that can't work
 *    • Execute creep AI logic (harvest/transfer/upgrade actions)
 *
 *  The Python DQN agent reads these Memory values and makes spawn decisions.
 ******************************************************************************/

const creepAI = require("creep");

module.exports.loop = function () {
  // Store controller level for the Python DQN agent to read
  const room = Object.values(Game.rooms).find(
    (r) => r.controller && r.controller.my
  );
  if (room) {
    Memory.dqn_ctrl_level = room.controller.level;
  }

  // Count living (non-spawning) creeps for the Python agent
  const alive = _.filter(Game.creeps, (c) => !c.spawning);
  Memory.dqn_creep_count = alive.length;
  console.log(Memory.dqn_creep_count);

  // Execute creep logic and remove damaged creeps
  for (const name in Game.creeps) {
    const creep = Game.creeps[name];
    const room = Object.values(Game.rooms).find(
      (r) => r.controller && r.controller.my
    );

    // Remove creeps that lost critical body parts
    if (
      !creep.getActiveBodyparts(WORK) ||
      !creep.getActiveBodyparts(CARRY) ||
      !creep.getActiveBodyparts(MOVE)
    ) {
      creep.suicide();
      continue;
    }

    // Run the Q-learning creep AI
    creepAI.run(creep);
  }
};
