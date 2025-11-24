// Глобальний стан
let currentFacts = {};

// Встановити початковий стан
async function setState() {
    const facts = getFactsFromUI();
    currentFacts = { ...facts };
    
    try {
        const response = await fetch('/api/set-state', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(facts)
        });
        
        const data = await response.json();
        if (data.success) {
            updateVisualization(data.facts);
            updateFactsDisplay(data.facts);
            clearLog();
            showMessage('Стан встановлено успішно!', 'success');
        }
    } catch (error) {
        console.error('Помилка:', error);
        showMessage('Помилка при встановленні стану', 'error');
    }
}

// Запустити вирішувач
async function solve() {
    const facts = getFactsFromUI();
    
    try {
        const response = await fetch('/api/solve', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ initialState: facts })
        });
        
        const data = await response.json();
        if (data.success) {
            currentFacts = data.finalFacts;
            updateVisualization(data.finalFacts);
            updateFactsDisplay(data.finalFacts);
            displayExecutionLog(data.log, data.goalReached);
            
            if (data.goalReached) {
                showMessage('🎉 Цільовий стан досягнуто! Вода тепла!', 'success');
            } else {
                showMessage(`Вирішувач завершив роботу за ${data.iterations} ітерацій`, 'info');
            }
        }
    } catch (error) {
        console.error('Помилка:', error);
        showMessage('Помилка при виконанні вирішувача', 'error');
    }
}

// Отримати факти з UI
function getFactsFromUI() {
    return {
        f1: document.getElementById('f1').checked,
        f2: document.getElementById('f2').checked,
        f3: document.getElementById('f3').checked,
        f4: document.getElementById('f4').checked,
        f5: document.getElementById('f5').checked,
        f6: document.getElementById('f6').checked,
        f7: document.getElementById('f7').checked,
        f8: parseInt(document.getElementById('f8').value) || 1
    };
}

// Встановити факти в UI
function setFactsInUI(facts) {
    document.getElementById('f1').checked = facts.f1 || false;
    document.getElementById('f2').checked = facts.f2 || false;
    document.getElementById('f3').checked = facts.f3 || false;
    document.getElementById('f4').checked = facts.f4 || false;
    document.getElementById('f5').checked = facts.f5 || false;
    document.getElementById('f6').checked = facts.f6 || false;
    document.getElementById('f7').checked = facts.f7 || false;
    document.getElementById('f8').value = facts.f8 || 1;
}

// Оновити візуалізацію
function updateVisualization(facts) {
    // Оновити кран гарячої води
    const hotHandle = document.getElementById('hot-handle');
    const hotStream = document.getElementById('hot-stream');
    const hotStatus = document.getElementById('hot-status');
    
    if (facts.f3) {
        hotHandle.className = 'faucet-handle fully-open';
        hotStatus.textContent = 'Повністю відкрито';
        hotStream.classList.add('active');
    } else if (facts.f1) {
        hotHandle.className = 'faucet-handle open';
        hotStatus.textContent = 'Відкрито';
        hotStream.classList.add('active');
    } else {
        hotHandle.className = 'faucet-handle';
        hotStatus.textContent = 'Закрито';
        hotStream.classList.remove('active');
    }
    
    // Оновити кран холодної води
    const coldHandle = document.getElementById('cold-handle');
    const coldStream = document.getElementById('cold-stream');
    const coldStatus = document.getElementById('cold-status');
    
    if (facts.f4) {
        coldHandle.className = 'faucet-handle fully-open';
        coldStatus.textContent = 'Повністю відкрито';
        coldStream.classList.add('active');
    } else if (facts.f2) {
        coldHandle.className = 'faucet-handle open';
        coldStatus.textContent = 'Відкрито';
        coldStream.classList.add('active');
    } else {
        coldHandle.className = 'faucet-handle';
        coldStatus.textContent = 'Закрито';
        coldStream.classList.remove('active');
    }
    
    // Оновити індикатор температури води в стакані
    const waterInGlass = document.getElementById('water-in-glass');
    const tempIndicator = document.getElementById('temp-indicator');
    
    if (facts.f7) {
        waterInGlass.className = 'water-in-glass warm';
        tempIndicator.textContent = 'Тепла 🌡️';
    } else if (facts.f5 && facts.f6) {
        waterInGlass.className = 'water-in-glass warm';
        tempIndicator.textContent = 'Змішується...';
    } else if (facts.f5) {
        waterInGlass.className = 'water-in-glass hot';
        tempIndicator.textContent = 'Гаряча 🔥';
    } else if (facts.f6) {
        waterInGlass.className = 'water-in-glass cold';
        tempIndicator.textContent = 'Холодна ❄️';
    } else {
        waterInGlass.className = 'water-in-glass';
        tempIndicator.textContent = 'Порожньо';
    }
}

// Оновити відображення фактів
function updateFactsDisplay(facts) {
    const factsGrid = document.getElementById('facts-display');
    factsGrid.innerHTML = '';
    
    for (let key in facts) {
        if (key === 'f8') {
            const item = document.createElement('div');
            item.className = 'fact-item';
            item.innerHTML = `<strong>${key}</strong><br>${facts[key]}`;
            factsGrid.appendChild(item);
        } else {
            const item = document.createElement('div');
            item.className = `fact-item ${facts[key] ? 'true' : 'false'}`;
            item.innerHTML = `<strong>${key}</strong><br>${facts[key] ? '✓ Так' : '✗ Ні'}`;
            factsGrid.appendChild(item);
        }
    }
}

// Відобразити лог виконання
function displayExecutionLog(log, goalReached) {
    const logContent = document.getElementById('log-content');
    logContent.innerHTML = '';
    
    if (log.length === 0) {
        logContent.innerHTML = '<p>Лог порожній. Жодне правило не було активовано.</p>';
        return;
    }
    
    log.forEach((entry, index) => {
        const logEntry = document.createElement('div');
        logEntry.className = 'log-entry';
        
        if (entry.changes.some(c => c.includes('ЦІЛЬОВИЙ СТАН'))) {
            logEntry.classList.add('goal-reached');
        }
        
        const ruleDescriptions = {
            1: 'ЯКЩО (f1∧f5) І (¬f4∧¬f7) ТОДІ ВідкритиВентильХолодноїВодиНа(f8)',
            2: 'ЯКЩО (f2∧f6) І (¬f3∧¬f7) ТОДІ ВідкритиВентильГарячоїВодиНа(f8)',
            3: 'ЯКЩО (f1∧f2∧f5) І (f3∧¬f7) ТОДІ ЗакритиВентильГарячоїВоди()',
            4: 'ЯКЩО (f1∧f2∧f6) І (f4∧¬f7) ТОДІ ЗакритиВентильХолодноїВоди()'
        };
        
        logEntry.innerHTML = `
            <div class="log-entry-header">
                <h3>Крок ${entry.step + 1}: Продукція ${entry.rule} - ${entry.action}</h3>
                <span style="color: #667eea; font-weight: bold;">Правило: ${ruleDescriptions[entry.rule] || 'Невідоме правило'}</span>
            </div>
            <div class="log-details">
                <div class="log-section">
                    <h4>Стан до виконання:</h4>
                    <div class="facts-state">
                        ${formatFacts(entry.before)}
                    </div>
                </div>
                <div class="log-section">
                    <h4>Стан після виконання:</h4>
                    <div class="facts-state">
                        ${formatFacts(entry.after)}
                    </div>
                </div>
            </div>
            <div class="log-section">
                <h4>Зміни:</h4>
                <ul class="log-changes">
                    ${entry.changes.map(change => {
                        const isGoal = change.includes('ЦІЛЬОВИЙ СТАН');
                        return `<li class="${isGoal ? 'goal' : ''}">${change}</li>`;
                    }).join('')}
                </ul>
            </div>
        `;
        
        logContent.appendChild(logEntry);
    });
    
    if (goalReached) {
        const successMsg = document.createElement('div');
        successMsg.className = 'log-entry goal-reached';
        successMsg.innerHTML = `
            <div style="text-align: center; padding: 20px;">
                <h2 style="color: #28a745; font-size: 2em;">🎉 ЦІЛЬОВИЙ СТАН ДОСЯГНУТО! 🎉</h2>
                <p style="font-size: 1.2em; margin-top: 10px;">Вода тепер тепла (f7 = true)</p>
            </div>
        `;
        logContent.appendChild(successMsg);
    }
}

// Форматувати факти для відображення
function formatFacts(facts) {
    return Object.entries(facts)
        .map(([key, value]) => {
            if (key === 'f8') {
                return `${key} = ${value}`;
            }
            return `${key} = ${value ? 'true' : 'false'}`;
        })
        .join('<br>');
}

// Очистити лог
function clearLog() {
    document.getElementById('log-content').innerHTML = '';
}

// Скинути форму
function reset() {
    setFactsInUI({
        f1: false, f2: false, f3: false, f4: false,
        f5: false, f6: false, f7: false, f8: 1
    });
    updateVisualization({
        f1: false, f2: false, f3: false, f4: false,
        f5: false, f6: false, f7: false, f8: 1
    });
    updateFactsDisplay({
        f1: false, f2: false, f3: false, f4: false,
        f5: false, f6: false, f7: false, f8: 1
    });
    clearLog();
}

// Встановити набір 1
function setPreset1() {
    setFactsInUI({
        f1: true, f2: true, f3: false, f4: false,
        f5: false, f6: true, f7: false, f8: 1
    });
    updateVisualization({
        f1: true, f2: true, f3: false, f4: false,
        f5: false, f6: true, f7: false, f8: 1
    });
    updateFactsDisplay({
        f1: true, f2: true, f3: false, f4: false,
        f5: false, f6: true, f7: false, f8: 1
    });
}

// Встановити набір 2
function setPreset2() {
    setFactsInUI({
        f1: true, f2: true, f3: false, f4: false,
        f5: true, f6: false, f7: false, f8: 1
    });
    updateVisualization({
        f1: true, f2: true, f3: false, f4: false,
        f5: true, f6: false, f7: false, f8: 1
    });
    updateFactsDisplay({
        f1: true, f2: true, f3: false, f4: false,
        f5: true, f6: false, f7: false, f8: 1
    });
}

// Показати повідомлення
function showMessage(message, type = 'info') {
    // Простий alert для демонстрації
    alert(message);
}

// Глобальна змінна для правил
let currentRules = [];

// Доступні дії
const availableActions = [
    'ВідкритиВентильХолодноїВодиНа',
    'ВідкритиВентильГарячоїВодиНа',
    'ЗакритиВентильГарячоїВоди',
    'ЗакритиВентильХолодноїВоди'
];

// Завантажити правила з сервера
async function loadRules() {
    try {
        const response = await fetch('/api/rules');
        const data = await response.json();
        if (data.success) {
            currentRules = data.rules;
            displayRules();
            showMessage('Правила завантажено успішно!', 'success');
        }
    } catch (error) {
        console.error('Помилка:', error);
        showMessage('Помилка при завантаженні правил', 'error');
    }
}

// Відобразити правила
function displayRules() {
    const rulesList = document.getElementById('rules-list');
    rulesList.innerHTML = '';

    if (currentRules.length === 0) {
        rulesList.innerHTML = '<p>Немає правил. Додайте нове правило.</p>';
        return;
    }

    currentRules.forEach((rule, index) => {
        const ruleItem = document.createElement('div');
        ruleItem.className = 'rule-item';
        ruleItem.innerHTML = `
            <div class="rule-item-header">
                <h3>Правило ${rule.no}</h3>
                <div class="rule-item-controls">
                    <button onclick="deleteRule(${index})" class="btn-delete">Видалити</button>
                </div>
            </div>
            <div class="rule-fields">
                <div class="rule-field">
                    <label>Блок А (Умова):</label>
                    <input type="text" 
                           id="rule-condition-${index}" 
                           value="${rule.condition || ''}" 
                           placeholder="наприклад: f1∧f5"
                           onblur="validateRuleField(${index}, 'condition')">
                    <div class="error-message" id="error-condition-${index}"></div>
                </div>
                <div class="rule-field">
                    <label>Блок Р (Правило використання):</label>
                    <input type="text" 
                           id="rule-rule-${index}" 
                           value="${rule.rule || ''}" 
                           placeholder="наприклад: ¬f4∧¬f7"
                           onblur="validateRuleField(${index}, 'rule')">
                    <div class="error-message" id="error-rule-${index}"></div>
                </div>
                <div class="rule-field">
                    <label>Дія (Функція):</label>
                    <select id="rule-action-${index}" onchange="updateRule(${index})">
                        ${availableActions.map(action => 
                            `<option value="${action}" ${rule.action === action ? 'selected' : ''}>${action}</option>`
                        ).join('')}
                    </select>
                </div>
            </div>
            <div class="rule-description">
                <strong>ЯКЩО</strong> ${rule.condition || '(не вказано)'} <strong>І</strong> ${rule.rule || '(не вказано)'} 
                <strong>ТОДІ</strong> ${rule.action || '(не вказано)'}
            </div>
        `;
        rulesList.appendChild(ruleItem);
    });
}

// Валідувати поле правила
async function validateRuleField(index, field) {
    const input = document.getElementById(`rule-${field}-${index}`);
    const errorDiv = document.getElementById(`error-${field}-${index}`);
    const value = input.value.trim();

    if (!value) {
        input.classList.remove('invalid');
        errorDiv.textContent = '';
        return;
    }

    try {
        const response = await fetch('/api/validate-expression', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ expression: value })
        });

        const validation = await response.json();
        
        if (validation.valid) {
            input.classList.remove('invalid');
            errorDiv.textContent = '';
            updateRule(index);
        } else {
            input.classList.add('invalid');
            errorDiv.textContent = validation.error || 'Помилка валідації';
        }
    } catch (error) {
        console.error('Помилка валідації:', error);
    }
}

// Оновити правило
function updateRule(index) {
    if (index >= currentRules.length) return;

    const condition = document.getElementById(`rule-condition-${index}`).value.trim();
    const rule = document.getElementById(`rule-rule-${index}`).value.trim();
    const action = document.getElementById(`rule-action-${index}`).value;

    currentRules[index] = {
        no: currentRules[index].no,
        condition: condition,
        rule: rule,
        action: action
    };

    // Оновити опис
    const ruleItem = document.querySelectorAll('.rule-item')[index];
    const description = ruleItem.querySelector('.rule-description');
    description.innerHTML = `
        <strong>ЯКЩО</strong> ${condition || '(не вказано)'} <strong>І</strong> ${rule || '(не вказано)'} 
        <strong>ТОДІ</strong> ${action || '(не вказано)'}
    `;
}

// Видалити правило
function deleteRule(index) {
    if (confirm('Ви впевнені, що хочете видалити це правило?')) {
        currentRules.splice(index, 1);
        // Перенумерувати правила
        currentRules.forEach((rule, i) => {
            rule.no = i + 1;
        });
        displayRules();
    }
}

// Додати нове правило
function addNewRule() {
    const newRule = {
        no: currentRules.length + 1,
        condition: '',
        rule: '',
        action: availableActions[0]
    };
    currentRules.push(newRule);
    displayRules();
}

// Зберегти правила
async function saveRules() {
    // Валідувати всі правила перед збереженням
    let hasErrors = false;
    for (let i = 0; i < currentRules.length; i++) {
        const rule = currentRules[i];
        if (!rule.condition || !rule.rule || !rule.action) {
            showMessage(`Правило ${rule.no} має незаповнені поля!`, 'error');
            hasErrors = true;
            break;
        }
    }

    if (hasErrors) return;

    try {
        const response = await fetch('/api/rules', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ rules: currentRules })
        });

        const data = await response.json();
        if (data.success) {
            currentRules = data.rules;
            displayRules();
            showMessage('Правила збережено успішно!', 'success');
        } else {
            showMessage(`Помилка: ${data.error}`, 'error');
        }
    } catch (error) {
        console.error('Помилка:', error);
        showMessage('Помилка при збереженні правил', 'error');
    }
}

// Скинути правила до стандартних
function resetRules() {
    if (confirm('Ви впевнені, що хочете скинути правила до стандартних?')) {
        currentRules = [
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
        displayRules();
    }
}

// Перемикач згортання панелі правил
function toggleRulesPanel() {
    const rulesPanel = document.querySelector('.rules-panel');
    const toggleIcon = document.getElementById('toggle-rules-icon');
    
    if (rulesPanel.classList.contains('collapsed')) {
        rulesPanel.classList.remove('collapsed');
        toggleIcon.textContent = '▼';
    } else {
        rulesPanel.classList.add('collapsed');
        toggleIcon.textContent = '▶';
    }
}

// Ініціалізація при завантаженні сторінки
document.addEventListener('DOMContentLoaded', () => {
    const initialFacts = {
        f1: false, f2: false, f3: false, f4: false,
        f5: false, f6: false, f7: false, f8: 1
    };
    updateVisualization(initialFacts);
    updateFactsDisplay(initialFacts);
    
    // Завантажити стандартні правила
    resetRules();
});

