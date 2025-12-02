// Глобальні змінні
let currentTemperature = 20; // Поточна температура
let minTemp = 35;
let maxTemp = 45;
let stepSize = 2;
let hotValveLevel = 0;
let coldValveLevel = 0;
let isSimulating = false;
let isManualMode = false;
let currentStep = 0;
let simulationLog = [];

// Факти системи
let facts = {
    f1: false, // вентиль гарячої води відкритий
    f2: false, // вентиль холодної води відкритий
    f3: false, // вентиль гарячої води повністю відкритий
    f4: false, // вентиль холодної води повністю відкритий
    f5: false, // вода гаряча
    f6: false, // вода холодна
    f7: false, // вода тепла (цільовий стан)
    f8: 1      // крок відкриття вентиля
};

// Правила системи
let rules = [
    {
        no: 1,
        condition: 'f1∧f5',
        rule: '¬f4∧¬f7',
        action: 'ВідкритиВентильХолодноїВодиНа'
    },
    {
        no: 2,
        condition: 'f2∧f6',
        rule: '¬f3∧¬f7',
        action: 'ВідкритиВентильГарячоїВодиНа'
    },
    {
        no: 3,
        condition: 'f1∧f2∧f5',
        rule: 'f3∧¬f7',
        action: 'ЗакритиВентильГарячоїВоди'
    },
    {
        no: 4,
        condition: 'f1∧f2∧f6',
        rule: 'f4∧¬f7',
        action: 'ЗакритиВентильХолодноїВоди'
    }
];

// Парсер логічних виразів
function parseExpression(expression, facts) {
    if (!expression || typeof expression !== 'string') {
        return false;
    }

    let expr = expression
        .replace(/\s+/g, '')
        .replace(/∧/g, '&&')
        .replace(/∨/g, '||')
        .replace(/¬/g, '!')
        .replace(/AND/gi, '&&')
        .replace(/OR/gi, '||')
        .replace(/NOT/gi, '!');

    for (let i = 8; i >= 1; i--) {
        const factKey = `f${i}`;
        const factValue = facts[factKey];
        const regex = new RegExp(`\\bf${i}\\b`, 'g');
        const value = factValue === true ? 'true' : (factValue === false ? 'false' : String(factValue));
        expr = expr.replace(regex, value);
    }

    try {
        const result = Function(`"use strict"; return (${expr})`)();
        return Boolean(result);
    } catch (e) {
        console.error('Помилка парсингу виразу:', expression, e);
        return false;
    }
}

// Оновити факти на основі стану вентилів та температури (автоматичне оновлення)
function updateFactsFromState() {
    // Оновити факти на основі поточного стану системи
    facts.f1 = hotValveLevel > 0;
    facts.f2 = coldValveLevel > 0;
    facts.f3 = hotValveLevel === 10;
    facts.f4 = coldValveLevel === 10;
    facts.f5 = currentTemperature > maxTemp;
    facts.f6 = currentTemperature < minTemp;
    facts.f7 = currentTemperature >= minTemp && currentTemperature <= maxTemp;
    facts.f8 = parseInt(document.getElementById('fact-f8').value) || 1;
    
    // Оновити UI фактів
    document.getElementById('fact-f1').checked = facts.f1;
    document.getElementById('fact-f2').checked = facts.f2;
    document.getElementById('fact-f3').checked = facts.f3;
    document.getElementById('fact-f4').checked = facts.f4;
    document.getElementById('fact-f5').checked = facts.f5;
    document.getElementById('fact-f6').checked = facts.f6;
    document.getElementById('fact-f7').checked = facts.f7;
}

// Оновити факти з UI (коли користувач змінює їх вручну)
function updateFactsFromUI() {
    facts.f1 = document.getElementById('fact-f1').checked;
    facts.f2 = document.getElementById('fact-f2').checked;
    facts.f3 = document.getElementById('fact-f3').checked;
    facts.f4 = document.getElementById('fact-f4').checked;
    facts.f5 = document.getElementById('fact-f5').checked;
    facts.f6 = document.getElementById('fact-f6').checked;
    facts.f7 = document.getElementById('fact-f7').checked;
    facts.f8 = parseInt(document.getElementById('fact-f8').value) || 1;
}

// Застосувати факти до стану системи
function applyFactsToSystem() {
    // Оновити факти з UI
    updateFactsFromUI();
    
    // Застосувати факти до вентилів
    if (facts.f3) {
        hotValveLevel = 10;
    } else if (facts.f1) {
        hotValveLevel = Math.max(1, hotValveLevel || 5);
    } else {
        hotValveLevel = 0;
    }
    
    if (facts.f4) {
        coldValveLevel = 10;
    } else if (facts.f2) {
        coldValveLevel = Math.max(1, coldValveLevel || 5);
    } else {
        coldValveLevel = 0;
    }
    
    // Застосувати факти до температури
    if (facts.f5) {
        // Вода гаряча - встановити температуру вище максимуму
        currentTemperature = maxTemp + 5;
    } else if (facts.f6) {
        // Вода холодна - встановити температуру нижче мінімуму
        currentTemperature = minTemp - 5;
    } else if (facts.f7) {
        // Вода тепла - встановити температуру в діапазоні
        currentTemperature = (minTemp + maxTemp) / 2;
    }
    // Якщо жоден факт не встановлений, залишити поточну температуру
    
    // Оновити UI
    document.getElementById('hot-valve-level').value = hotValveLevel;
    document.getElementById('cold-valve-level').value = coldValveLevel;
    document.getElementById('hot-valve-value').textContent = hotValveLevel;
    document.getElementById('cold-valve-value').textContent = coldValveLevel;
    document.getElementById('current-temp-input').value = currentTemperature.toFixed(1);
    
    updateVisualization();
    
    // Показати повідомлення
    const statusEl = document.getElementById('simulation-status');
    if (statusEl) {
        statusEl.innerHTML = '<p style="color: #28a745;">✓ Факти застосовано до системи!</p>';
        setTimeout(() => {
            if (!isSimulating && !isManualMode) {
                statusEl.innerHTML = '';
            }
        }, 2000);
    }
}

// Виконати дію правила
function executeAction(action) {
    const step = facts.f8;
    let changes = [];
    const oldHotLevel = hotValveLevel;
    const oldColdLevel = coldValveLevel;
    const oldTemp = currentTemperature;
    
    switch(action) {
        case 'ВідкритиВентильХолодноїВодиНа':
            if (coldValveLevel < 10) {
                coldValveLevel = Math.min(10, coldValveLevel + step);
                changes.push(`Відкрито вентиль холодної води на ${step} (рівень: ${coldValveLevel}/10)`);
            }
            break;
        case 'ВідкритиВентильГарячоїВодиНа':
            if (hotValveLevel < 10) {
                hotValveLevel = Math.min(10, hotValveLevel + step);
                changes.push(`Відкрито вентиль гарячої води на ${step} (рівень: ${hotValveLevel}/10)`);
            }
            break;
        case 'ЗакритиВентильГарячоїВоди':
            if (hotValveLevel > 0) {
                hotValveLevel = Math.max(0, hotValveLevel - step);
                changes.push(`Закрито вентиль гарячої води на ${step} (рівень: ${hotValveLevel}/10)`);
            }
            break;
        case 'ЗакритиВентильХолодноїВоди':
            if (coldValveLevel > 0) {
                coldValveLevel = Math.max(0, coldValveLevel - step);
                changes.push(`Закрито вентиль холодної води на ${step} (рівень: ${coldValveLevel}/10)`);
            }
            break;
    }
    
    // Оновити температуру на основі змін вентилів
    const baseTemp = parseFloat(document.getElementById('current-temp-input').value) || currentTemperature;
    const tempChange = (hotValveLevel - oldHotLevel) * stepSize - (coldValveLevel - oldColdLevel) * stepSize;
    currentTemperature = baseTemp + tempChange;
    
    if (Math.abs(oldTemp - currentTemperature) > 0.1) {
        changes.push(`Температура змінена: ${oldTemp.toFixed(1)}°C → ${currentTemperature.toFixed(1)}°C`);
    }
    
    // Оновити слайдери та поля
    document.getElementById('hot-valve-level').value = hotValveLevel;
    document.getElementById('cold-valve-level').value = coldValveLevel;
    document.getElementById('hot-valve-value').textContent = hotValveLevel;
    document.getElementById('cold-valve-value').textContent = coldValveLevel;
    document.getElementById('current-temp-input').value = currentTemperature.toFixed(1);
    
    // Оновити факти та візуалізацію
    updateFactsFromState();
    updateVisualization();
    
    return changes;
}

// Знайти та виконати наступне правило
function findAndExecuteRule() {
    // Оновити правила з UI (користувач міг їх змінити)
    updateRulesFromUI();
    
    // Оновити факти на основі поточного стану (для перевірки правил)
    updateFactsFromState();
    
    // Перевірити, чи досягнуто цільовий стан
    if (facts.f7) {
        return { 
            executed: false, 
            message: 'Вода досягла комфортної температури! Моделяція завершена успішно.' 
        };
    }
    
    // Перевірити правила в порядку їх пріоритету
    for (let rule of rules) {
        // Перевірити умову правила (Блок А)
        const conditionCheck = parseExpression(rule.condition, facts);
        // Перевірити правило використання (Блок Р)
        const ruleCheck = parseExpression(rule.rule, facts);
        
        // Якщо обидві умови виконуються, застосувати правило
        if (conditionCheck && ruleCheck) {
            const changes = executeAction(rule.action);
            
            // Оновити факти після виконання дії
            updateFactsFromState();
            
            return {
                executed: true,
                rule: rule.no,
                action: rule.action,
                changes: changes,
                message: `Система виконала дію для досягнення комфортної температури`
            };
        }
    }
    
    // Якщо жодне правило не може бути застосоване
    let reasons = [];
    if (currentTemperature < minTemp) {
        reasons.push('вода занадто холодна');
    } else if (currentTemperature > maxTemp) {
        reasons.push('вода занадто гаряча');
    }
    
    if (hotValveLevel === 0 && coldValveLevel === 0) {
        reasons.push('обидва вентилі закриті');
    }
    
    const reasonText = reasons.length > 0 ? ` (${reasons.join(', ')})` : '';
    return { 
        executed: false, 
        message: `Наразі не можна застосувати жодне правило${reasonText}.` 
    };
}

// Оновити правила з UI
function updateRulesFromUI() {
    // Оновити всі правила з UI
    const rulesList = document.querySelectorAll('.rule-item-editable');
    const newRules = [];
    
    rulesList.forEach((ruleEl) => {
        // Знайти номер правила з заголовка
        const header = ruleEl.querySelector('.rule-header strong');
        let ruleNo = 1;
        if (header) {
            const match = header.textContent.match(/Правило (\d+)/);
            if (match) {
                ruleNo = parseInt(match[1]);
            }
        }
        
        const conditionEl = ruleEl.querySelector(`#rule-${ruleNo}-condition`);
        const ruleEl_input = ruleEl.querySelector(`#rule-${ruleNo}-rule`);
        const actionEl = ruleEl.querySelector(`#rule-${ruleNo}-action`);
        
        if (conditionEl && ruleEl_input && actionEl) {
            newRules.push({
                no: ruleNo,
                condition: conditionEl.value.trim(),
                rule: ruleEl_input.value.trim(),
                action: actionEl.value
            });
        }
    });
    
    // Оновити масив правил
    rules = newRules.sort((a, b) => a.no - b.no);
}

// Оновити описи правил
function updateRuleDescriptions() {
    const rulesList = document.querySelectorAll('.rule-item-editable');
    
    rulesList.forEach((ruleEl) => {
        // Знайти номер правила
        const header = ruleEl.querySelector('.rule-header strong');
        let ruleNo = 1;
        if (header) {
            const match = header.textContent.match(/Правило (\d+)/);
            if (match) {
                ruleNo = parseInt(match[1]);
            }
        }
        
        const conditionEl = document.getElementById(`rule-${ruleNo}-condition`);
        const ruleEl_input = document.getElementById(`rule-${ruleNo}-rule`);
        const actionEl = document.getElementById(`rule-${ruleNo}-action`);
        const descEl = ruleEl.querySelector('.rule-description');
        
        if (conditionEl && ruleEl_input && actionEl && descEl) {
            descEl.textContent = `ЯКЩО (${conditionEl.value}) І (${ruleEl_input.value}) ТОДІ ${actionEl.value}`;
        }
    });
}

// Ініціалізація
document.addEventListener('DOMContentLoaded', () => {
    // Налаштування подій для слайдерів
    const hotSlider = document.getElementById('hot-valve-level');
    const coldSlider = document.getElementById('cold-valve-level');
    
    hotSlider.addEventListener('input', (e) => {
        hotValveLevel = parseInt(e.target.value);
        document.getElementById('hot-valve-value').textContent = hotValveLevel;
        updateFactsFromState();
        updateVisualization();
    });
    
    coldSlider.addEventListener('input', (e) => {
        coldValveLevel = parseInt(e.target.value);
        document.getElementById('cold-valve-value').textContent = coldValveLevel;
        updateFactsFromState();
        updateVisualization();
    });
    
    // Налаштування поточної температури
    document.getElementById('current-temp-input').addEventListener('input', (e) => {
        currentTemperature = parseFloat(e.target.value) || 20;
        updateFactsFromState();
        updateVisualization();
    });
    
    // Налаштування діапазону температури
    document.getElementById('min-temp').addEventListener('input', (e) => {
        minTemp = parseInt(e.target.value);
        updateFactsFromState();
        checkTemperatureStatus();
    });
    
    document.getElementById('max-temp').addEventListener('input', (e) => {
        maxTemp = parseInt(e.target.value);
        updateFactsFromState();
        checkTemperatureStatus();
    });
    
    // Налаштування кроку
    document.getElementById('step-size').addEventListener('input', (e) => {
        stepSize = parseFloat(e.target.value);
        updateVisualization();
    });
    
    // Налаштування фактів (тільки для відображення, застосування через кнопку)
    for (let i = 1; i <= 8; i++) {
        const factEl = document.getElementById(`fact-f${i}`);
        if (factEl && i !== 7) { // f7 не можна змінювати вручну
            factEl.addEventListener('change', () => {
                // Факти оновлюються, але не застосовуються автоматично
                // Користувач має натиснути "Застосувати факти"
            });
        }
    }
    
    // Налаштування правил (динамічно для всіх правил)
    function setupRuleListeners() {
        const rulesList = document.querySelectorAll('.rule-item-editable');
        rulesList.forEach((ruleEl) => {
            const header = ruleEl.querySelector('.rule-header strong');
            let ruleNo = 1;
            if (header) {
                const match = header.textContent.match(/Правило (\d+)/);
                if (match) {
                    ruleNo = parseInt(match[1]);
                }
            }
            
            const conditionEl = document.getElementById(`rule-${ruleNo}-condition`);
            const ruleEl_input = document.getElementById(`rule-${ruleNo}-rule`);
            const actionEl = document.getElementById(`rule-${ruleNo}-action`);
            
            if (conditionEl) {
                conditionEl.removeEventListener('input', updateRuleDescriptions);
                conditionEl.addEventListener('input', updateRuleDescriptions);
            }
            if (ruleEl_input) {
                ruleEl_input.removeEventListener('input', updateRuleDescriptions);
                ruleEl_input.addEventListener('input', updateRuleDescriptions);
            }
            if (actionEl) {
                actionEl.removeEventListener('change', updateRuleDescriptions);
                actionEl.addEventListener('change', updateRuleDescriptions);
            }
        });
    }
    
    setupRuleListeners();
    
    // Спостерігач для нових правил
    const observer = new MutationObserver(() => {
        setupRuleListeners();
    });
    
    const rulesListEl = document.getElementById('rules-list');
    if (rulesListEl) {
        observer.observe(rulesListEl, { childList: true });
    }
    
    updateFactsFromState();
    updateVisualization();
    updateRuleDescriptions();
});

// Розрахунок температури
function calculateTemperature() {
    const baseTemp = parseFloat(document.getElementById('current-temp-input').value) || 20;
    return baseTemp + (hotValveLevel * stepSize) - (coldValveLevel * stepSize);
}

// Оновити візуалізацію
function updateVisualization() {
    // Оновити рівні вентилів
    document.getElementById('hot-level-indicator').textContent = `${hotValveLevel}/10`;
    document.getElementById('cold-level-indicator').textContent = `${coldValveLevel}/10`;
    
    // Оновити ручки вентилів
    const hotHandle = document.getElementById('hot-handle-viz');
    const coldHandle = document.getElementById('cold-handle-viz');
    
    if (hotValveLevel === 0) {
        hotHandle.style.transform = 'rotate(0deg)';
    } else if (hotValveLevel === 10) {
        hotHandle.style.transform = 'rotate(180deg)';
        hotHandle.style.background = 'linear-gradient(135deg, #155724 0%, #28a745 100%)';
    } else {
        hotHandle.style.transform = `rotate(${hotValveLevel * 18}deg)`;
        hotHandle.style.background = 'linear-gradient(135deg, #28a745 0%, #20c997 100%)';
    }
    
    if (coldValveLevel === 0) {
        coldHandle.style.transform = 'rotate(0deg)';
    } else if (coldValveLevel === 10) {
        coldHandle.style.transform = 'rotate(180deg)';
        coldHandle.style.background = 'linear-gradient(135deg, #004085 0%, #007bff 100%)';
    } else {
        coldHandle.style.transform = `rotate(${coldValveLevel * 18}deg)`;
        coldHandle.style.background = 'linear-gradient(135deg, #007bff 0%, #17a2b8 100%)';
    }
    
    // Оновити струмені води
    const hotStream = document.getElementById('hot-stream-viz');
    const coldStream = document.getElementById('cold-stream-viz');
    
    if (hotValveLevel > 0) {
        hotStream.classList.add('active');
        hotStream.style.width = `${8 + hotValveLevel * 0.4}px`;
    } else {
        hotStream.classList.remove('active');
    }
    
    if (coldValveLevel > 0) {
        coldStream.classList.add('active');
        coldStream.style.width = `${8 + coldValveLevel * 0.4}px`;
    } else {
        coldStream.classList.remove('active');
    }
    
    // Оновити температуру та стан води
    currentTemperature = calculateTemperature();
    updateWaterDisplay();
}

// Оновити відображення води
function updateWaterDisplay() {
    const bathtubWater = document.getElementById('bathtub-water');
    const tempDisplay = document.getElementById('temp-display');
    const tempStatusBadge = document.getElementById('temp-status-badge');
    const currentTempSpan = document.getElementById('current-temp');
    const tempStatusSpan = document.getElementById('temp-status');
    
    tempDisplay.textContent = `${Math.round(currentTemperature)}°C`;
    currentTempSpan.textContent = `${Math.round(currentTemperature)}°C`;
    
    // Визначити стан води
    let status = '';
    let statusClass = '';
    
    if (currentTemperature < minTemp) {
        status = 'Холодна';
        statusClass = 'cold';
    } else if (currentTemperature > maxTemp) {
        status = 'Гаряча';
        statusClass = 'hot';
    } else {
        status = 'Тепла ✓';
        statusClass = 'warm';
    }
    
    tempStatusBadge.textContent = status;
    tempStatusSpan.textContent = status;
    
    // Оновити клас води в ванній
    bathtubWater.className = 'bathtub-water ' + statusClass;
    
    // Оновити висоту води
    const waterHeight = Math.min(70, 20 + (hotValveLevel + coldValveLevel) * 2.5);
    bathtubWater.style.height = `${waterHeight}%`;
}

// Перевірити статус температури
function checkTemperatureStatus() {
    updateWaterDisplay();
}

// Автоматична моделяція
async function startAutomatic() {
    if (isSimulating) return;
    isSimulating = true;
    isManualMode = false;
    simulationLog = [];
    currentStep = 0;
    
    document.getElementById('btn-automatic').disabled = true;
    document.getElementById('btn-manual').disabled = true;
    document.getElementById('btn-next').disabled = true;
    
    const statusEl = document.getElementById('simulation-status');
    statusEl.innerHTML = '<p>Автоматична моделяція запущена...</p>';
    
    // Очистити пояснення
    document.getElementById('simulation-changes').innerHTML = '<p>Під час виконання моделяції система автоматично аналізує поточний стан та застосовує необхідні дії для досягнення комфортної температури води.</p>';
    document.getElementById('detailed-changes').innerHTML = '<h4>Історія змін:</h4>';
    
    // Оновити факти на основі поточного стану перед початком
    updateFactsFromState();
    
    let iterations = 0;
    const maxIterations = 50;
    
    while (!facts.f7 && iterations < maxIterations) {
        iterations++;
        currentStep = iterations;
        
        const result = findAndExecuteRule();
        
        if (result.executed) {
            const logEntry = {
                step: iterations,
                rule: result.rule,
                action: result.action,
                changes: result.changes,
                message: result.message
            };
            simulationLog.push(logEntry);
            
            statusEl.innerHTML = `<p><strong>Крок ${iterations}:</strong> ${result.message}</p>`;
            
            // Оновити пояснення
            updateExplanation({ ...result, step: iterations });
            
            await sleep(1000);
        } else {
            statusEl.innerHTML = `<p>${result.message}</p>`;
            break;
        }
    }
    
    if (facts.f7) {
        statusEl.innerHTML = '<p style="color: #28a745; font-weight: bold;">✓ Цільовий стан досягнуто! Вода тепла.</p>';
    } else if (iterations >= maxIterations) {
        statusEl.innerHTML = '<p style="color: #dc3545;">Досягнуто максимальну кількість ітерацій.</p>';
    }
    
    document.getElementById('btn-automatic').disabled = false;
    document.getElementById('btn-manual').disabled = false;
    isSimulating = false;
}

// Ручна моделяція
function startManual() {
    if (isSimulating) return;
    
    isManualMode = true;
    simulationLog = [];
    currentStep = 0;
    
    // Очистити пояснення
    document.getElementById('simulation-changes').innerHTML = '<p>Під час виконання моделяції система автоматично аналізує поточний стан та застосовує необхідні дії для досягнення комфортної температури води.</p>';
    document.getElementById('detailed-changes').innerHTML = '<h4>Історія змін:</h4>';
    
    // Оновити факти на основі поточного стану
    updateFactsFromState();
    
    document.getElementById('btn-automatic').disabled = true;
    document.getElementById('btn-manual').disabled = true;
    document.getElementById('btn-next').disabled = false;
    
    const statusEl = document.getElementById('simulation-status');
    statusEl.innerHTML = '<p>Ручна моделяція активна. Натисніть "Наступний крок" для продовження.</p>';
}

// Наступний крок (ручна моделяція)
function nextStep() {
    if (!isManualMode || isSimulating) return;
    
    if (facts.f7) {
        document.getElementById('simulation-status').innerHTML = '<p style="color: #28a745; font-weight: bold;">✓ Цільовий стан досягнуто! Вода тепла.</p>';
        document.getElementById('btn-next').disabled = true;
        document.getElementById('btn-automatic').disabled = false;
        document.getElementById('btn-manual').disabled = false;
        return;
    }
    
    currentStep++;
    const result = findAndExecuteRule();
    
    if (result.executed) {
        const logEntry = {
            step: currentStep,
            rule: result.rule,
            action: result.action,
            changes: result.changes,
            message: result.message
        };
        simulationLog.push(logEntry);
        
        const statusEl = document.getElementById('simulation-status');
        statusEl.innerHTML = `<p><strong>Крок ${currentStep}:</strong> ${result.message}</p>`;
        
        // Оновити пояснення
        updateExplanation({ ...result, step: currentStep });
    } else {
        document.getElementById('simulation-status').innerHTML = `<p>${result.message}</p>`;
        document.getElementById('btn-next').disabled = true;
        document.getElementById('btn-automatic').disabled = false;
        document.getElementById('btn-manual').disabled = false;
    }
}

// Оновити пояснення моделяції зрозумілою мовою
function updateExplanation(result) {
    const changesEl = document.getElementById('simulation-changes');
    const detailedEl = document.getElementById('detailed-changes');
    
    if (!changesEl || !detailedEl) return;
    
    const stepNum = result.step || currentStep;
    
    if (result.executed && result.changes) {
        // Створити зрозумілий опис змін
        let readableChanges = [];
        let temperatureChange = null;
        let valveChanges = [];
        
        result.changes.forEach(change => {
            if (change.includes('вентиль холодної води')) {
                const match = change.match(/рівень: (\d+)\/10/);
                if (match) {
                    const level = parseInt(match[1]);
                    if (level > 0) {
                        valveChanges.push(`Вентиль холодної води відкрито на ${level} з 10`);
                    } else {
                        valveChanges.push('Вентиль холодної води закрито');
                    }
                }
            } else if (change.includes('вентиль гарячої води')) {
                const match = change.match(/рівень: (\d+)\/10/);
                if (match) {
                    const level = parseInt(match[1]);
                    if (level > 0) {
                        valveChanges.push(`Вентиль гарячої води відкрито на ${level} з 10`);
                    } else {
                        valveChanges.push('Вентиль гарячої води закрито');
                    }
                }
            } else if (change.includes('Температура змінена')) {
                const match = change.match(/(\d+\.?\d*)°C → (\d+\.?\d*)°C/);
                if (match) {
                    const oldTemp = parseFloat(match[1]);
                    const newTemp = parseFloat(match[2]);
                    const diff = newTemp - oldTemp;
                    temperatureChange = {
                        old: oldTemp,
                        new: newTemp,
                        diff: diff
                    };
                }
            }
        });
        
        // Створити зрозумілий опис
        let html = '<div class="change-step">';
        html += `<h4>Крок ${stepNum}</h4>`;
        
        // Описати що сталося
        if (valveChanges.length > 0) {
            html += '<p><strong>Що змінилося:</strong></p><ul>';
            valveChanges.forEach(change => {
                html += `<li>${change}</li>`;
            });
            html += '</ul>';
        }
        
        // Описати вплив на температуру
        if (temperatureChange) {
            html += '<p><strong>Вплив на температуру води:</strong></p>';
            html += '<ul>';
            if (temperatureChange.diff > 0) {
                html += `<li>Температура підвищилася з ${temperatureChange.old.toFixed(1)}°C до ${temperatureChange.new.toFixed(1)}°C</li>`;
                html += `<li>Вода стала теплішою на ${temperatureChange.diff.toFixed(1)}°C</li>`;
            } else if (temperatureChange.diff < 0) {
                html += `<li>Температура знизилася з ${temperatureChange.old.toFixed(1)}°C до ${temperatureChange.new.toFixed(1)}°C</li>`;
                html += `<li>Вода стала холоднішою на ${Math.abs(temperatureChange.diff).toFixed(1)}°C</li>`;
            } else {
                html += `<li>Температура залишилася незмінною: ${temperatureChange.new.toFixed(1)}°C</li>`;
            }
            html += '</ul>';
        }
        
        // Описати поточний стан
        html += '<p><strong>Поточний стан системи:</strong></p><ul>';
        html += `<li>Температура води: <strong>${Math.round(currentTemperature)}°C</strong></li>`;
        html += `<li>Вентиль гарячої води: <strong>${hotValveLevel}/10</strong></li>`;
        html += `<li>Вентиль холодної води: <strong>${coldValveLevel}/10</strong></li>`;
        
        if (currentTemperature >= minTemp && currentTemperature <= maxTemp) {
            html += `<li style="color: #28a745; font-weight: bold;">✓ Вода досягла комфортної температури (${minTemp}°C - ${maxTemp}°C)!</li>`;
        } else if (currentTemperature < minTemp) {
            const diff = minTemp - currentTemperature;
            html += `<li>Вода ще занадто холодна. Потрібно підвищити температуру на ${diff.toFixed(1)}°C</li>`;
            html += `<li>Рекомендація: відкрийте вентиль гарячої води або закрийте вентиль холодної води</li>`;
        } else {
            const diff = currentTemperature - maxTemp;
            html += `<li>Вода занадто гаряча. Потрібно знизити температуру на ${diff.toFixed(1)}°C</li>`;
            html += `<li>Рекомендація: відкрийте вентиль холодної води або закрийте вентиль гарячої води</li>`;
        }
        
        html += '</ul></div>';
        
        changesEl.innerHTML = html;
        
        // Додати до детального опису
        if (detailedEl.innerHTML.includes('Тут буде відображатися')) {
            detailedEl.innerHTML = '<h4>Історія змін:</h4>';
        }
        detailedEl.innerHTML += html;
    } else {
        let html = '<div class="change-step">';
        html += `<h4>Крок ${stepNum}</h4>`;
        html += `<p>${result.message || 'Не вдалося застосувати жодне правило.'}</p>`;
        html += `<p>Поточний стан: температура води ${Math.round(currentTemperature)}°C</p>`;
        html += '</div>';
        
        changesEl.innerHTML = html;
    }
}

// Скинути моделяцію
function resetSimulation() {
    if (isSimulating && !isManualMode) return;
    
    isSimulating = false;
    isManualMode = false;
    currentStep = 0;
    simulationLog = [];
    
    hotValveLevel = 0;
    coldValveLevel = 0;
    currentTemperature = parseFloat(document.getElementById('current-temp-input').value) || 20;
    
    document.getElementById('hot-valve-level').value = 0;
    document.getElementById('cold-valve-level').value = 0;
    document.getElementById('hot-valve-value').textContent = '0';
    document.getElementById('cold-valve-value').textContent = '0';
    
    document.getElementById('btn-automatic').disabled = false;
    document.getElementById('btn-manual').disabled = false;
    document.getElementById('btn-next').disabled = true;
    document.getElementById('simulation-status').innerHTML = '';
    
    // Очистити пояснення
    document.getElementById('simulation-changes').innerHTML = '<p>Під час виконання моделяції система автоматично аналізує поточний стан та застосовує необхідні дії для досягнення комфортної температури води.</p>';
    document.getElementById('detailed-changes').innerHTML = '<p>Тут буде відображатися детальний опис всіх змін, що відбулися під час моделяції.</p>';
    
    updateFactsFromState();
    updateVisualization();
}

// Допоміжна функція для затримки
function sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

// Перемикач пояснень
function toggleExplanation() {
    const section = document.querySelector('.explanation-section');
    section.classList.toggle('collapsed');
}

// Перемикач правил та фактів
function toggleRulesFacts() {
    const section = document.querySelector('.rules-facts-section');
    section.classList.toggle('collapsed');
}

// Додати нове правило
function addNewRule() {
    const rulesList = document.getElementById('rules-list');
    
    // Знайти максимальний номер правила
    let maxRuleNo = 0;
    rules.forEach(r => {
        if (r.no > maxRuleNo) maxRuleNo = r.no;
    });
    const newRuleNo = maxRuleNo + 1;
    
    const ruleDiv = document.createElement('div');
    ruleDiv.className = 'rule-item-editable';
    ruleDiv.innerHTML = `
        <div class="rule-header">
            <strong>Правило ${newRuleNo}:</strong>
            <button onclick="deleteRule(${newRuleNo})" class="btn-delete-rule">Видалити</button>
        </div>
        <div class="rule-fields">
            <label>Блок А (Умова): <input type="text" id="rule-${newRuleNo}-condition" value="f1"></label>
            <label>Блок Р (Правило): <input type="text" id="rule-${newRuleNo}-rule" value="¬f7"></label>
            <label>Дія: 
                <select id="rule-${newRuleNo}-action">
                    <option value="ВідкритиВентильХолодноїВодиНа">ВідкритиВентильХолодноїВодиНа</option>
                    <option value="ВідкритиВентильГарячоїВодиНа">ВідкритиВентильГарячоїВодиНа</option>
                    <option value="ЗакритиВентильГарячоїВоди">ЗакритиВентильГарячоїВоди</option>
                    <option value="ЗакритиВентильХолодноїВоди">ЗакритиВентильХолодноїВоди</option>
                </select>
            </label>
        </div>
        <div class="rule-description">ЯКЩО (f1) І (¬f7) ТОДІ ВідкритиВентильХолодноїВодиНа</div>
    `;
    
    rulesList.appendChild(ruleDiv);
    
    rules.push({
        no: newRuleNo,
        condition: 'f1',
        rule: '¬f7',
        action: 'ВідкритиВентильХолодноїВодиНа'
    });
    
    // Додати обробники подій
    const conditionEl = document.getElementById(`rule-${newRuleNo}-condition`);
    const ruleEl = document.getElementById(`rule-${newRuleNo}-rule`);
    const actionEl = document.getElementById(`rule-${newRuleNo}-action`);
    
    if (conditionEl) conditionEl.addEventListener('input', updateRuleDescriptions);
    if (ruleEl) ruleEl.addEventListener('input', updateRuleDescriptions);
    if (actionEl) actionEl.addEventListener('change', updateRuleDescriptions);
    
    // Оновити опис
    updateRuleDescriptions();
}

// Видалити правило
function deleteRule(ruleNo) {
    if (confirm(`Ви впевнені, що хочете видалити Правило ${ruleNo}?`)) {
        const ruleIndex = rules.findIndex(r => r.no === ruleNo);
        if (ruleIndex !== -1) {
            rules.splice(ruleIndex, 1);
        }
        
        const ruleEl = document.getElementById(`rule-${ruleNo}-condition`);
        if (ruleEl) {
            ruleEl.closest('.rule-item-editable').remove();
        }
        
        // Оновити номери правил
        updateRulesFromUI();
    }
}
