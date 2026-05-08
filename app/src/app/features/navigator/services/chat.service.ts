import { Injectable, inject } from '@angular/core';
import { Functions, httpsCallable } from '@angular/fire/functions';

export interface IChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface IChatRequest {
  sessionId: string;
  messages: IChatMessage[];
}

interface IChatResponse {
  text: string;
  citedResourceIds: string[];
}

interface ISuggestionsRequest {
  sessionId: string;
}

interface ISuggestionsResponse {
  suggestions: string[];
}

@Injectable({ providedIn: 'root' })
export class ChatService {
  private readonly _functions = inject(Functions);

  public async sendMessage(sessionId: string, messages: IChatMessage[]): Promise<IChatResponse> {
    const callable = httpsCallable<IChatRequest, IChatResponse>(this._functions, 'chat');
    const result = await callable({ sessionId, messages });

    return result.data;
  }

  public async getSuggestions(sessionId: string): Promise<string[]> {
    const callable = httpsCallable<ISuggestionsRequest, ISuggestionsResponse>(
      this._functions,
      'chatSuggestions'
    );
    const result = await callable({ sessionId });

    return result.data.suggestions;
  }
}
