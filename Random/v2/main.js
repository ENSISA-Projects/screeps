/******************************************************************************
 *  main.js — delegates to role manager (v2)
 *  ----------------------------------------
 *  Simple passthrough that delegates all game loop logic to the role.manager
 *  module. This separation allows for cleaner code organization.
 ******************************************************************************/

// Delegate the main loop to role manager
module.exports.loop = require("role.manager").loop;
