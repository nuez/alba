export interface Settings { voice: boolean; rate: number }
export interface AppState { version: 1; settings: Settings }
export function defaultState(): AppState {
  return { version: 1, settings: { voice: true, rate: 1 } };
}
export function save(_s: AppState): void {}
