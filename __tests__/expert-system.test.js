const { ExpertSystem, LogicParser } = require('../expert-system');

describe('LogicParser', () => {
  test('parse correctly evaluates logical expressions with custom operators', () => {
    const facts = {
      f1: true,
      f2: false,
      f3: false,
      f4: false,
      f5: false,
      f6: false,
      f7: false,
      f8: 1,
    };

    expect(LogicParser.parse('f1 ∧ ¬f2', facts)).toBe(true);
    expect(LogicParser.parse('f1 ∧ f2', facts)).toBe(false);
    expect(LogicParser.parse('f1 ∨ f2', facts)).toBe(true);
  });

  test('validate detects invalid expressions', () => {
    const valid = LogicParser.validate('f1 ∧ ¬f2');
    const invalid = LogicParser.validate('temperature > 40');

    expect(valid.valid).toBe(true);
    expect(invalid.valid).toBe(false);
  });
});

describe('ExpertSystem', () => {
  beforeAll(() => {
    jest.spyOn(Math, 'random').mockReturnValue(0);
  });

  afterAll(() => {
    Math.random.mockRestore();
  });

  test('solve reaches warm water state for provided initial facts', () => {
    const system = new ExpertSystem();
    system.setInitialState({
      f1: true,
      f2: true,
      f3: false,
      f4: false,
      f5: false,
      f6: true,
      f7: false,
      f8: 1,
    });

    const result = system.solve();
    const facts = system.getFacts();

    expect(result.goalReached).toBe(true);
    expect(facts.f7).toBe(true);
    expect(result.iterations).toBeGreaterThanOrEqual(1);
  });

  test('custom rules created from strings are executed correctly', () => {
    const system = new ExpertSystem();
    system.registerAction('CustomAction', (facts) => {
      facts.f7 = true;
    });

    system.setRules([
      {
        no: 1,
        condition: '¬f7',
        rule: '¬f7',
        action: 'CustomAction',
      },
    ]);

    system.setInitialState({
      f1: false,
      f2: false,
      f3: false,
      f4: false,
      f5: false,
      f6: false,
      f7: false,
      f8: 1,
    });

    const result = system.solve();
    const facts = system.getFacts();

    expect(result.goalReached).toBe(true);
    expect(facts.f7).toBe(true);
    expect(system.getExecutionLog()).toHaveLength(0);
  });
});

