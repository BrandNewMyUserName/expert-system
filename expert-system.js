/**
 * Експертна система для керування температурою в душі
 * Керує вентилями гарячої та холодної води
 */

/**
 * Парсер логічних виразів
 * Підтримує: f1, f2, ..., f8, ∧ (AND), ∨ (OR), ¬ (NOT), дужки
 */
class LogicParser {
    static parse(expression, facts) {
        if (!expression || typeof expression !== 'string') {
            return false;
        }

        // Нормалізуємо вираз: замінюємо спеціальні символи
        let expr = expression
            .replace(/\s+/g, '') // видаляємо пробіли
            .replace(/∧/g, '&&') // замінюємо ∧ на &&
            .replace(/∨/g, '||')  // замінюємо ∨ на ||
            .replace(/¬/g, '!')   // замінюємо ¬ на !
            .replace(/AND/gi, '&&')
            .replace(/OR/gi, '||')
            .replace(/NOT/gi, '!');

        // Замінюємо f1, f2, ... на значення фактів
        // Спочатку обробляємо більш довгі імена (f10, f11...) щоб не конфліктували з f1
        for (let i = 8; i >= 1; i--) {
            const factKey = `f${i}`;
            const factValue = facts[factKey];
            // Використовуємо word boundary для точного співпадіння
            const regex = new RegExp(`\\bf${i}\\b`, 'g');
            const value = factValue === true ? 'true' : (factValue === false ? 'false' : String(factValue));
            expr = expr.replace(regex, value);
        }

        try {
            // Безпечне виконання виразу
            const result = Function(`"use strict"; return (${expr})`)();
            return Boolean(result);
        } catch (e) {
            console.error('Помилка парсингу виразу:', expression, '->', expr, e);
            return false;
        }
    }

    static validate(expression) {
        if (!expression || typeof expression !== 'string') {
            return { valid: false, error: 'Вираз порожній' };
        }

        // Перевірка на дозволені символи
        const allowedPattern = /^[f0-9\s∧∨¬!&|()]+$/i;
        if (!allowedPattern.test(expression.replace(/AND|OR|NOT/gi, ''))) {
            return { valid: false, error: 'Містить недозволені символи' };
        }

        // Перевірка на наявність фактів
        const factPattern = /f[1-8]/i;
        if (!factPattern.test(expression)) {
            return { valid: false, error: 'Вираз має містити хоча б один факт (f1-f8)' };
        }

        return { valid: true };
    }
}

class ExpertSystem {
    constructor() {
        // Факти системи
        this.facts = {
            f1: false, // вентиль гарячої води відкритий
            f2: false, // вентиль холодної води відкритий
            f3: false, // вентиль гарячої води повністю відкритий
            f4: false, // вентиль холодної води повністю відкритий
            f5: false, // вода гаряча
            f6: false, // вода холодна
            f7: false, // вода тепла (цільовий стан)
            f8: 1      // крок відкриття вентиля
        };

        // База правил продукційної системи
        // Формат: <No, Блок А (умова), Блок Р (правило використання), Функція>
        this.rules = [
            {
                no: 1,
                conditionStr: 'f1∧f5',
                ruleStr: '¬f4∧¬f7',
                actionName: 'ВідкритиВентильХолодноїВодиНа',
                condition: (f) => f.f1 && f.f5, // f1∧f5
                rule: (f) => !f.f4 && !f.f7,    // ¬f4∧¬f7
                action: (f) => this.openColdWaterValve(f)
            },
            {
                no: 2,
                conditionStr: 'f2∧f6',
                ruleStr: '¬f3∧¬f7',
                actionName: 'ВідкритиВентильГарячоїВодиНа',
                condition: (f) => f.f2 && f.f6, // f2∧f6
                rule: (f) => !f.f3 && !f.f7,    // ¬f3∧¬f7
                action: (f) => this.openHotWaterValve(f)
            },
            {
                no: 3,
                conditionStr: 'f1∧f2∧f5',
                ruleStr: 'f3∧¬f7',
                actionName: 'ЗакритиВентильГарячоїВоди',
                condition: (f) => f.f1 && f.f2 && f.f5, // f1∧f2∧f5
                rule: (f) => f.f3 && !f.f7,              // f3∧¬f7
                action: (f) => this.closeHotWaterValve(f)
            },
            {
                no: 4,
                conditionStr: 'f1∧f2∧f6',
                ruleStr: 'f4∧¬f7',
                actionName: 'ЗакритиВентильХолодноїВоди',
                condition: (f) => f.f1 && f.f2 && f.f6, // f1∧f2∧f6
                rule: (f) => f.f4 && !f.f7,              // f4∧¬f7
                action: (f) => this.closeColdWaterValve(f)
            }
        ];

        this.executionLog = [];
        this.stepCount = 0;
        this.actionRegistry = new Map();
        this.registerDefaultActions();
    }

    /**
     * Реєстрація стандартних дій
     */
    registerDefaultActions() {
        this.actionRegistry.set('ВідкритиВентильХолодноїВодиНа', (f) => this.openColdWaterValve(f));
        this.actionRegistry.set('ВідкритиВентильГарячоїВодиНа', (f) => this.openHotWaterValve(f));
        this.actionRegistry.set('ЗакритиВентильГарячоїВоди', (f) => this.closeHotWaterValve(f));
        this.actionRegistry.set('ЗакритиВентильХолодноїВоди', (f) => this.closeColdWaterValve(f));
    }

    /**
     * Зареєструвати нову дію
     */
    registerAction(name, action) {
        this.actionRegistry.set(name, action);
    }

    /**
     * Створити правило з рядкових виразів
     */
    createRuleFromStrings(no, conditionStr, ruleStr, actionName) {
        const action = this.actionRegistry.get(actionName);
        if (!action) {
            throw new Error(`Дія "${actionName}" не знайдена. Зареєструйте її спочатку.`);
        }

        const conditionValidation = LogicParser.validate(conditionStr);
        if (!conditionValidation.valid) {
            throw new Error(`Помилка в умові: ${conditionValidation.error}`);
        }

        const ruleValidation = LogicParser.validate(ruleStr);
        if (!ruleValidation.valid) {
            throw new Error(`Помилка в правилі: ${ruleValidation.error}`);
        }

        return {
            no: no,
            conditionStr: conditionStr,
            ruleStr: ruleStr,
            actionName: actionName,
            condition: (f) => LogicParser.parse(conditionStr, f),
            rule: (f) => LogicParser.parse(ruleStr, f),
            action: action
        };
    }

    /**
     * Встановити правила з масиву об'єктів
     */
    setRules(rulesData) {
        this.rules = [];
        rulesData.forEach(ruleData => {
            try {
                const rule = this.createRuleFromStrings(
                    ruleData.no,
                    ruleData.condition,
                    ruleData.rule,
                    ruleData.action
                );
                this.rules.push(rule);
            } catch (error) {
                console.error(`Помилка створення правила ${ruleData.no}:`, error);
            }
        });
    }

    /**
     * Отримати правила у форматі для збереження
     */
    getRulesForSave() {
        return this.rules.map(rule => ({
            no: rule.no,
            condition: rule.conditionStr || this.expressionFromFunction(rule.condition),
            rule: rule.ruleStr || this.expressionFromFunction(rule.rule),
            action: rule.actionName || rule.action.toString()
        }));
    }

    /**
     * Отримати вираз з функції (спрощено)
     */
    expressionFromFunction(func) {
        return func.toString();
    }

    /**
     * Отримати номер правила за назвою дії
     */
    getRuleNumberByAction(actionName) {
        const rule = this.rules.find(r => r.actionName === actionName);
        return rule ? rule.no : 0;
    }

    /**
     * Встановити початковий стан фактів
     */
    setInitialState(state) {
        this.facts = { ...this.facts, ...state };
        this.executionLog = [];
        this.stepCount = 0;
    }

    /**
     * Отримати поточний стан фактів
     */
    getFacts() {
        return { ...this.facts };
    }

    /**
     * Перевірити, чи досягнуто цільовий стан (f7 = true)
     */
    isGoalReached() {
        return this.facts.f7 === true;
    }

    /**
     * Відкрити вентиль холодної води на крок f8
     */
    openColdWaterValve(facts) {
        const ruleNo = this.getRuleNumberByAction('ВідкритиВентильХолодноїВодиНа');
        const logEntry = {
            step: this.stepCount++,
            rule: ruleNo,
            action: 'ВідкритиВентильХолодноїВодиНа',
            before: { ...facts },
            changes: []
        };

        if (!facts.f2) {
            facts.f2 = true;
            logEntry.changes.push('f2: false → true (вентиль холодної води відкритий)');
        }

        // Симуляція: якщо вентиль відкривається, вода може стати холодною
        if (!facts.f6) {
            facts.f6 = true;
            logEntry.changes.push('f6: false → true (вода холодна)');
        }

        // Перевірка, чи вентиль повністю відкритий (симуляція)
        if (Math.random() > 0.7) {
            facts.f4 = true;
            logEntry.changes.push('f4: false → true (вентиль холодної води повністю відкритий)');
        }

        // Перевірка температури води
        this.updateWaterTemperature(facts, logEntry);

        logEntry.after = { ...facts };
        this.executionLog.push(logEntry);
        return facts;
    }

    /**
     * Відкрити вентиль гарячої води на крок f8
     */
    openHotWaterValve(facts) {
        const ruleNo = this.getRuleNumberByAction('ВідкритиВентильГарячоїВодиНа');
        const logEntry = {
            step: this.stepCount++,
            rule: ruleNo,
            action: 'ВідкритиВентильГарячоїВодиНа',
            before: { ...facts },
            changes: []
        };

        if (!facts.f1) {
            facts.f1 = true;
            logEntry.changes.push('f1: false → true (вентиль гарячої води відкритий)');
        }

        // Симуляція: якщо вентиль відкривається, вода може стати гарячою
        if (!facts.f5) {
            facts.f5 = true;
            logEntry.changes.push('f5: false → true (вода гаряча)');
        }

        // Перевірка, чи вентиль повністю відкритий (симуляція)
        if (Math.random() > 0.7) {
            facts.f3 = true;
            logEntry.changes.push('f3: false → true (вентиль гарячої води повністю відкритий)');
        }

        // Перевірка температури води
        this.updateWaterTemperature(facts, logEntry);

        logEntry.after = { ...facts };
        this.executionLog.push(logEntry);
        return facts;
    }

    /**
     * Закрити вентиль гарячої води
     */
    closeHotWaterValve(facts) {
        const ruleNo = this.getRuleNumberByAction('ЗакритиВентильГарячоїВоди');
        const logEntry = {
            step: this.stepCount++,
            rule: ruleNo,
            action: 'ЗакритиВентильГарячоїВоди',
            before: { ...facts },
            changes: []
        };

        if (facts.f3) {
            facts.f3 = false;
            logEntry.changes.push('f3: true → false (вентиль гарячої води не повністю відкритий)');
        }

        // Перевірка температури води
        this.updateWaterTemperature(facts, logEntry);

        logEntry.after = { ...facts };
        this.executionLog.push(logEntry);
        return facts;
    }

    /**
     * Закрити вентиль холодної води
     */
    closeColdWaterValve(facts) {
        const ruleNo = this.getRuleNumberByAction('ЗакритиВентильХолодноїВоди');
        const logEntry = {
            step: this.stepCount++,
            rule: ruleNo,
            action: 'ЗакритиВентильХолодноїВоди',
            before: { ...facts },
            changes: []
        };

        if (facts.f4) {
            facts.f4 = false;
            logEntry.changes.push('f4: true → false (вентиль холодної води не повністю відкритий)');
        }

        // Перевірка температури води
        this.updateWaterTemperature(facts, logEntry);

        logEntry.after = { ...facts };
        this.executionLog.push(logEntry);
        return facts;
    }

    /**
     * Оновити температуру води на основі стану вентилів
     */
    updateWaterTemperature(facts, logEntry) {
        // Якщо обидва вентилі відкриті і вода не тепла
        if (facts.f1 && facts.f2 && !facts.f7) {
            // Якщо вода гаряча і холодна одночасно - вона стає теплою
            if (facts.f5 && facts.f6) {
                facts.f7 = true;
                logEntry.changes.push('f7: false → true (вода тепла - ЦІЛЬОВИЙ СТАН ДОСЯГНУТО!)');
            }
            // Якщо обидва вентилі відкриті, вода стає теплою через змішування
            // (навіть якщо один з фактів f5 або f6 ще не встановлений)
            else if (facts.f5 || facts.f6) {
                // Якщо є хоча б один тип води і обидва вентилі відкриті
                // вода стає теплою через змішування
                facts.f7 = true;
                if (facts.f5) {
                    facts.f6 = true; // Холодна вода також з'являється
                }
                if (facts.f6) {
                    facts.f5 = true; // Гаряча вода також з'являється
                }
                logEntry.changes.push('f7: false → true (вода тепла через змішування - ЦІЛЬОВИЙ СТАН ДОСЯГНУТО!)');
            }
        }
    }

    /**
     * Вирішувач (solver) - алгоритм обробки правил
     */
    solve(maxIterations = 100) {
        let iteration = 0;
        let lastRuleActivated = -1;

        while (!this.isGoalReached() && iteration < maxIterations) {
            let ruleActivated = false;

            for (let i = 0; i < this.rules.length; i++) {
                const rule = this.rules[i];
                
                // Перевірка блоку Р (правило використання)
                const ruleCheck = rule.rule(this.facts);
                
                if (!ruleCheck) {
                    continue; // Правило не може бути використане
                }

                // Перевірка блоку А (умова ядра продукції)
                const conditionCheck = rule.condition(this.facts);
                
                if (conditionCheck) {
                    // Виконати функцію
                    rule.action(this.facts);
                    ruleActivated = true;
                    lastRuleActivated = rule.no;
                    
                    // Якщо правило активовано, повернутися на початок списку
                    break;
                }
            }

            // Якщо жодне правило не активовано, зупинитися
            if (!ruleActivated) {
                break;
            }

            iteration++;
        }

        return {
            goalReached: this.isGoalReached(),
            iterations: iteration,
            log: this.executionLog
        };
    }

    /**
     * Отримати лог виконання
     */
    getExecutionLog() {
        return this.executionLog;
    }
}

module.exports = { ExpertSystem, LogicParser };

