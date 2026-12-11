(function () {
  const GRID_SIZE = 16;
  const INITIAL_SNAKE = [
    { x: 8, y: 8 },
    { x: 7, y: 8 },
    { x: 6, y: 8 }
  ];
  const INITIAL_DIRECTION = "right";
  const DIRECTION_VECTORS = {
    up: { x: 0, y: -1 },
    down: { x: 0, y: 1 },
    left: { x: -1, y: 0 },
    right: { x: 1, y: 0 }
  };
  const OPPOSITE_DIRECTIONS = {
    up: "down",
    down: "up",
    left: "right",
    right: "left"
  };

  function cloneSegments(segments) {
    return segments.map((segment) => ({ ...segment }));
  }

  function positionsMatch(a, b) {
    return a.x === b.x && a.y === b.y;
  }

  function createInitialState(random = Math.random) {
    const snake = cloneSegments(INITIAL_SNAKE);
    return {
      gridSize: GRID_SIZE,
      snake,
      direction: INITIAL_DIRECTION,
      queuedDirection: INITIAL_DIRECTION,
      food: spawnFood(snake, GRID_SIZE, random),
      bonusFood: null,
      bonusTicks: 0,
      powerUp: null,
      powerUpTicks: 0,
      shield: false,
      score: 0,
      status: "idle"
    };
  }

  function queueDirection(state, nextDirection) {
    if (!DIRECTION_VECTORS[nextDirection]) {
      return state.direction;
    }

    if (
      state.snake.length > 1 &&
      OPPOSITE_DIRECTIONS[state.direction] === nextDirection
    ) {
      return state.queuedDirection || state.direction;
    }

    return nextDirection;
  }

  function stepGame(state, random = Math.random) {
    if (state.status === "game-over") {
      return state;
    }

    const direction = state.queuedDirection || state.direction;
    const vector = DIRECTION_VECTORS[direction];
    const head = state.snake[0];
    const nextHead = { x: head.x + vector.x, y: head.y + vector.y };

    const effectActive = state.effectUntil > Date.now();
    const shieldActive = effectActive && state.effectType === "shield";
    if (shieldActive) {
      nextHead.x = (nextHead.x + state.gridSize) % state.gridSize;
      nextHead.y = (nextHead.y + state.gridSize) % state.gridSize;
    }
    const hitsWall =
      nextHead.x < 0 ||
      nextHead.y < 0 ||
      nextHead.x >= state.gridSize ||
      nextHead.y >= state.gridSize;

    const eatsBonus = state.bonusFood && positionsMatch(nextHead, state.bonusFood);
    const grows = positionsMatch(nextHead, state.food) || eatsBonus;
    const bodyToCheck = grows ? state.snake : state.snake.slice(0, -1);
    const hitsSelf = bodyToCheck.some((segment) => positionsMatch(segment, nextHead));

    if ((hitsWall || hitsSelf) && !shieldActive) {
      return {
        ...state,
        direction,
        queuedDirection: direction,
        status: "game-over"
      };
    }

    const nextSnake = [nextHead, ...cloneSegments(state.snake)];
    if (!grows) {
      nextSnake.pop();
    }

    const eatsPowerUp = state.powerUp && positionsMatch(nextHead, state.powerUp);
    const nextBonusTicks = state.bonusFood ? state.bonusTicks - 1 : state.bonusTicks;
    const bonusExpired = state.bonusFood && nextBonusTicks <= 0;
    const nextFood = positionsMatch(nextHead, state.food)
      ? spawnFood(nextSnake, state.gridSize, random)
      : state.food;
    const occupied = [...nextSnake, ...(nextFood ? [nextFood] : []), ...(state.bonusFood && !eatsBonus ? [state.bonusFood] : [])];
    const shouldSpawnBonus = !eatsBonus && (!state.bonusFood || bonusExpired) && random() < 0.035;
    const shouldSpawnPower = !state.powerUp && !effectActive && random() < 0.04;
    let powerUp = state.powerUp;
    if (shouldSpawnPower) {
      const position = spawnFood(occupied, state.gridSize, random);
      powerUp = position ? { ...position, type: null } : null;
    }
    const collectedEffect = eatsPowerUp
      ? ["slow", "shield", "fast"][Math.floor(random() * 3)]
      : null;

    return {
      ...state,
      snake: nextSnake,
      direction,
      queuedDirection: direction,
      food: nextFood,
      bonusFood: eatsBonus || bonusExpired
        ? null
        : state.bonusFood || (shouldSpawnBonus ? spawnFood(occupied, state.gridSize, random) : null),
      bonusTicks: state.bonusFood && !eatsBonus && !bonusExpired
        ? nextBonusTicks
        : shouldSpawnBonus && !state.bonusFood
          ? 50
          : 0,
      powerUp: eatsPowerUp ? null : powerUp,
      powerUpTicks: eatsPowerUp ? 80 : state.powerUp ? Math.max(0, state.powerUpTicks - 1) : 0,
      effectType: eatsPowerUp ? collectedEffect : effectActive ? state.effectType : null,
      effectUntil: eatsPowerUp ? Date.now() + 10000 : effectActive ? state.effectUntil : 0,
      shield: eatsPowerUp && collectedEffect === "shield" || shieldActive,
      score: grows ? state.score + (eatsBonus ? 5 : 1) : state.score,
      status: "running"
    };
  }

  function spawnFood(snake, gridSize, random = Math.random) {
    const occupied = new Set(snake.map(({ x, y }) => `${x},${y}`));
    const openCells = [];

    for (let y = 0; y < gridSize; y += 1) {
      for (let x = 0; x < gridSize; x += 1) {
        const key = `${x},${y}`;
        if (!occupied.has(key)) {
          openCells.push({ x, y });
        }
      }
    }

    if (openCells.length === 0) {
      return null;
    }

    const index = Math.floor(random() * openCells.length);
    return openCells[index];
  }

  function getDirectionFromKey(key) {
    const normalizedKey = key.toLowerCase();
    if (normalizedKey === "arrowup" || normalizedKey === "w") {
      return "up";
    }
    if (normalizedKey === "arrowdown" || normalizedKey === "s") {
      return "down";
    }
    if (normalizedKey === "arrowleft" || normalizedKey === "a") {
      return "left";
    }
    if (normalizedKey === "arrowright" || normalizedKey === "d") {
      return "right";
    }
    return null;
  }

  window.SnakeLogic = {
    GRID_SIZE,
    createInitialState,
    queueDirection,
    stepGame,
    spawnFood,
    getDirectionFromKey
  };
})();
