/******************************************************************************
 *  ScreepsMetricsCallback.py — TensorBoard metrics logger for DQN training
 *  ------------------------------------------------------------------------
 *  Custom callback for Stable Baselines3 that logs Screeps-specific metrics
 *  to TensorBoard during training.
 *
 *  Logged metrics:
 *    • screeps/creeps_to_RCL2 - Total creeps spawned until reaching RCL 2
 *    • screeps/ticks_to_RCL2  - Game ticks elapsed until reaching RCL 2
 *
 *  These metrics help evaluate the efficiency of the learned policy.
 ******************************************************************************/

from stable_baselines3.common.callbacks import BaseCallback


class ScreepsMetricsCallback(BaseCallback):
    """
    Callback that logs Screeps-specific metrics when episodes complete.
    Automatically called after each environment step during training.
    """
    
    def _on_step(self) -> bool:
        """
        Called after each step in the environment.
        Checks for episode completion and logs relevant metrics.
        
        Returns:
            bool: True to continue training, False to stop
        """
        wrote = False
        
        # Check all environments (vectorized) for episode completion
        for info in self.locals["infos"]:
            # Log number of creeps spawned when reaching RCL2
            if "creeps_until_lvl2" in info:
                self.logger.record("screeps/creeps_to_RCL2", info["creeps_until_lvl2"])
                wrote = True
            
            # Log number of ticks taken when reaching RCL2
            if "ticks_until_lvl2" in info:
                self.logger.record("screeps/ticks_to_RCL2", info["ticks_until_lvl2"])
                wrote = True
        
        if wrote:
            # Flush metrics to TensorBoard event file
            self.logger.dump(self.num_timesteps)
        
        return True
