// Snake AI Trainer - Advanced version with adaptive mutation
const fs = require('fs');
const path = require('path');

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

    mutate(rate) {
        for (let i = 0; i < 3; i++) {
            for (let j = 0; j < 3; j++) {
                if (Math.random() < rate) {
                    this.weights[i][j] += (Math.random() * 2 - 1) * 0.5;
                }
            }
        }
        if (Math.random() < rate) {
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
        return { weights: this.weights, bias: this.bias };
    }

    static fromJSON(data) {
        let brain = new SnakeBrain();
        brain.weights = data.weights;
        brain.bias = data.bias;
        return brain;
    }
}

class SnakeAgent {
    constructor(brain = null, cols = 20, rows = 20) {
        this.brain = brain || new SnakeBrain();
        this.cols = cols;
        this.rows = rows;
        this.reset();
    }

    reset() {
        let cx = Math.floor(this.cols / 2);
        let cy = Math.floor(this.rows / 2);
        this.snake = [{x: cx, y: cy}, {x: cx-1, y: cy}, {x: cx-2, y: cy}];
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
            this.food = {x: Math.floor(Math.random() * this.cols), y: Math.floor(Math.random() * this.rows)};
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

        if (newHead.x < 0 || newHead.x >= this.cols || newHead.y < 0 || newHead.y >= this.rows ||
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

const POPULATION_SIZE = 100;
const GENERATIONS = 100;
const BASE_MUTATION_RATE = 0.15;
const MAX_STEPS = 300;
const COLS = 20;
const ROWS = 20;

function tournamentSelect(population, k = 3) {
    let best = null;
    for (let i = 0; i < k; i++) {
        let candidate = population[Math.floor(Math.random() * population.length)];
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

function trainGeneration(population, mutationRate) {
    let maxSteps = MAX_STEPS;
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

    let best = population[0];
    let eliteCount = Math.max(2, Math.floor(POPULATION_SIZE * 0.1));
    let newPopulation = [];

    for (let i = 0; i < eliteCount; i++) {
        newPopulation.push(new SnakeAgent(population[i].brain.clone(), COLS, ROWS));
    }

    while (newPopulation.length < POPULATION_SIZE) {
        let parent1 = tournamentSelect(population);
        let parent2 = tournamentSelect(population);
        let childBrain = crossover(parent1.brain, parent2.brain);
        childBrain.mutate(mutationRate);
        newPopulation.push(new SnakeAgent(childBrain, COLS, ROWS));
    }

    return { population: newPopulation, best: best };
}

function main() {
    console.log('Snake AI Advanced Trainer');
    console.log('=========================');
    console.log(`Population: ${POPULATION_SIZE}`);
    console.log(`Generations: ${GENERATIONS}`);
    console.log(`Max Steps: ${MAX_STEPS}`);
    console.log('');

    let brainFile = path.join(__dirname, 'snake-ai-brain.json');
    let bestBrain = null;
    let bestFitness = 0;
    let previousBestFitness = 0;

    try {
        let data = JSON.parse(fs.readFileSync(brainFile, 'utf8'));
        bestBrain = SnakeBrain.fromJSON(data);
        bestFitness = data.bestFitness;
        previousBestFitness = data.bestFitness;
        console.log(`Loaded existing brain (fitness: ${bestFitness})`);
    } catch (e) {
        console.log('Starting fresh');
    }

    // Seed population from best brain + mutations to explore around it
    let population = [];
    for (let i = 0; i < POPULATION_SIZE; i++) {
        if (bestBrain) {
            let b = bestBrain.clone();
            b.mutate(0.1 + Math.random() * 0.3);
            population.push(new SnakeAgent(b, COLS, ROWS));
        } else {
            population.push(new SnakeAgent(null, COLS, ROWS));
        }
    }

    let generation = 0;
    let stagnationCounter = 0;
    let mutationRate = BASE_MUTATION_RATE;

    for (let gen = 0; gen < GENERATIONS; gen++) {
        let result = trainGeneration(population, mutationRate);
        population = result.population;
        generation++;

        let currentBest = result.best;

        if (currentBest.fitness > bestFitness) {
            bestFitness = currentBest.fitness;
            bestBrain = currentBest.brain.clone();
            stagnationCounter = 0;
            mutationRate = BASE_MUTATION_RATE;
            console.log(`Gen ${generation}: NEW BEST! Fitness: ${currentBest.fitness.toFixed(1)} (Score: ${currentBest.score}, Steps: ${currentBest.steps})`);
        } else {
            stagnationCounter++;
            // Increase mutation if stagnating
            if (stagnationCounter > 10) {
                mutationRate = Math.min(0.5, mutationRate + 0.02);
            }
        }

        if (generation % 25 === 0 || generation === GENERATIONS) {
            console.log(`Gen ${generation}: Best: ${bestFitness.toFixed(1)} | Current: ${currentBest.fitness.toFixed(1)} | Mutation: ${mutationRate.toFixed(2)}`);
        }
    }

    console.log('');
    console.log('Training complete!');
    console.log(`Best fitness: ${bestFitness.toFixed(1)}`);
    console.log(`Previous best: ${previousBestFitness.toFixed(1)}`);
    console.log(`Improvement: ${((bestFitness - previousBestFitness) / (previousBestFitness || 1) * 100).toFixed(1)}%`);

    let saveData = {
        weights: bestBrain.weights,
        bias: bestBrain.bias,
        generation: generation,
        bestFitness: bestFitness,
        trainedAt: new Date().toISOString()
    };

    fs.writeFileSync(brainFile, JSON.stringify(saveData, null, 2));
    console.log(`Brain saved to ${brainFile}`);

    return { bestFitness: bestFitness, previousBestFitness: previousBestFitness, generation: generation };
}

let result = main();
process.exit(0);
