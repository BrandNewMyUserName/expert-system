const express = require('express');
const path = require('path');
const { ExpertSystem } = require('./expert-system');

const app = express();
const port = 3000;

app.use(express.json());
app.use(express.static('public'));

// API endpoint для встановлення початкового стану
app.post('/api/set-state', (req, res) => {
    const expertSystem = new ExpertSystem();
    expertSystem.setInitialState(req.body);
    
    // Зберігаємо систему в сесії (спрощено - в пам'яті)
    req.app.locals.expertSystem = expertSystem;
    
    res.json({
        success: true,
        facts: expertSystem.getFacts()
    });
});

// API endpoint для запуску вирішувача
app.post('/api/solve', (req, res) => {
    const expertSystem = req.app.locals.expertSystem || new ExpertSystem();
    
    if (req.body.initialState) {
        expertSystem.setInitialState(req.body.initialState);
    }
    
    const result = expertSystem.solve();
    
    res.json({
        success: true,
        goalReached: result.goalReached,
        iterations: result.iterations,
        finalFacts: expertSystem.getFacts(),
        log: result.log
    });
});

// API endpoint для отримання поточного стану
app.get('/api/state', (req, res) => {
    const expertSystem = req.app.locals.expertSystem || new ExpertSystem();
    res.json({
        facts: expertSystem.getFacts(),
        goalReached: expertSystem.isGoalReached()
    });
});

// API endpoint для отримання правил
app.get('/api/rules', (req, res) => {
    const expertSystem = req.app.locals.expertSystem || new ExpertSystem();
    res.json({
        success: true,
        rules: expertSystem.getRulesForSave()
    });
});

// API endpoint для встановлення правил
app.post('/api/rules', (req, res) => {
    try {
        const expertSystem = req.app.locals.expertSystem || new ExpertSystem();
        expertSystem.setRules(req.body.rules);
        req.app.locals.expertSystem = expertSystem;
        
        res.json({
            success: true,
            rules: expertSystem.getRulesForSave()
        });
    } catch (error) {
        res.status(400).json({
            success: false,
            error: error.message
        });
    }
});

// API endpoint для валідації виразу
app.post('/api/validate-expression', (req, res) => {
    const { LogicParser } = require('./expert-system');
    const { expression } = req.body;
    
    const validation = LogicParser.validate(expression);
    res.json(validation);
});

app.listen(port, () => {
    console.log(`Сервер запущено на http://localhost:${port}`);
});

