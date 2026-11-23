export const SHAPER_TOOLS = [
  {
    type: 'function',
    function: {
      name: 'save_onboarding_data',
      description:
        'Persist user answers collected during onboarding or profile updates. Only include fields the user actually provided or explicitly skipped.',
      parameters: {
        type: 'object',
        properties: {
          phase: {
            type: 'string',
            enum: ['basic', 'health', 'education', 'work', 'lifestyle', 'plan', 'done'],
            description: 'Next onboarding phase after saving these fields.',
          },
          user: {
            type: 'object',
            properties: {
              name: { type: 'string' },
              age: { type: 'number' },
              heightCm: { type: 'number' },
              weightKg: { type: 'number' },
              occupation: { type: 'string', enum: ['school', 'college', 'professional', 'learner', 'other'] },
              dailyRoutine: { type: 'string' },
              wakeTime: { type: 'string', description: 'HH:MM 24h format' },
              sleepTime: { type: 'string', description: 'HH:MM 24h format' },
            },
          },
          health: {
            type: 'object',
            properties: {
              exercisesCurrently: { type: 'boolean' },
              exerciseTypes: { type: 'string' },
              physicalGoals: { type: 'string' },
              focus: { type: 'string', enum: ['muscle', 'fitness', 'weight', 'wellness'] },
              foodRoutine: { type: 'string' },
              dietaryRestrictions: { type: 'string' },
              waterIntakeLiters: { type: 'number' },
              targetWaterLiters: { type: 'number' },
              targetSleepHours: { type: 'number' },
            },
          },
          education: {
            type: 'object',
            properties: {
              status: { type: 'string', enum: ['school', 'college', 'professional', 'learner', 'other'] },
              institution: { type: 'string' },
              subjects: { type: 'array', items: { type: 'string' } },
              academicSchedule: { type: 'string' },
              courses: { type: 'array', items: { type: 'string' } },
              skillsToLearn: { type: 'array', items: { type: 'string' } },
              learningGoals: { type: 'string' },
              studyMinutesPerDay: { type: 'number' },
              preferredStudyTime: { type: 'string', enum: ['early_morning', 'morning', 'afternoon', 'evening', 'night'] },
            },
          },
          work: {
            type: 'object',
            properties: {
              jobType: { type: 'string' },
              workStart: { type: 'string', description: 'HH:MM 24h' },
              workEnd: { type: 'string', description: 'HH:MM 24h' },
              workDays: { type: 'array', items: { type: 'number' }, description: '0=Sun..6=Sat' },
              responsibilities: { type: 'string' },
              freeTimeNotes: { type: 'string' },
            },
          },
          lifestyle: {
            type: 'object',
            properties: {
              wakeRoutine: { type: 'string' },
              sleepRoutine: { type: 'string' },
              eatingHabits: { type: 'string' },
              screenTimeHours: { type: 'number' },
              breakPatterns: { type: 'string' },
              preferredWorkHours: { type: 'string' },
              mostActivePeriod: { type: 'string', enum: ['early_morning', 'morning', 'afternoon', 'evening', 'night'] },
              tiredPeriod: { type: 'string', enum: ['early_morning', 'morning', 'afternoon', 'evening', 'night'] },
              interests: { type: 'string' },
              personalGoals: { type: 'string' },
            },
          },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'propose_initial_plan',
      description:
        'Generate the initial personalized weekly plan, goals, and first daily schedule proposal from the saved onboarding profile. Returns a proposalId requiring user approval before activation.',
      parameters: { type: 'object', properties: {} },
    },
  },
  {
    type: 'function',
    function: {
      name: 'complete_onboarding',
      description: 'Mark onboarding as completed after the initial plan is approved or the user confirms finishing onboarding.',
      parameters: { type: 'object', properties: {} },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_schedule_and_slots',
      description: 'Inspect planned tasks and available free time slots for a specific date (YYYY-MM-DD).',
      parameters: {
        type: 'object',
        required: ['date'],
        properties: {
          date: { type: 'string', description: 'YYYY-MM-DD' },
          minMinutes: { type: 'number', description: 'Minimum slot size in minutes, default 20' },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'add_task',
      description: 'Add a new activity/task to the user schedule on a specific date.',
      parameters: {
        type: 'object',
        required: ['title', 'category', 'date', 'durationMin'],
        properties: {
          title: { type: 'string' },
          category: { type: 'string', enum: ['health', 'education', 'work', 'habits', 'goals'] },
          date: { type: 'string', description: 'YYYY-MM-DD' },
          startTime: { type: 'string', description: 'HH:MM 24h (optional; omit to auto-place into best free slot)' },
          autoPlace: { type: 'boolean', description: 'If true and startTime omitted, picks best available slot' },
          durationMin: { type: 'number' },
          priority: { type: 'string', enum: ['low', 'medium', 'high', 'critical'] },
          notes: { type: 'string' },
          isImportant: { type: 'boolean' },
          subject: { type: 'string' },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'update_task_status',
      description: 'Update a task completion status (completed, skipped, postponed, missed, pending) and optionally record why.',
      parameters: {
        type: 'object',
        required: ['taskId', 'status'],
        properties: {
          taskId: { type: 'string' },
          status: { type: 'string', enum: ['pending', 'completed', 'skipped', 'postponed', 'missed'] },
          reason: { type: 'string' },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'reschedule_task',
      description:
        'Reschedule an unfinished or missed task to a new date/time while preserving original history. For important/fixed tasks or major shifts, creates an approval proposal unless minor.',
      parameters: {
        type: 'object',
        required: ['taskId', 'newDate'],
        properties: {
          taskId: { type: 'string' },
          newDate: { type: 'string', description: 'YYYY-MM-DD' },
          newStartTime: { type: 'string', description: 'HH:MM 24h (optional; auto-picks best free slot if omitted)' },
          reason: { type: 'string' },
          requireApproval: { type: 'boolean', description: 'Set true for important commitments or big routine shifts' },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'propose_plan_changes',
      description:
        'Create an approval card proposal before changing important deadlines, moving important commitments, significantly altering daily routines, or modifying major goals/weekly blocks.',
      parameters: {
        type: 'object',
        required: ['title', 'reason', 'operations', 'diff'],
        properties: {
          title: { type: 'string' },
          reason: { type: 'string' },
          diff: {
            type: 'array',
            items: {
              type: 'object',
              required: ['label', 'after'],
              properties: {
                label: { type: 'string' },
                before: { type: 'string' },
                after: { type: 'string' },
              },
            },
          },
          operations: {
            type: 'array',
            items: { type: 'object' },
          },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'create_learning_roadmap',
      description:
        'Create a structured learning roadmap (beginner, intermediate, advanced) with daily topics, objectives, practical exercises, weekly assessments, revision sessions, and project milestones, and schedule the first lesson.',
      parameters: {
        type: 'object',
        required: ['skill', 'items'],
        properties: {
          skill: { type: 'string' },
          currentLevel: { type: 'string', enum: ['beginner', 'intermediate', 'advanced'] },
          goal: { type: 'string' },
          dailyMinutes: { type: 'number' },
          scheduleFirstToday: { type: 'boolean' },
          items: {
            type: 'array',
            items: {
              type: 'object',
              required: ['stage', 'week', 'topic', 'explanation', 'objective', 'practicalTask', 'expectedOutcome'],
              properties: {
                stage: { type: 'string', enum: ['beginner', 'intermediate', 'advanced'] },
                week: { type: 'number' },
                topic: { type: 'string' },
                explanation: { type: 'string' },
                objective: { type: 'string' },
                practicalTask: { type: 'string' },
                expectedOutcome: { type: 'string' },
                durationMin: { type: 'number' },
                kind: { type: 'string', enum: ['lesson', 'exercise', 'assessment', 'revision', 'project'] },
              },
            },
          },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'complete_roadmap_lesson',
      description:
        'Record completion and self-rated understanding (1-5) of a learning roadmap item. Scores <= 2 automatically add a revision session before advancing.',
      parameters: {
        type: 'object',
        required: ['roadmapItemId', 'understanding'],
        properties: {
          roadmapItemId: { type: 'string' },
          understanding: { type: 'number', minimum: 1, maximum: 5 },
          scheduleNext: { type: 'boolean' },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'log_health',
      description: 'Log health metrics (water in liters, sleep in hours, exercise in minutes, weight in kg, or meal).',
      parameters: {
        type: 'object',
        required: ['type', 'value'],
        properties: {
          type: { type: 'string', enum: ['water', 'sleep', 'exercise', 'meal', 'weight'] },
          value: { type: 'number' },
          date: { type: 'string', description: 'YYYY-MM-DD, defaults to today' },
          notes: { type: 'string' },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'lookup_nutrition',
      description: 'Query USDA FoodData Central for real per-100g nutritional data before giving exact nutrient figures.',
      parameters: {
        type: 'object',
        required: ['query'],
        properties: {
          query: { type: 'string', description: 'Food name, e.g. "chicken breast", "cooked lentils"' },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'save_memory',
      description: 'Store an important long-term preference/goal or short-term context note in persistent AI memory.',
      parameters: {
        type: 'object',
        required: ['type', 'category', 'content'],
        properties: {
          type: { type: 'string', enum: ['long', 'short'] },
          category: { type: 'string' },
          content: { type: 'string' },
          importance: { type: 'number', minimum: 1, maximum: 5 },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'record_daily_review',
      description: 'Save or finish the evening daily review with mood, missed task reasons, new goals, and summary.',
      parameters: {
        type: 'object',
        required: ['date', 'status'],
        properties: {
          date: { type: 'string' },
          status: { type: 'string', enum: ['in_progress', 'completed'] },
          mood: { type: 'string' },
          summary: { type: 'string' },
          missedReasons: {
            type: 'array',
            items: {
              type: 'object',
              properties: { taskId: { type: 'string' }, title: { type: 'string' }, reason: { type: 'string' } },
            },
          },
          newGoals: { type: 'array', items: { type: 'string' } },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_reports_summary',
      description: 'Retrieve live recorded analytics across Health, Education, Work, Habits, and Overall performance.',
      parameters: { type: 'object', properties: {} },
    },
  },
];

const ONBOARDING_TOOL_NAMES = new Set([
  'save_onboarding_data',
  'propose_initial_plan',
  'create_learning_roadmap',
  'complete_onboarding',
]);

export const ONBOARDING_TOOLS = SHAPER_TOOLS.filter((t) =>
  ONBOARDING_TOOL_NAMES.has(t.function.name)
);
