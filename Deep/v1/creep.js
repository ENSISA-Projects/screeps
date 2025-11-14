/******************************************************************************
 *  creep.js — Episodic Q-learning for harvester and upgrader roles (Deep v1)
 *  --------------------------------------------------------------------------
 *  This module implements Q-learning at the individual creep level, designed
 *  to work with the Deep Q-Learning (DQN) environment. Each creep learns
 *  its own policy through episodic updates.
 *
 *  Supported roles & action sets:
 *    • Harvester: ["HARVEST", "TRANSFER"]
 *    • Upgrader:  ["WITHDRAW", "UPGRADE"]
 *
 *  State representation (4-bit):
 *    [hasEnergy, canWork, nearSource, nearTarget]
 *
 *  Learning process:
 *    1. Creeps select actions using ε-greedy policy
 *    2. Execute actions and compute rewards
 *    3. Store state transitions in episode buffer
 *    4. After EPISODE_LENGTH steps, perform batch Q-learning update
 *    5. Decay epsilon for less exploration over time
 ******************************************************************************/

const brainLogic = require("creep.brain");

const HARVESTER_ACTIONS = ["HARVEST", "TRANSFER"];
const UPGRADER_ACTIONS = ["WITHDRAW", "UPGRADE"];
const EPISODE_LENGTH = 10; // Number of steps per learning episode

// Helper: Find the nearest active energy source
function findSource(creep) {
  return creep.pos.findClosestByPath(FIND_SOURCES_ACTIVE);
}

// Helper: Find structure to deposit energy (spawns, extensions, containers, storage)
function findDepositTarget(creep) {
  return creep.pos.findClosestByPath(FIND_STRUCTURES, {
    filter: (s) =>
      (((s.structureType === STRUCTURE_SPAWN ||
        s.structureType === STRUCTURE_EXTENSION) &&
        s.my) ||
        s.structureType === STRUCTURE_CONTAINER ||
        s.structureType === STRUCTURE_STORAGE) &&
      s.store.getFreeCapacity(RESOURCE_ENERGY) > 0,
  });
}

// Helper: Find structure to withdraw energy from
function findWithdrawSource(creep) {
  return creep.pos.findClosestByPath(FIND_STRUCTURES, {
    filter: (s) =>
      (((s.structureType === STRUCTURE_SPAWN ||
        s.structureType === STRUCTURE_EXTENSION) &&
        s.my) ||
        s.structureType === STRUCTURE_CONTAINER ||
        s.structureType === STRUCTURE_STORAGE) &&
      s.store.getUsedCapacity(RESOURCE_ENERGY) > 0,
  });
}

// Helper: Get the room controller
function findController(creep) {
  return creep.room.controller;
}

// Reward shaping: Context-sensitive rewards based on action success
function computeReward(creep, action, did, prevState, currentState) {
  let reward = did ? 1 : -1; // Base reward for action success/failure

  if (action === "HARVEST") {
    // Bonus for successfully harvesting energy
    const prevEnergy = parseInt(prevState.charAt(0));
    const currEnergy = parseInt(currentState.charAt(0));
    if (currEnergy > prevEnergy) reward += 1;

    // Penalty for trying to harvest when already full
    if (prevEnergy === 1 && action === "HARVEST") reward -= 2;
  } else if (action === "TRANSFER") {
    // Bonus for successful energy transfer
    const prevEnergy = parseInt(prevState.charAt(0));
    const currEnergy = parseInt(currentState.charAt(0));
    if (prevEnergy === 1 && currEnergy === 0) reward += 2;

    // Penalty for trying to transfer when empty
    if (prevEnergy === 0 && action === "TRANSFER") reward -= 2;
  } else if (action === "WITHDRAW") {
    // Bonus for successfully withdrawing energy
    const prevEnergy = parseInt(prevState.charAt(0));
    const currEnergy = parseInt(currentState.charAt(0));
    if (prevEnergy === 0 && currEnergy === 1) reward += 2;

    // Penalty for trying to withdraw when already full
    if (prevEnergy === 1 && action === "WITHDRAW") reward -= 2;
  } else if (action === "UPGRADE") {
    // Bonus for successfully upgrading controller
    if (did) reward += 1;

    // Penalty for trying to upgrade without energy
    const energy = parseInt(currentState.charAt(0));
    if (energy === 0 && action === "UPGRADE") reward -= 2;
  }

  return reward;
}

// State encoder: Convert creep context into 4-bit binary string
function creepState(creep) {
  const hasEnergy = creep.store.getUsedCapacity(RESOURCE_ENERGY) > 0 ? 1 : 0;
  const canWork = creep.getActiveBodyparts(WORK) > 0 ? 1 : 0;
  const nearSource = creep.pos.findInRange(FIND_SOURCES, 3).length > 0 ? 1 : 0;

  let nearTarget = 0;
  if (creep.memory.role === "harvester") {
    const target = findDepositTarget(creep);
    nearTarget = target && creep.pos.getRangeTo(target) <= 3 ? 1 : 0;
  } else if (creep.memory.role === "upgrader") {
    const ctrl = creep.room.controller;
    nearTarget = ctrl && creep.pos.getRangeTo(ctrl) <= 3 ? 1 : 0;
  }

  return `${hasEnergy}${canWork}${nearSource}${nearTarget}`;
}

// Main creep execution logic
module.exports.run = function (creep) {
  const role = creep.memory.role;
  const actions = role === "harvester" ? HARVESTER_ACTIONS : UPGRADER_ACTIONS;

  // Initialize brain (Q-table) if not present
  if (!creep.memory.brain) {
    creep.memory.brain = {
      q: {},              // Q-table: state-action pairs → values
      alpha: 0.2,         // Learning rate
      gamma: 0.9,         // Discount factor
      epsilon: 0.5,       // Exploration rate
      minEpsilon: 0.1,    // Minimum exploration
      epsilonDecay: 0.999 // Epsilon decay rate
    };
  }

  // Initialize episode buffer if not present
  if (!creep.memory.episode) {
    creep.memory.episode = {
      states: [],
      actions: [],
      rewards: [],
      step: 0,
    };
  }

  // Encode current and previous states
  const currentState = creepState(creep);
  const prevState = creep.memory.prevState || currentState;
  creep.memory.prevState = currentState;

  // Check if current action is complete
  const freeCap = creep.store.getFreeCapacity(RESOURCE_ENERGY);
  const usedEnergy = creep.store.getUsedCapacity(RESOURCE_ENERGY);
  let doneHarvest = false,
    doneTransfer = false;
  let doneWithdraw = false,
    doneUpgrade = false;
  if (actions.includes("HARVEST")) doneHarvest = freeCap === 0;
  if (actions.includes("TRANSFER")) doneTransfer = usedEnergy === 0;
  if (actions.includes("WITHDRAW")) doneWithdraw = usedEnergy > 0;
  if (actions.includes("UPGRADE")) doneUpgrade = usedEnergy === 0;

  // Select or maintain current action
  let action = creep.memory.currentAction;
  const isDone =
    (action === "HARVEST" && doneHarvest) ||
    (action === "TRANSFER" && doneTransfer) ||
    (action === "WITHDRAW" && doneWithdraw) ||
    (action === "UPGRADE" && doneUpgrade);

  // Choose new action if current one is done or not set
  if (!action || isDone) {
    creep.memory.episode.states[creep.memory.episode.step] = currentState;

    action = brainLogic.act(currentState, actions, creep.memory.brain);
    creep.memory.currentAction = action;

    if (creep.memory.lastAction && isDone) {
      recordReward(creep, creep.memory.lastAction, finalReward);
    }

    creep.memory.lastAction = action;
  }

  // Execute the selected action
  let did = false;
  if (action === "HARVEST") {
    if (freeCap > 0 && creep.getActiveBodyparts(WORK) > 0) {
      const src = findSource(creep);
      if (src) {
        const code = creep.harvest(src);
        if (code === OK) did = true;
        else if (code === ERR_NOT_IN_RANGE)
          creep.moveTo(src, { visualizePathStyle: { stroke: "#ffaa00" } });
      }
    }
  } else if (action === "TRANSFER") {
    if (usedEnergy > 0 && creep.getActiveBodyparts(CARRY) > 0) {
      const tgt = findDepositTarget(creep);
      if (tgt) {
        const code = creep.transfer(tgt, RESOURCE_ENERGY);
        if (code === OK) did = true;
        else if (code === ERR_NOT_IN_RANGE)
          creep.moveTo(tgt, { visualizePathStyle: { stroke: "#ffffff" } });
      }
    }
  } else if (action === "WITHDRAW") {
    if (freeCap > 0 && creep.getActiveBodyparts(CARRY) > 0) {
      const src = findWithdrawSource(creep);
      if (src) {
        const code = creep.withdraw(src, RESOURCE_ENERGY);
        if (code === OK) did = true;
        else if (code === ERR_NOT_IN_RANGE)
          creep.moveTo(src, { visualizePathStyle: { stroke: "#ffaa00" } });
      }
    }
  } else if (action === "UPGRADE") {
    if (usedEnergy > 0 && creep.getActiveBodyparts(WORK) > 0) {
      const ctrl = findController(creep);
      if (ctrl) {
        const code = creep.upgradeController(ctrl);
        if (code === OK) did = true;
        else if (code === ERR_NOT_IN_RANGE)
          creep.moveTo(ctrl, { visualizePathStyle: { stroke: "#ffffff" } });
      }
    }
  }

  // Compute reward and record the step
  const reward = computeReward(creep, action, did, prevState, currentState);
  const episodeComplete = recordStep(creep, action, reward);

  // Learn from episode when complete
  if (episodeComplete) {
    learnEpisode(creep, actions);
  }

  if (isDone) delete creep.memory.currentAction;
  return did;
};

// Record a single step in the episode buffer
function recordStep(creep, action, reward) {
  const episode = creep.memory.episode;
  const step = episode.step;

  episode.actions[step] = action;
  episode.rewards[step] = reward;
  episode.step++;

  return episode.step >= EPISODE_LENGTH;
}

// Add bonus reward to the last recorded action
function recordReward(creep, action, reward) {
  const episode = creep.memory.episode;
  const lastIdx = Math.max(0, episode.step - 1);

  if (episode.actions[lastIdx] === action) {
    episode.rewards[lastIdx] += reward;
  }
}

// Perform episodic learning: Update Q-values for all steps in the episode
function learnEpisode(creep, actions) {
  const brain = creep.memory.brain;
  const episode = creep.memory.episode;
  const currentState = creepState(creep);

  // Backward pass through the episode for Q-learning updates
  for (let i = episode.step - 1; i >= 0; i--) {
    const s = episode.states[i];
    const a = episode.actions[i];
    const r = episode.rewards[i];

    // Determine next state
    const s2 = i === episode.step - 1 ? currentState : episode.states[i + 1];

    // Standard Q-learning update
    brainLogic.learn(s, a, r, s2, actions, brain);
  }

  // Reset episode buffer
  creep.memory.episode = {
    states: [],
    actions: [],
    rewards: [],
    step: 0,
  };

  // Track statistics for monitoring
  if (!Memory.creepStats) Memory.creepStats = {};
  if (!Memory.creepStats[creep.memory.role]) {
    Memory.creepStats[creep.memory.role] = {
      episodes: 0,
      totalReward: 0,
      recentRewards: [],
    };
  }

  const stats = Memory.creepStats[creep.memory.role];
  const totalReward = _.sum(episode.rewards);
  stats.episodes++;
  stats.totalReward += totalReward;

  stats.recentRewards.push(totalReward);
  if (stats.recentRewards.length > 20) stats.recentRewards.shift();

  // Adaptive exploration: Increase epsilon if performance degrades
  if (stats.episodes % 10 === 0 && stats.recentRewards.length >= 5) {
    const avgReward = _.sum(stats.recentRewards) / stats.recentRewards.length;

    if (avgReward < 0 && brain.epsilon < 0.4) {
      brain.epsilon = Math.min(0.5, brain.epsilon * 1.1);
      console.log(
        `[CREEP:${
          creep.memory.role
        }] Increasing exploration ε=${brain.epsilon.toFixed(2)}`
      );
    }

    console.log(
      `[CREEP:${creep.memory.role}] ${stats.episodes} episodes | ` +
        `Avg Reward: ${avgReward.toFixed(2)} | ε: ${brain.epsilon.toFixed(
          2
        )} | ` +
        `|Q|: ${Object.keys(brain.q).length}`
    );
  }
}
