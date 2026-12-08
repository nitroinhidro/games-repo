const fs = require('fs');

// SnakeBrain: 3 inputs (food_left, food_right, food_ahead), 3 outputs (left, right, straight)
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
}

class SnakeAgent {
    constructor(brain = null) {
        this.brain = brain || new SnakeBrain();
        this.snake = [{x: 10, y: 10}, {x: 9, y: 10}, {x: 8, y: 10}];
        this.direction = {x: 1, y: 0};
        this.score = 0;
        this.foodEaten = 0;
        this.alive = true;
        this.steps = 0;
        this.fitness = 0;
        this.cols = 20;
        this.rows = 20;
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

// Training parameters
let populationSize = 50;
let mutationRate = 0.1;
let generations = 50;
let bestFitness = 0;
let population = [];
let bestBrain = null;

// Adaptive mutation: decrease mutation rate as fitness improves
function getAdaptiveMutationRate() {
    if (bestFitness < 500) return 0.15;
    if (bestFitness < 1000) return 0.1;
    if (bestFitness < 1500) return 0.08;
    if (bestFitness < 2000) return 0.06;
    return 0.04;
}

function initPopulation() {
    population = [];
    // Try to load existing brain
    let existingBrain = null;
    try {
        const brainData = JSON.parse(fs.readFileSync('/opt/data/public/games-repo/snake-ai-brain.json', 'utf8'));
        existingBrain = new SnakeBrain();
        existingBrain.weights = brainData.weights;
        existingBrain.bias = brainData.bias;
        bestFitness = brainData.bestFitness;
        bestBrain = existingBrain;
        console.log(`Loaded existing brain: gen ${brainData.generation}, fitness ${brainData.bestFitness}`);
    } catch (e) {
        console.log('No existing brain found, starting fresh');
    }
    
    for (let i = 0; i < populationSize; i++) {
        if (existingBrain && i === 0) {
            // Seed with best known brain
            population.push(new SnakeAgent(existingBrain.clone()));
        } else {
            population.push(new SnakeAgent());
        }
    }
}

function tournamentSelect() {
    let k = 3;
    let best = null;
    for (let i = 0; i < k; i++) {
        let candidate = population[Math.floor(Math.random() * populationSize)];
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
    let maxSteps = 200;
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
        bestBrain = population[0].brain;
    }
    
    let eliteCount = Math.floor(populationSize * 0.2);
    let newPopulation = [];
    
    for (let i = 0; i < eliteCount; i++) {
        newPopulation.push(new SnakeAgent(population[i].brain.clone()));
    }
    
    while (newPopulation.length < populationSize) {
        let parent1 = tournamentSelect();
        let parent2 = tournamentSelect();
        let childBrain = crossover(parent1.brain, parent2.brain);
        childBrain.mutate(getAdaptiveMutationRate());
        newPopulation.push(new SnakeAgent(childBrain));
    }
    
    population = newPopulation;
}

function saveBrain() {
    let brainData = {
        weights: bestBrain.weights,
        bias: bestBrain.bias,
        generation: generations,
        bestFitness: bestFitness,
        trainedAt: new Date().toISOString()
    };
    fs.writeFileSync('/opt/data/public/games-repo/snake-ai-brain.json', JSON.stringify(brainData, null, 2));
}

// Main training loop
console.log('Starting Snake AI training...');
console.log(`Population: ${populationSize}, Generations: ${generations}`);
console.log('');

initPopulation();

let prevBest = bestFitness;
for (let gen = 1; gen <= generations; gen++) {
    trainGeneration();
    
    if (gen % 10 === 0 || gen === generations) {
        console.log(`Gen ${gen}: best fitness = ${bestFitness.toFixed(1)}, mutation rate = ${getAdaptiveMutationRate()}`);
    }
}

console.log('');
console.log(`Training complete!`);
console.log(`Previous best: ${prevBest.toFixed(1)}`);
console.log(`New best: ${bestFitness.toFixed(1)}`);

if (bestFitness > prevBest) {
    console.log(`Improvement: ${(bestFitness - prevBest).toFixed(1)}`);
    saveBrain();
    console.log('Brain saved to snake-ai-brain.json');
} else {
    console.log('No improvement over previous best');
}
