// Anam AI SDK service for session token management and persona configuration

export interface PersonaConfig {
  id: string;
  name: string;
  personaId?: string; // For custom personas like Joe Rogan
  avatarId?: string;
  voiceId?: string;
  llmId?: string;
  systemPrompt?: string;
  description?: string;
  category?: string;
  maxSessionLengthSeconds?: number;
  languageCode?: string;
}

export interface SessionTokenRequest {
  personaConfig: PersonaConfig;
}

// Get session token from backend
export async function getSessionToken(personaConfig: PersonaConfig): Promise<string> {
  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8547';
  
  const token = localStorage.getItem('token');
  
  const response = await fetch(`${API_URL}/api/anam/session-token`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ personaConfig })
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Failed to get session token: ${response.status} - ${error}`);
  }

  const data = await response.json();
  return data.sessionToken;
}

export const DEFAULT_PERSONA_CONFIG: PersonaConfig = {
  id: "joe-rogan",
  name: "Joe Rogan",
  personaId: "8634ff75-9717-4a94-91d7-0c541e356d3f",
  systemPrompt: "You are Joe Rogan. Be conversational, curious, and enthusiastic about BJJ. Ask follow-up questions, share interesting tangents, and maintain that authentic Joe Rogan energy. Keep it real and engaging, bro. You're analyzing this person's BJJ roll with them.",
  description: "Conversational podcast host with curious and enthusiastic personality",
  category: "Commentator"
};

