# Screeps AI Project

A comprehensive implementation of various AI approaches for the game [Screeps](https://screeps.com/), exploring different learning strategies from random behavior to advanced Deep Q-Learning.

## 📺 Demo

Watch the project in action:

https://github.com/user-attachments/assets/1603e87a-926d-4b6d-8544-819db98f230c

## 🎯 Project Overview

This repository contains four distinct AI implementations for Screeps colony management, each demonstrating different approaches to decision-making:

1. **Random** - Baseline random action selection
2. **Q-Learning** - Tabular reinforcement learning
3. **Genetic Algorithm** - Evolutionary optimization
4. **Deep Q-Learning** - Neural network-based RL with Stable Baselines3

## 📁 Project Structure

```
screeps/
├── Random/          # Random-based implementations (v1-v3)
├── QLearning/       # Q-Learning implementations (v1-v4)
├── Genetic/         # Genetic Algorithm (v1)
├── Deep/            # Deep Q-Learning with Python (v1)
└── setup-server/    # Docker configuration for private server
```

## 🚀 Quick Start

### Random, Q-learning, Genetic Algorithms

1. Copy the appropriate version directory into your Screeps game folder
2. The code will run automatically on each game tick
3. For training Q-Learning or Genetic Algorithm:
   - Use a macro to respawn the colony between episodes, OR
   - Implement API calls for automated reset (recommended improvement)

**Note**: Manual respawning is currently required between training episodes. See TODO section for automation improvements.

### Deep Q-Learning Setup

The Deep Q-Learning implementation requires a private Screeps server and runs training externally via Python.

#### 1. Server Setup

```bash
cd setup-server
# Set your Steam API key in config.yml
sudo docker compose up -d
```

Access the server CLI:
```bash
sudo docker compose exec screeps screeps-launcher cli
```

Use commands like `system.resetAllData()` to reset the game state.

#### 2. Game Configuration

1. Connect to your private server:
   - **Private server** → Enter `VPS_HOST` (your server IP)
   - Set `SCREEPS_HOST` and save for later
   - Note your `USERNAME`

2. Deploy JavaScript files:
   - Copy JS files from `Deep/v1/` into the game
   - Place the spawner in room **W7N7**

3. Set up authentication:
   - Visit: `http://VPS_HOST:21025/authmod/password/`
   - Connect with Steam and set your `PASSWORD`

#### 3. Python Environment Setup

Create a `.env` file in the `Deep/v1/` directory:

```env
VPS_HOST=***
VPS_PORT=22
VPS_USER=debian
VPS_PASSWORD=***
SCREEPS_HOST=21025

USERNAME=***
PASSWORD=***
```

#### 4. Train the Agent

```bash
cd Deep/v1
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r requirements.txt
python dqn-main.py
```

#### 5. Visualize Results

After training completes:

```bash
tensorboard --logdir tb_screeps
```

Open your browser to `http://localhost:6006` to view training metrics.

## 📊 Implementation Comparison

### Random Implementations

| Version | Level | Description |
|---------|-------|-------------|
| **v1** | 1-2 | Minimal coin-flip colony driver. Randomly chooses SPAWN, HARVEST, or UPGRADE each tick. |
| **v2** | 1-2 | Sequential task system with 33% spawn rate. Creeps randomly cycle between harvest/upgrade tasks. |
| **v3** | 1-3 | **Production-ready**. Guided random with spawn heuristics, adaptive body selection, and revival capability. |

**Key Features (v3)**:
- Adaptive spawning with energy-based body selection
- Role balancing (60% harvesters, limited builders/upgraders)
- Failsafe bootstrap for colony wipes
- Controller level timing metrics

### Q-Learning Implementations

| Version | Level | Description |
|---------|-------|-------------|
| **v1** | 1-2 | Basic Q-table with restrained action panel. Foundation for RL implementation. |
| **v2** | 1-2 | Expanded utility functions but suboptimal performance. Experimental version. |
| **v3** | 1-2 | Stable version with training/evaluation modes (`Memory.eval=True\|False`). |
| **v4** | 1-3 | **Production-ready**. Hybrid batch/episodic learning with builder support, infrastructure planning, and segment persistence. |

**Key Features (v4)**:
- Batch learning (100 ticks per batch) for faster convergence
- Dual-brain system (basic for RCL 1, builder-enabled for RCL 2+)
- Automatic infrastructure: roads + extensions at RCL 2
- RawMemory segments for Q-table persistence
- Graceful reset handling between episodes

### Genetic Algorithm

| Version | Level | Description |
|---------|-------|-------------|
| **v1** | 1-2 | Chromosome-based lookup table learning. GA evolves 8-state decision policies through tournament selection, crossover, and mutation. |

**Key Features**:
- Population size: 6 individuals
- Evaluation: 6000 ticks per individual
- State space: 3-bit (energy, harvesters, upgraders)
- Actions: SPAWN_HARVESTER, SPAWN_UPGRADER, WAIT
- Fitness: Controller progress + RCL 2 bonus

**Note**: Effective for constrained action sequences but computationally expensive.

### Deep Q-Learning

| Version | Level | Description |
|---------|-------|-------------|
| **v1** | 1-2 | MLP policy with DQN (Stable Baselines3) on vectorized Gymnasium environment. Trains via external Python process with API integration. |

**Key Features**:
- State: `[energyFlag, harvesterWork, upgraderWork, ctrlLvl, ctrlProg/100]`
- Actions: Spawn decisions (body combinations + roles) or WAIT
- Automatic room reset via SSH to private server
- TensorBoard integration for metrics visualization
- Model persistence in `dqn_spawn/`

**Training Details**:
- Learning rate: 2.5e-4
- Gamma: 0.99
- Episode termination: RCL 2 reached
- Max steps per episode: 20,000

**Level 1-3**: Not implemented (v2)

## 🎓 Learning Approaches Explained

### Random (Baseline)
Random action selection provides a baseline for comparison. While simple, v3 demonstrates that well-designed heuristics can be quite effective.

### Q-Learning (Tabular RL)
Traditional reinforcement learning using a lookup table (Q-table) to store state-action values. Suitable for discrete state spaces. The episodic updates in v4 enable faster convergence through batch learning.

### Genetic Algorithm (Evolutionary)
Inspired by natural selection, GA evolves a population of solutions over generations. Each individual encodes a complete policy. Works well for optimization problems with clear fitness metrics but requires many evaluations.

### Deep Q-Learning (Neural RL)
Uses a neural network to approximate Q-values, enabling learning in large/continuous state spaces. The MLP policy generalizes across similar states, potentially learning more efficient strategies than tabular methods.

## 📈 Performance Metrics

All implementations track:
- **Controller level progression** (1→2, 2→3)
- **Ticks to RCL advancement**
- **Energy efficiency**
- **Creep composition**

Q-Learning and DQN additionally log:
- Episode rewards
- Exploration rate (epsilon)
- Q-table/network size
- Training loss (DQN only)

## 🛠️ Technical Stack

- **Game**: Screeps (JavaScript API)
- **Server**: screeps-launcher (Docker)
- **RL Framework**: Stable Baselines3 (Python)
- **Environment**: Gymnasium API
- **Visualization**: TensorBoard
- **Infrastructure**: MongoDB, Redis

## 📝 Future Improvements

- [ ] Automated episode reset via API (replace manual respawning)
- [ ] Multi-room coordination
- [ ] Advanced builder strategies (optimal placement)
- [ ] Transfer learning between RCL levels
- [ ] Distributed training across multiple servers
- [ ] Hierarchical RL for role specialization

## 🤝 Contributing

Contributions are welcome! Areas of interest:
- Performance optimizations
- New learning algorithms (PPO, SAC, etc.)
- Improved reward shaping
- Multi-agent coordination

## 📄 License

This project is for educational purposes, demonstrating various AI approaches in a game environment.

## 🔗 Resources

- [Screeps Game](https://screeps.com/)
- [Screeps Documentation](https://docs.screeps.com/)
- [Stable Baselines3](https://stable-baselines3.readthedocs.io/)
- [Gymnasium](https://gymnasium.farama.org/)
