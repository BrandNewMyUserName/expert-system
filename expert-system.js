/**
 * Експертна система для керування температурою в душі
 * Керує вентилями гарячої та холодної води
 */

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
                condition: (f) => f.f1 && f.f5, // f1∧f5
                rule: (f) => !f.f4 && !f.f7,    // ¬f4∧¬f7
                action: (f) => this.openColdWaterValve(f)
            },
            {
                no: 2,
                condition: (f) => f.f2 && f.f6, // f2∧f6
                rule: (f) => !f.f3 && !f.f7,    // ¬f3∧¬f7
                action: (f) => this.openHotWaterValve(f)
            },
            {
                no: 3,
                condition: (f) => f.f1 && f.f2 && f.f5, // f1∧f2∧f5
                rule: (f) => f.f3 && !f.f7,              // f3∧¬f7
                action: (f) => this.closeHotWaterValve(f)
            },
            {
                no: 4,
                condition: (f) => f.f1 && f.f2 && f.f6, // f1∧f2∧f6
                rule: (f) => f.f4 && !f.f7,              // f4∧¬f7
                action: (f) => this.closeColdWaterValve(f)
            }
        ];

        this.executionLog = [];
        this.stepCount = 0;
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
        const logEntry = {
            step: this.stepCount++,
            rule: 1,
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
        const logEntry = {
            step: this.stepCount++,
            rule: 2,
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
        const logEntry = {
            step: this.stepCount++,
            rule: 3,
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
        const logEntry = {
            step: this.stepCount++,
            action: 'ЗакритиВентильХолодноїВоди',
            rule: 4,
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

module.exports = ExpertSystem;

