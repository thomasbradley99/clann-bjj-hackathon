const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8547';

// Clean token: remove any whitespace, newlines, tabs, or other invalid header characters
// HTTP headers can only contain visible ASCII (0x21-0x7E), space (0x20), and HTAB (0x09)
// RFC 7230: header field values must not contain CRLF, and should only contain visible ASCII
const cleanToken = (token: string | null): string | null => {
  if (!token) return null;
  
  // Step 1: Remove all control characters including CR, LF, TAB, etc.
  // This includes: \r (0x0D), \n (0x0A), \t (0x09), and all other control chars (0x00-0x1F, 0x7F)
  let cleaned = token.replace(/[\x00-\x1F\x7F]/g, '');
  
  // Step 2: Remove any non-printable ASCII characters
  // Keep only printable ASCII: space (0x20) through ~ (0x7E)
  cleaned = cleaned.replace(/[^\x20-\x7E]/g, '');
  
  // Step 3: Remove leading/trailing whitespace
  cleaned = cleaned.trim();
  
  // Step 4: Remove any remaining problematic characters that might cause issues
  // Remove any sequences of spaces (replace multiple spaces with single space, then trim)
  cleaned = cleaned.replace(/\s+/g, ' ').trim();
  
  // Step 5: Final validation - ensure no control characters remain
  if (/[\x00-\x1F\x7F]/.test(cleaned)) {
    console.error('❌ Token still contains invalid characters after cleaning!');
    return null;
  }
  
  return cleaned.length > 0 ? cleaned : null;
};

// Clean up any corrupted tokens in localStorage on startup
if (typeof window !== 'undefined') {
  const rawToken = localStorage.getItem('token');
  if (rawToken) {
    const cleaned = cleanToken(rawToken);
    if (cleaned && cleaned !== rawToken) {
      // Token was corrupted, save the cleaned version
      localStorage.setItem('token', cleaned);
    } else if (!cleaned) {
      // Token is completely invalid, remove it
      localStorage.removeItem('token');
    }
  }
}

// Get token from localStorage
export const getToken = () => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('token');
    return cleanToken(token);
  }
  return null;
};

// Set token in localStorage
export const setToken = (token: string) => {
  if (typeof window !== 'undefined') {
    // Clean token before storing
    const cleaned = cleanToken(token);
    if (cleaned) {
      localStorage.setItem('token', cleaned);
    }
  }
};

// Remove token from localStorage
export const removeToken = () => {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('token');
  }
};

// API request wrapper
const apiRequest = async (endpoint: string, options: RequestInit = {}) => {
  const fullUrl = `${API_URL}${endpoint}`;
  
  // Get token ONCE and clean it ONCE
  const token = getToken();
  const cleanedToken = token ? cleanToken(token) : null;
  
  // Build headers object - SIMPLE and DIRECT
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  
  // Set Authorization header - build it once, right here
  // CRITICAL: Ensure no hidden characters by using explicit string construction
  if (cleanedToken) {
    // Remove ANY non-JWT characters (JWT uses base64url: A-Z, a-z, 0-9, -, _, .)
    const jwtOnly = cleanedToken.replace(/[^A-Za-z0-9\-_.]/g, '');
    if (jwtOnly && jwtOnly.length > 0) {
      // Build header as explicit string literal to avoid any encoding issues
      const authHeaderValue = 'Bearer ' + jwtOnly;
      
      // FINAL VALIDATION: Ensure the entire header value is clean
      // Remove any control characters or non-printable ASCII from the ENTIRE header value
      const finalHeaderValue = authHeaderValue
        .replace(/[\x00-\x1F\x7F]/g, '') // Remove control chars
        .replace(/[^\x20-\x7E]/g, '') // Keep only printable ASCII
        .trim();
      
      // Only set header if it's valid and matches expected format
      if (finalHeaderValue.startsWith('Bearer ') && finalHeaderValue.length > 7) {
        headers['Authorization'] = finalHeaderValue;
        // Update localStorage with the cleaned token
        if (typeof window !== 'undefined') {
          localStorage.setItem('token', jwtOnly);
        }
      } else {
        // Token is invalid, remove it and don't send Authorization header
        if (typeof window !== 'undefined') {
          localStorage.removeItem('token');
        }
      }
    }
  }
  
  // Merge any custom headers from options (but don't override Authorization)
  if (options.headers) {
    const customHeaders = options.headers as Record<string, string>;
    for (const [key, value] of Object.entries(customHeaders)) {
      // Skip Authorization - we already set it from our token source
      if (key.toLowerCase() === 'authorization') {
        continue;
      }
      // Clean other header values
      if (typeof value === 'string') {
        const cleaned = value.replace(/[\x00-\x1F\x7F]/g, '').replace(/[^\x20-\x7E]/g, '').trim();
        if (cleaned) {
          headers[key] = cleaned;
        }
      } else {
        headers[key] = value;
      }
    }
  }

  let response;
  try {
    // Create fetch options - use plain object for headers
    const { headers: _, ...restOptions } = options;
    
    response = await fetch(fullUrl, {
      ...restOptions,
      headers: headers,
    });
  } catch (fetchError: any) {
    // Provide more specific error message based on error type
    let errorMessage = `Network error: Failed to connect to API at ${API_URL}. `;
    if (fetchError.name === 'TypeError' && fetchError.message.includes('fetch')) {
      errorMessage += 'This usually means the API URL is incorrect or the server is unreachable. ';
    } else if (fetchError.name === 'AbortError') {
      errorMessage += 'Request was aborted. ';
    } else {
      errorMessage += `Error: ${fetchError.message}. `;
    }
    errorMessage += 'Please check NEXT_PUBLIC_API_URL is set correctly and the backend is running.';
    throw new Error(errorMessage);
  }

  // Get response text once (can only be read once)
  let responseText: string;
  try {
    responseText = await response.text();
  } catch (textError) {
    console.error(`❌ Failed to read response text:`, textError);
    throw new Error(`Failed to read server response`);
  }

  if (!response.ok) {
    let error: any = {};
    const contentType = response.headers.get('content-type');
    
    // Try to parse JSON error response
    if (contentType && contentType.includes('application/json')) {
      try {
        if (responseText && responseText.trim().length > 0) {
          error = JSON.parse(responseText);
        } else {
          error = { error: `HTTP ${response.status}: Empty response` };
        }
      } catch (parseError) {
        // Failed to parse JSON - use raw text
        error = { error: `HTTP ${response.status}: ${responseText || 'Invalid JSON response'}` };
      }
    } else {
      // Non-JSON response
      error = responseText 
        ? { error: responseText } 
        : { error: `HTTP ${response.status}: No error message` };
    }
    
    // Only log error if it's not a 401 (unauthorized) - those are expected for unauthenticated requests
    if (response.status !== 401) {
      console.error(`❌ API Error (${response.status}):`, error);
      console.error(`Response body:`, responseText);
      console.error(`URL:`, fullUrl);
      console.error(`Content-Type:`, contentType);
    }
    
    // Extract error message from response - handle various formats
    const errorMessage = error?.error || error?.message || error?.detail || responseText || `HTTP ${response.status}`;
    throw new Error(errorMessage);
  }

  // Parse JSON response - handle empty responses gracefully
  if (!responseText || responseText.trim().length === 0) {
    // Empty response - return success object
    return { success: true, message: 'Request completed successfully' };
  }

  try {
    return JSON.parse(responseText);
  } catch (parseError: any) {
    console.error(`⚠️ Failed to parse JSON response:`, parseError);
    console.error(`Response status: ${response.status}`);
    console.error(`Response text:`, responseText.substring(0, 200));
    console.error(`Response headers:`, Object.fromEntries(response.headers.entries()));
    throw new Error(`Invalid JSON response from server: ${parseError.message}`);
  }
};

// Auth API
export const auth = {
  signup: (data: { email: string; password: string; name: string; belt_rank?: string; gym_name?: string }) =>
    apiRequest('/api/auth/signup', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  login: (data: { email: string; password: string }) =>
    apiRequest('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  me: () => apiRequest('/api/auth/me'),
};

// Videos API
export const videos = {
  upload: (data: { filename: string; contentType: string }) =>
    apiRequest('/api/videos/upload', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  uploadComplete: (videoId: string) =>
    apiRequest(`/api/videos/${videoId}/upload-complete`, {
      method: 'POST',
    }),

  identifyFighters: (videoId: string) =>
    apiRequest(`/api/videos/${videoId}/identify-fighters`, {
      method: 'POST',
    }),

  identifyAthletes: (videoId: string) =>
    apiRequest(`/api/videos/${videoId}/identify-athletes`, {
      method: 'POST',
    }),

  process: (videoId: string, athleteDescription?: string) =>
    apiRequest(`/api/videos/${videoId}/process`, {
      method: 'POST',
      body: JSON.stringify({ athleteDescription }),
    }),

  list: () => apiRequest('/api/videos'),

  listAll: () => apiRequest('/api/videos/admin/all'),

  get: (videoId: string) => apiRequest(`/api/videos/${videoId}`),

  getShared: (shareCode: string) => apiRequest(`/api/videos/share/${shareCode}`),
  claim: (shareCode: string) => apiRequest(`/api/videos/claim/${shareCode}`, { method: 'POST' }),

  selectFighter: (videoId: string, fighterId: string) =>
    apiRequest(`/api/videos/${videoId}/fighter`, {
      method: 'PATCH',
      body: JSON.stringify({ fighterId }),
    }),

  delete: (videoId: string) =>
    apiRequest(`/api/videos/${videoId}`, {
      method: 'DELETE',
    }),

  share: (videoId: string, data: { recipientEmail: string }) =>
    apiRequest(`/api/videos/${videoId}/share`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  sharePhone: (videoId: string, data: { recipientPhone: string }) =>
    apiRequest(`/api/videos/${videoId}/share-phone`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};

// Gamification API
export const gamification = {
  get: (userId?: string) => {
    // If no userId provided, use 'me' which will default to authenticated user
    const path = userId ? `/api/gamification/${userId}` : '/api/gamification/me';
    return apiRequest(path);
  },

  updateUpload: (videoId: string) =>
    apiRequest('/api/gamification/update-upload', {
      method: 'POST',
      body: JSON.stringify({ videoId }),
    }),

  updateProcessing: (videoId: string) =>
    apiRequest('/api/gamification/update-processing', {
      method: 'POST',
      body: JSON.stringify({ videoId }),
    }),

  claimChallenge: (challengeId: string) =>
    apiRequest('/api/gamification/claim-challenge', {
      method: 'POST',
      body: JSON.stringify({ challengeId }),
    }),
};

// Upload file to S3
export const uploadToS3 = async (file: File, uploadUrl: string) => {
  const response = await fetch(uploadUrl, {
    method: 'PUT',
    body: file,
    headers: {
      'Content-Type': file.type,
    },
  });

  if (!response.ok) {
    throw new Error('Failed to upload file to S3');
  }

  return response;
};

