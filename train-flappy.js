// Flappy Bird AI Trainer
// Uses genetic algorithm with stagnation detection (same approach as Snake AI)
// to evolve a neural network that can play Flappy Bird.

const fs = require('fs');
const path = require('path');

class FlappyBrain {
    constructor() {
        // 4 inputs: bird_y, pipe_gap_y, pipe_distance, bird_velocity
        // 1 output: flap (sigmoid)
        this.inputSize = 4;
        this.outputSize = 1;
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

    decide(birdY, gapY, pipeDist, velocity) {
        let sum = this.bias;
        let inputs = [birdY, gapY, pipeDist, velocity];
        for (let j = 0; j < inputs.length; j++) {
            sum += this.weights[0][j] * inputs[j];
        }
        // Sigmoid
        let prob = 1 / (1 + Math.exp(-sum));
        return prob > 0.5;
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
        let newBrain = new FlappyBrain();
        newBrain.weights = this.weights.map(row => [...row]);
        newBrain.bias = this.bias;
        return newBrain;
    }

    toJSON() {
        return { weights: this.weights, bias: this.bias, inputSize: this.inputSize, outputSize: this.outputSize };
    }

    static fromJSON(data) {
        let brain = new FlappyBrain();
        brain.weights = data.weights;
        brain.bias = data.bias;
        brain.inputSize = data.inputSize || 4;
        brain.outputSize = data.outputSize || 1;
        return brain;
    }
}

class FlappyAgent {
    constructor(brain = null) {
        this.brain = brain || new FlappyBrain();
        this.reset();
    }

    reset() {
        this.birdY = 300;
        this.velocity = 0;
        this.pipeX = 400;
        this.gapY = Math.random() * 200 + 150;
        this.gapSize = 120;
        this.score = 0;
        this.steps = 0;
        this.alive = true;
    }

    step() {
        if (!this.alive) return;
        this.steps++;

        // Get inputs (normalized)
        let birdYNorm = this.birdY / 600;
        let gapYNorm = this.gapY / 600;
        let pipeDistNorm = (this.pipeX - 100) / 400;
        let velNorm = this.velocity / 10;

        // AI decides whether to flap
        let shouldFlap = this.brain.decide(birdYNorm, gapYNorm, pipeDistNorm, velNorm);

        // Apply physics
        if (shouldFlap) {
            this.velocity = -5;
        }
        this.velocity += 0.3; // gravity
        this.birdY += this.velocity;

        // Move pipe
        this.pipeX -= 3;

        // Check collision
        if (this.birdY < 0 || this.birdY > 600) {
            this.alive = false;
            return;
        }

        // Check pipe collision
        if (this.pipeX < 120 && this.pipeX > 60) {
            if (this.birdY < this.gapY - this.gapSize/2 || this.birdY > this.gapY + this.gapSize/2) {
                this.alive = false;
                return;
            }
        }

        // Score
        if (this.pipeX < 100 && this.pipeX > 90) {
            this.score++;
        }

        // New pipe
        if (this.pipeX < -50) {
            this.pipeX = 400;
            this.gapY = Math.random() * 200 + 150;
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
        newPopulation.push(new FlappyAgent(population[i].brain.clone()));
    }

    while (newPopulation.length < POPULATION_SIZE) {
        let parent1 = tournamentSelect(population);
        let parent2 = tournamentSelect(population);
        let childBrain = crossover(parent1.brain, parent2.brain);
        childBrain.mutate(mutationRate);
        newPopulation.push(new FlappyAgent(childBrain));
    }

    return { population: newPopulation, best: best };
}

function main() {
    console.log('Flappy Bird AI Trainer');
    console.log('=====================');
    console.log(`Population: ${POPULATION_SIZE}`);
    console.log(`Generations: ${GENERATIONS}`);
    console.log('');

    let brainFile = path.join(__dirname, 'flappy-ai-brain.json');
    let bestBrain = null;
    let bestFitness = 0;
    let previousBestFitness = 0;

    try {
        let data = JSON.parse(fs.readFileSync(brainFile, 'utf8'));
        bestBrain = FlappyBrain.fromJSON(data);
        bestFitness = data.bestFitness;
        previousBestFitness = data.bestFitness;
        console.log(`Loaded existing brain (fitness: ${bestFitness})`);
    } catch (e) {
        console.log('Starting fresh training');
    }

    let population = [];
    if (bestBrain) {
        population.push(new FlappyAgent(bestBrain.clone()));
    }
    while (population.length < POPULATION_SIZE) {
        population.push(new FlappyAgent(null));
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
