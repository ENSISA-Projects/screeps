/******************************************************************************
 *  creep.brain.js — Micro Q-learning helper for individual creeps (Deep v1)
 *  -------------------------------------------------------------------------
 *  Minimal Q-learning implementation for creep decision-making.
 *  
 *  Functions:
 *    • act()   - ε-greedy action selection from Q-table
 *    • learn() - One-step TD(0) Q-learning update
 *
 *  Brain structure (stored in creep.memory.brain):
 *    {
 *      q:       { "state|action": qValue, ... },
 *      alpha:   0.2,    // Learning rate (how much to update Q-values)
 *      gamma:   0.9,    // Discount factor (importance of future rewards)
 *      epsilon: 0.5     // Exploration rate (probability of random action)
 *    }
 ******************************************************************************/

const _ = require("lodash");

// Safely retrieve Q-value, defaulting to 0 if not found
function safeQ(q, key) {
  return q[key] !== undefined ? q[key] : 0;
}

// Create unique key for state-action pair
function key(state, action) {
  return `${state}|${action}`;
}

module.exports = {
  /**
   * ε-greedy action selection
   * @param {string} state - Current state representation
   * @param {Array} actions - Available actions
   * @param {Object} brain - Brain object with Q-table and parameters
   * @returns {string} - Selected action
   */
  act(state, actions, brain) {
    // Exploration: Choose random action with probability epsilon
    if (Math.random() < brain.epsilon) {
      return _.sample(actions);
    }
    
    // Exploitation: Choose action with highest Q-value
    let bestA = actions[0],
      bestQ = -Infinity;
    for (const a of actions) {
      const qv = safeQ(brain.q, key(state, a));
      if (qv > bestQ) {
        bestQ = qv;
        bestA = a;
      }
    }
    return bestA;
  },

  /**
   * Q-learning update: Q(s,a) ← Q(s,a) + α[r + γ max Q(s',a') - Q(s,a)]
   * @param {string} s - Current state
   * @param {string} a - Action taken
   * @param {number} r - Reward received
   * @param {string} s2 - Next state
   * @param {Array} actions - Available actions in next state
   * @param {Object} brain - Brain object to update
   */
  learn(s, a, r, s2, actions, brain) {
    const k = key(s, a);
    const qs = safeQ(brain.q, k);
    
    // Find maximum Q-value in next state
    const qsp = _.max(actions.map((act) => safeQ(brain.q, key(s2, act))));
    
    // TD(0) update
    brain.q[k] = (1 - brain.alpha) * qs + brain.alpha * (r + brain.gamma * qsp);

    // Decay epsilon for less exploration over time
    brain.epsilon = Math.max(0.05, brain.epsilon * 0.9995);
  },
};
