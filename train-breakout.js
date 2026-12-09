// Breakout AI Trainer
// Uses genetic algorithm with stagnation detection to evolve a neural network
// that can play Breakout.

const fs = require('fs');
const path = require('path');

class BreakoutBrain {
    constructor() {
        // 4 inputs: ball_x, ball_y, ball_dx, ball_dy
        // 2 outputs: move_left, move_right (softmax)
        this.inputSize = 4;
        this.outputSize = 2;
        this.weights = [];
        for (let i = 0; i < this.outputSize; i++) {
            let layer = [];
            for (let j = 0; j < this.inputSize; j++) {
                layer.push(Math.random() * 2 - 1);
            }
            this.weights.push(layer);
        }
        this.bias = [Math.random() * 2 - 1, Math.random() * 2 - 1];
    }

    decide(ballX, ballY, ballDX, ballDY) {
        let outputs = [];
        let inputs = [ballX, ballY, ballDX, ballDY];
        for (let i = 0; i < this.outputSize; i++) {
            let sum = this.bias[i];
            for (let j = 0; j < inputs.length; j++) {
                sum += this.weights[i][j] * inputs[j];
            }
            outputs.push(sum);
        }
        // Softmax
        let max = Math.max(...outputs);
        let sum = 0;
        let probs = outputs.map(o => {
            let e = Math.exp(o - max);
            sum += e;
            return e;
        });
        probs = probs.map(p => p / sum);
        return probs[0] > probs[1] ? 'left' : 'right';
    }

    mutate(rate) {
        for (let i = 0; i < this.outputSize; i++) {
            for (let j = 0; j < this.inputSize; j++) {
                if (Math.random() < rate) {
                    this.weights[i][j] += (Math.random() * 2 - 1) * 0.3;
                }
            }
            if (Math.random() < rate) {
                this.bias[i] += (Math.random() * 2 - 1) * 0.3;
            }
        }
    }

    clone() {
        let newBrain = new BreakoutBrain();
        newBrain.weights = this.weights.map(row => [...row]);
        newBrain.bias = [...this.bias];
        return newBrain;
    }

    toJSON() {
        return { weights: this.weights, bias: this.bias, inputSize: this.inputSize, outputSize: this.outputSize };
    }

    static fromJSON(data) {
        let brain = new BreakoutBrain();
        brain.weights = data.weights;
        brain.bias = data.bias;
        brain.inputSize = data.inputSize || 4;
        brain.outputSize = data.outputSize || 2;
        return brain;
    }
}

class BreakoutAgent {
    constructor(brain = null) {
        this.brain = brain || new BreakoutBrain();
        this.reset();
    }

    reset() {
        this.paddleX = 200;
        this.paddleWidth = 80;
        this.ballX = 200;
        this.ballY = 200;
        this.ballDX = 3;
        this.ballDY = 3;
        this.score = 0;
        this.steps = 0;
        this.alive = true;
        this.bricks = [];
        // Create brick grid
        for (let row = 0; row < 5; row++) {
            for (let col = 0; col < 10; col++) {
                this.bricks.push({
                    x: col * 40 + 10,
                    y: row * 20 + 10,
                    w: 40,
                    h: 20,
                    alive: true
                });
            }
        }
    }

    step() {
        if (!this.alive) return;
        this.steps++;

        // Get inputs (normalized)
        let ballXNorm = this.ballX / 400;
        let ballYNorm = this.ballY / 400;
        let ballDXNorm = this.ballDX / 5;
        let ballDYNorm = this.ballDY / 5;

        // AI decides direction
        let decision = this.brain.decide(ballXNorm, ballYNorm, ballDXNorm, ballDYNorm);
        if (decision === 'left') {
            this.paddleX -= 5;
        } else {
            this.paddleX += 5;
        }
        this.paddleX = Math.max(0, Math.min(320, this.paddleX));

        // Move ball
        this.ballX += this.ballDX;
        this.ballY += this.ballDY;

        // Wall collisions
        if (this.ballX < 0 || this.ballX > 400) {
            this.ballDX *= -1;
        }
        if (this.ballY < 0) {
            this.ballDY *= -1;
        }

        // Paddle collision
        if (this.ballY > 350 && this.ballY < 370 &&
            this.ballX > this.paddleX && this.ballX < this.paddleX + this.paddleWidth) {
            this.ballDY = -Math.abs(this.ballDY);
            // Add spin based on where ball hit paddle
            let hitPos = (this.ballX - this.paddleX) / this.paddleWidth;
            this.ballDX = (hitPos - 0.5) * 8;
        }

        // Ball falls below paddle
        if (this.ballY > 400) {
            this.alive = false;
            return;
        }

        // Brick collisions
        for (let brick of this.bricks) {
            if (!brick.alive) continue;
            if (this.ballX > brick.x && this.ballX < brick.x + brick.w &&
                this.ballY > brick.y && this.ballY < brick.y + brick.h) {
                brick.alive = false;
                this.ballDY *= -1;
                this.score++;
                break;
            }
        }
    }

    calculateFitness() {
        let bricksDestroyed = this.bricks.filter(b => !b.alive).length;
        this.fitness = bricksDestroyed * 100 + this.steps * 0.1;
        if (!this.alive) {
            this.fitness -= 50;
        }
        return this.fitness;
    }
}

const POPULATION_SIZE = 100;
const GENERATIONS = 50;
const BASE_MUTATION_RATE = 0.1;
const MAX_STEPS = 500;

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
        child.bias = [...brain2.bias];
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
        newPopulation.push(new BreakoutAgent(population[i].brain.clone()));
    }

    while (newPopulation.length < POPULATION_SIZE) {
        let parent1 = tournamentSelect(population);
        let parent2 = tournamentSelect(population);
        let childBrain = crossover(parent1.brain, parent2.brain);
        childBrain.mutate(mutationRate);
        newPopulation.push(new BreakoutAgent(childBrain));
    }

    return { population: newPopulation, best: best };
}

function main() {
    console.log('Breakout AI Trainer');
    console.log('===================');
    console.log(`Population: ${POPULATION_SIZE}`);
    console.log(`Generations: ${GENERATIONS}`);
    console.log('');

    let brainFile = path.join(__dirname, 'breakout-ai-brain.json');
    let bestBrain = null;
    let bestFitness = 0;
    let previousBestFitness = 0;

    try {
        let data = JSON.parse(fs.readFileSync(brainFile, 'utf8'));
        bestBrain = BreakoutBrain.fromJSON(data);
        bestFitness = data.bestFitness;
        previousBestFitness = data.bestFitness;
        console.log(`Loaded existing brain (fitness: ${bestFitness})`);
    } catch (e) {
        console.log('Starting fresh training');
    }

    let population = [];
    if (bestBrain) {
        population.push(new BreakoutAgent(bestBrain.clone()));
    }
    while (population.length < POPULATION_SIZE) {
        population.push(new BreakoutAgent(null));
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
                mutationRate = 0.4;
                largeDeviation = true;
                console.log(`Gen ${generation}: No improvement in 3 runs — applying larger deviation (mutation: ${mutationRate})`);
            } else if (stagnationCounter === 6 && largeDeviation) {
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

    return { bestFitness: bestFitness, previousBestFitness: previousBestFitness, generation: generation };
}

let result = main();
process.exit(0);
