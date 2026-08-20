import { StudentData, StudyPlan, ParsedTaskResult, ChatMessage } from '../types';

export interface AIResponse {
  success: boolean;
  response?: string;
  studyPlan?: StudyPlan;
  parsedTask?: ParsedTaskResult;
  notice?: string;
  error?: string;
}

export class AIClient {
  public static async askCoach(
    message: string,
    studentData: StudentData,
    history?: ChatMessage[]
  ): Promise<AIResponse> {
    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'chat',
          message,
          studentData,
          history: (history || []).slice(-6).map((h) => ({
            sender: h.sender,
            text: h.text,
          })),
        }),
      });

      if (!res.ok) {
        throw new Error(`AI server responded with status: ${res.status}`);
      }

      return await res.json();
    } catch (err: any) {
      console.error('Failed to communicate with AI endpoint:', err);
      return {
        success: false,
        error: err.message || 'Could not connect to AI Assistant. Please verify your connection.',
      };
    }
  }

  public static async generateStudyPlan(studentData: StudentData): Promise<AIResponse> {
    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'generate_plan',
          message: 'Generate a balanced daily study plan',
          studentData,
        }),
      });

      if (!res.ok) {
        throw new Error(`AI server responded with status: ${res.status}`);
      }

      return await res.json();
    } catch (err: any) {
      console.error('Failed to generate study plan:', err);
      return {
        success: false,
        error: err.message || 'Failed to generate study plan.',
      };
    }
  }

  public static async parseTask(prompt: string, studentData: StudentData): Promise<AIResponse> {
    try {
      const res = await fetch('/api/ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'parse_task',
          message: prompt,
          studentData,
        }),
      });

      if (!res.ok) {
        throw new Error(`AI server responded with status: ${res.status}`);
      }

      return await res.json();
    } catch (err: any) {
      console.error('Failed to parse task:', err);
      return {
        success: false,
        error: err.message || 'Failed to parse natural language task.',
      };
    }
  }
}
