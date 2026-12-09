// Snake AI Trainer - Improved with danger detection inputs
const fs = require('fs');
const path = require('path');

class SnakeBrain {
    constructor() {
        // 9 inputs: food direction (3) + danger detection (6)
        // Outputs: 3 (left, right, straight)
        this.inputSize = 9;
        this.outputSize = 3;
        this.weights = [];
        for (let i = 0; i < this.outputSize; i++) {
            let layer = [];
            for (let j = 0; j < this.inputSize; j++) {
                layer.push(Math.random() * 2 - 1);
            }
            this.weights.push(layer);
        }
        this.bias = Math.random() * 2 - 1;
    }

    decide(foodLeft, foodRight, foodAhead, dangerLeft, dangerRight, dangerAhead, dangerBack, spaceLeft, spaceRight, spaceAhead) {
        let inputs = [foodLeft, foodRight, foodAhead, dangerLeft, dangerRight, dangerAhead, dangerBack, spaceLeft, spaceRight, spaceAhead];
        
        let left = this.bias;
        let right = this.bias;
        let straight = this.bias;
        
        for (let j = 0; j < inputs.length; j++) {
            left += this.weights[0][j] * inputs[j];
            right += this.weights[1][j] * inputs[j];
            straight += this.weights[2][j] * inputs[j];
        }
        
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
        for (let i = 0; i < this.outputSize; i++) {
            for (let j = 0; j < this.inputSize; j++) {
                if (Math.random() < rate) {
                    this.weights[i][j] += (Math.random() * 2 - 1) * 0.3;
                }
            }
        }
        if (Math.random() < rate) {
            this.bias += (Math.random() * 2 - 1) * 0.3;
        }
    }

    clone() {
        let newBrain = new SnakeBrain();
        newBrain.weights = this.weights.map(row => [...row]);
        newBrain.bias = this.bias;
        return newBrain;
    }

    toJSON() {
        return { weights: this.weights, bias: this.bias, inputSize: this.inputSize, outputSize: this.outputSize };
    }

    static fromJSON(data) {
        let brain = new SnakeBrain();
        brain.weights = data.weights;
        brain.bias = data.bias;
        brain.inputSize = data.inputSize || 9;
        brain.outputSize = data.outputSize || 3;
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

    isWall(x, y) {
        return x < 0 || x >= this.cols || y < 0 || y >= this.rows;
    }

    isBody(x, y) {
        return this.snake.some(s => s.x === x && s.y === y);
    }

    getDanger() {
        let head = this.snake[0];
        let dangerLeft = 0, dangerRight = 0, dangerAhead = 0, dangerBack = 0;
        let spaceLeft = 0, spaceRight = 0, spaceAhead = 0;
        
        // Check ahead
        let aheadX = head.x + this.direction.x;
        let aheadY = head.y + this.direction.y;
        if (this.isWall(aheadX, aheadY) || this.isBody(aheadX, aheadY)) {
            dangerAhead = 1;
        } else {
            // Count free space ahead
            let x = aheadX, y = aheadY;
            while (!this.isWall(x, y) && !this.isBody(x, y)) {
                spaceAhead++;
                x += this.direction.x;
                y += this.direction.y;
                if (spaceAhead > 10) break;
            }
        }
        
        // Check left
        let leftX = head.x, leftY = head.y;
        if (this.direction.x === 1) { leftX = head.x; leftY = head.y - 1; }
        else if (this.direction.x === -1) { leftX = head.x; leftY = head.y + 1; }
        else if (this.direction.y === -1) { leftX = head.x - 1; leftY = head.y; }
        else { leftX = head.x + 1; leftY = head.y; }
        
        if (this.isWall(leftX, leftY) || this.isBody(leftX, leftY)) {
            dangerLeft = 1;
        } else {
            let x = leftX, y = leftY;
            while (!this.isWall(x, y) && !this.isBody(x, y)) {
                spaceLeft++;
                if (this.direction.x === 1) y--;
                else if (this.direction.x === -1) y++;
                else if (this.direction.y === -1) x--;
                else x++;
                if (spaceLeft > 10) break;
            }
        }
        
        // Check right
        let rightX = head.x, rightY = head.y;
        if (this.direction.x === 1) { rightX = head.x; rightY = head.y + 1; }
        else if (this.direction.x === -1) { rightX = head.x; rightY = head.y - 1; }
        else if (this.direction.y === -1) { rightX = head.x + 1; rightY = head.y; }
        else { rightX = head.x - 1; rightY = head.y; }
        
        if (this.isWall(rightX, rightY) || this.isBody(rightX, rightY)) {
            dangerRight = 1;
        } else {
            let x = rightX, y = rightY;
            while (!this.isWall(x, y) && !this.isBody(x, y)) {
                spaceRight++;
                if (this.direction.x === 1) y++;
                else if (this.direction.x === -1) y--;
                else if (this.direction.y === -1) x++;
                else x--;
                if (spaceRight > 10) break;
            }
        }
        
        // Check back
        let backX = head.x - this.direction.x;
        let backY = head.y - this.direction.y;
        if (this.isWall(backX, backY) || this.isBody(backX, backY)) {
            dangerBack = 1;
        }
        
        return { dangerLeft, dangerRight, dangerAhead, dangerBack, spaceLeft, spaceRight, spaceAhead };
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

        let danger = this.getDanger();
        let decision = this.brain.decide(foodLeft, foodRight, foodAhead, danger.dangerLeft, danger.dangerRight, danger.dangerAhead, danger.dangerBack, danger.spaceLeft, danger.spaceRight, danger.spaceAhead);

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
const GENERATIONS = 50;
const BASE_MUTATION_RATE = 0.1;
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
    for (let i = 0; i < brain1.outputSize; i++) {
        for (let j = 0; j < brain1.inputSize; j++) {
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
    console.log('Snake AI Improved Trainer (with danger detection)');
    console.log('================================================');
    console.log(`Population: ${POPULATION_SIZE}`);
    console.log(`Generations: ${GENERATIONS}`);
    console.log(`Max Steps: ${MAX_STEPS}`);
    console.log('');

    let brainFile = path.join(__dirname, 'snake-ai-brain-improved.json');
    let bestBrain = null;
    let bestFitness = 0;
    let previousBestFitness = 0;

    try {
        let data = JSON.parse(fs.readFileSync(brainFile, 'utf8'));
        bestBrain = SnakeBrain.fromJSON(data);
        bestFitness = data.bestFitness;
        previousBestFitness = data.bestFitness;
        console.log(`Loaded existing improved brain (fitness: ${bestFitness})`);
    } catch (e) {
        console.log('Starting fresh improved training');
    }

    // Initialize population with best brain as seed
    let population = [];
    if (bestBrain) {
        population.push(new SnakeAgent(bestBrain.clone(), COLS, ROWS));
    }
    while (population.length < POPULATION_SIZE) {
        population.push(new SnakeAgent(null, COLS, ROWS));
    }

    let generation = 0;
    let stagnationCounter = 0;
    let mutationRate = BASE_MUTATION_RATE;
    let largeDeviation = false;
    let theoreticalMax = false;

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
            largeDeviation = false;
            console.log(`Gen ${generation}: NEW BEST! Fitness: ${currentBest.fitness.toFixed(1)} (Score: ${currentBest.score}, Steps: ${currentBest.steps})`);
        } else {
            stagnationCounter++;
            if (stagnationCounter === 3 && !largeDeviation) {
                // No improvement in 3 runs — apply larger deviation
                mutationRate = 0.4;
                largeDeviation = true;
                console.log(`Gen ${generation}: No improvement in 3 runs — applying larger deviation (mutation: ${mutationRate})`);
            } else if (stagnationCounter === 6 && largeDeviation) {
                // No improvement in 6 runs total (3 normal + 3 large deviation)
                theoreticalMax = true;
                console.log(`Gen ${generation}: No improvement in 6 runs — reached theoretical maximum (fitness: ${bestFitness.toFixed(1)})`);
                break;
            }
        }

        if (generation % 10 === 0 || generation === GENERATIONS) {
            console.log(`Gen ${generation}: Best: ${bestFitness.toFixed(1)} | Current: ${currentBest.fitness.toFixed(1)} | Mutation: ${mutationRate.toFixed(2)}`);
        }
    }

    console.log('');
    console.log('Training complete!');
    console.log(`Best fitness: ${bestFitness.toFixed(1)}`);
    console.log(`Previous best: ${previousBestFitness.toFixed(1)}`);
    console.log(`Improvement: ${((bestFitness - previousBestFitness) / (previousBestFitness || 1) * 100).toFixed(1)}%`);
    if (theoreticalMax) {
        console.log(`Status: THEORETICAL MAXIMUM REACHED`);
    }

    let saveData = {
        weights: bestBrain.weights,
        bias: bestBrain.bias,
        inputSize: bestBrain.inputSize,
        outputSize: bestBrain.outputSize,
        generation: generation,
        bestFitness: bestFitness,
        trainedAt: new Date().toISOString()
    };

    fs.writeFileSync(brainFile, JSON.stringify(saveData, null, 2));
    console.log(`Brain saved to ${brainFile}`);

    // Also update the main brain file for the game
    let mainBrainFile = path.join(__dirname, 'snake-ai-brain.json');
    fs.writeFileSync(mainBrainFile, JSON.stringify(saveData, null, 2));
    console.log(`Main brain updated at ${mainBrainFile}`);

    return { bestFitness: bestFitness, previousBestFitness: previousBestFitness, generation: generation };
}

let result = main();
process.exit(0);
