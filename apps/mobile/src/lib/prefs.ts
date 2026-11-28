import * as SecureStore from 'expo-secure-store';

const MODEL_KEY = 'trillion.defaultModel';
const AGENT_KEY = 'trillion.agentMode';

/**
 * The model is fixed to 'auto': the server picks the best model for each message.
 * The stored value is ignored so a stale pick from the old settings picker can
 * never resurface a specific model.
 */
export async function getDefaultModel(): Promise<string> {
  return 'auto';
}
export const setDefaultModel = async (_id: string) => {
  await SecureStore.setItemAsync(MODEL_KEY, 'auto');
};

export async function getAgentMode(): Promise<boolean> {
  try {
    return (await SecureStore.getItemAsync(AGENT_KEY)) !== 'off';
  } catch {
    return true;
  }
}
export const setAgentModePref = (on: boolean) => SecureStore.setItemAsync(AGENT_KEY, on ? 'on' : 'off');
