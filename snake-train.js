// Snake AI Trainer - Standalone Node.js version
// Extracts the AI training logic from snake.html and runs it headlessly

const fs = require('fs');
const path = require('path');

// Game constants
const COLS = 20;
const ROWS = 20;
const POPULATION_SIZE = 100;
const MUTATION_RATE = 0.1;
const MAX_STEPS = 300;
const GENERATIONS = 50;

// Snake Brain: Simple neural network with 3 inputs, 3 outputs
class SnakeBrain {
    constructor() {
        this.weights = [];
        for (let i = 0; i < 3; i++) {
            let layer = [];
            for (let j = 0; j < 3; j++) {
                layer.push(Math.random() * 2 - 1);
            }
            this.weights.push(layer);
        }
        this.bias = Math.random() * 2 - 1;
    }

    decide(foodLeft, foodRight, foodAhead) {
        let left = this.weights[0][0] * foodLeft + this.weights[0][1] * foodRight + this.weights[0][2] * foodAhead + this.bias;
        let right = this.weights[1][0] * foodLeft + this.weights[1][1] * foodRight + this.weights[1][2] * foodAhead + this.bias;
        let straight = this.weights[2][0] * foodLeft + this.weights[2][1] * foodRight + this.weights[2][2] * foodAhead + this.bias;

        let max = Math.max(left, right, straight);
        let expLeft = Math.exp(left - max);
        let expRight = Math.exp(right - max);
        let expStraight = Math.exp(straight - max);
        let sum = expLeft + expRight + expStraight;

        let pLeft = expLeft / sum;
        let pRight = expRight / sum;
        let pStraight = expStraight / sum;

        let rand = Math.random();
        if (rand < pLeft) return 'left';
        else if (rand < pLeft + pRight) return 'right';
        else return 'straight';
    }

    mutate() {
        for (let i = 0; i < 3; i++) {
            for (let j = 0; j < 3; j++) {
                if (Math.random() < MUTATION_RATE) {
                    this.weights[i][j] += (Math.random() * 2 - 1) * 0.5;
                }
            }
        }
        if (Math.random() < MUTATION_RATE) {
            this.bias += (Math.random() * 2 - 1) * 0.5;
        }
    }

    clone() {
        let newBrain = new SnakeBrain();
        newBrain.weights = this.weights.map(row => [...row]);
        newBrain.bias = this.bias;
        return newBrain;
    }

    toJSON() {
        return {
            weights: this.weights,
            bias: this.bias
        };
    }

    static fromJSON(data) {
        let brain = new SnakeBrain();
        brain.weights = data.weights;
        brain.bias = data.bias;
        return brain;
    }
}

// Snake Agent
class SnakeAgent {
    constructor(brain = null) {
        this.brain = brain || new SnakeBrain();
        let cx = Math.floor(COLS / 2);
        let cy = Math.floor(ROWS / 2);
        this.snake = [{x: cx, y: cy}, {x: cx - 1, y: cy}, {x: cx - 2, y: cy}];
        this.direction = {x: 1, y: 0};
        this.score = 0;
        this.foodEaten = 0;
        this.alive = true;
        this.steps = 0;
        this.fitness = 0;
        this.placeFood();
    }

    placeFood() {
        do {
            this.food = {
                x: Math.floor(Math.random() * COLS),
                y: Math.floor(Math.random() * ROWS)
            };
        } while (this.snake.some(s => s.x === this.food.x && s.y === this.food.y));
    }

    step() {
        if (!this.alive) return;

        this.steps++;

        let head = this.snake[0];
        let dx = this.food.x - head.x;
        let dy = this.food.y - head.y;

        let foodLeft = 0, foodRight = 0, foodAhead = 0;
        if (this.direction.x === 1) {
            if (dx > 0) foodAhead = 1;
            if (dy < 0) foodLeft = 1;
            if (dy > 0) foodRight = 1;
        } else if (this.direction.x === -1) {
            if (dx < 0) foodAhead = 1;
            if (dy > 0) foodLeft = 1;
            if (dy < 0) foodRight = 1;
        } else if (this.direction.y === -1) {
            if (dy < 0) foodAhead = 1;
            if (dx > 0) foodLeft = 1;
            if (dx < 0) foodRight = 1;
        } else {
            if (dy > 0) foodAhead = 1;
            if (dx < 0) foodLeft = 1;
            if (dx > 0) foodRight = 1;
        }

        let decision = this.brain.decide(foodLeft, foodRight, foodAhead);

        if (decision === 'left') {
            if (this.direction.x === 1) this.direction = {x: 0, y: -1};
            else if (this.direction.x === -1) this.direction = {x: 0, y: 1};
            else if (this.direction.y === -1) this.direction = {x: -1, y: 0};
            else this.direction = {x: 1, y: 0};
        } else if (decision === 'right') {
            if (this.direction.x === 1) this.direction = {x: 0, y: 1};
            else if (this.direction.x === -1) this.direction = {x: 0, y: -1};
            else if (this.direction.y === -1) this.direction = {x: 1, y: 0};
            else this.direction = {x: -1, y: 0};
        }

        let newHead = {
            x: this.snake[0].x + this.direction.x,
            y: this.snake[0].y + this.direction.y
        };

        if (newHead.x < 0 || newHead.x >= COLS || newHead.y < 0 || newHead.y >= ROWS ||
            this.snake.some(s => s.x === newHead.x && s.y === newHead.y)) {
            this.alive = false;
            return;
        }

        this.snake.unshift(newHead);

        if (newHead.x === this.food.x && newHead.y === this.food.y) {
            this.score++;
            this.foodEaten++;
            this.placeFood();
        } else {
            this.snake.pop();
        }
    }

    calculateFitness() {
        this.fitness = this.score * 100 + this.steps * 0.1;
        if (!this.alive) {
            this.fitness -= 50;
        }
        return this.fitness;
    }
}

// Training functions
let population = [];
let generation = 0;
let bestFitness = 0;
let bestBrain = null;

function initPopulation() {
    population = [];
    for (let i = 0; i < POPULATION_SIZE; i++) {
        population.push(new SnakeAgent());
    }
}

function tournamentSelect() {
    let k = 3;
    let best = null;
    for (let i = 0; i < k; i++) {
        let candidate = population[Math.floor(Math.random() * POPULATION_SIZE)];
        if (!best || candidate.fitness > best.fitness) {
            best = candidate;
        }
    }
    return best;
}

function crossover(brain1, brain2) {
    let child = brain1.clone();
    for (let i = 0; i < 3; i++) {
        for (let j = 0; j < 3; j++) {
            if (Math.random() > 0.5) {
                child.weights[i][j] = brain2.weights[i][j];
            }
        }
    }
    if (Math.random() > 0.5) {
        child.bias = brain2.bias;
    }
    return child;
}

function trainGeneration() {
    let maxSteps = 300;
    for (let step = 0; step < maxSteps; step++) {
        let allDead = true;
        for (let agent of population) {
            if (agent.alive) {
                agent.step();
                allDead = false;
            }
        }
        if (allDead) break;
    }

    for (let agent of population) {
        agent.calculateFitness();
    }

    population.sort((a, b) => b.fitness - a.fitness);

    if (population[0].fitness > bestFitness) {
        bestFitness = population[0].fitness;
        bestBrain = population[0].brain.clone();
    }

    let eliteCount = Math.floor(POPULATION_SIZE * 0.2);
    let newPopulation = [];

    for (let i = 0; i < eliteCount; i++) {
        newPopulation.push(new SnakeAgent(population[i].brain.clone()));
    }

    while (newPopulation.length < POPULATION_SIZE) {
        let parent1 = tournamentSelect();
        let parent2 = tournamentSelect();
        let childBrain = crossover(parent1.brain, parent2.brain);
        childBrain.mutate();
        newPopulation.push(new SnakeAgent(childBrain));
    }

    population = newPopulation;
    generation++;
}

// Main training loop
function train() {
    console.log('Starting Snake AI training...');
    console.log(`Population size: ${POPULATION_SIZE}`);
    console.log(`Generations: ${GENERATIONS}`);
    console.log(`Mutation rate: ${MUTATION_RATE}`);
    console.log('');

    initPopulation();

    for (let gen = 0; gen < GENERATIONS; gen++) {
        trainGeneration();
        console.log(`Generation ${generation}: Best fitness = ${Math.floor(bestFitness)}`);
    }

    console.log('');
    console.log('Training complete!');
    console.log(`Final best fitness: ${Math.floor(bestFitness)}`);

    // Save the best brain
    if (bestBrain) {
        const brainData = {
            weights: bestBrain.weights,
            bias: bestBrain.bias,
            generation: generation,
            bestFitness: bestFitness
        };

        const brainPath = path.join(__dirname, 'snake-ai-brain.json');
        fs.writeFileSync(brainPath, JSON.stringify(brainData, null, 2));
        console.log(`Saved best brain to ${brainPath}`);
    }

    return {
        generation: generation,
        bestFitness: bestFitness,
        brain: bestBrain
    };
}

// Run training
const result = train();
