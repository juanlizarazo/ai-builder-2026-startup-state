import {
  Component,
  ElementRef,
  EventEmitter,
  Input,
  OnChanges,
  OnDestroy,
  Output,
  SimpleChanges,
  ViewChild,
  inject
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { ChatService, IChatMessage } from '../services/chat.service';

interface IMessageSegment {
  type: 'text' | 'citation';
  content: string;
  resourceId?: string;
}

interface IDisplayMessage {
  role: 'user' | 'assistant';
  segments: IMessageSegment[];
  isTyping?: boolean;
}

@Component({
  selector: 'ss-chat-dock',
  standalone: true,
  imports: [FormsModule, MatButtonModule, MatIconModule, MatProgressSpinnerModule],
  templateUrl: './chat-dock.component.html',
  styleUrl: './chat-dock.component.scss'
})
export class ChatDockComponent implements OnChanges, OnDestroy {
  private readonly _chatService = inject(ChatService);

  @Input() public sessionId = '';
  @Output() public citationClicked = new EventEmitter<string>();

  @ViewChild('messagesList') private _messagesList?: ElementRef<HTMLDivElement>;

  public isOpen = false;
  public inputText = '';
  public isLoading = false;
  public suggestions: string[] = [];
  public messages: IDisplayMessage[] = [];
  public hasError = '';

  private _rawMessages: IChatMessage[] = [];
  private _typingInterval?: ReturnType<typeof setInterval>;

  public ngOnChanges(changes: SimpleChanges): void {
    if (changes['sessionId']?.currentValue && this.suggestions.length === 0) {
      this._loadSuggestions();
    }
  }

  public ngOnDestroy(): void {
    this._clearTyping();
  }

  public toggleOpen(): void {
    this.isOpen = !this.isOpen;

    if (this.isOpen) {
      setTimeout(() => this._scrollToBottom(), 100);
    }
  }

  public async sendSuggestion(suggestion: string): Promise<void> {
    this.inputText = suggestion;
    await this.sendMessage();
  }

  public async sendMessage(): Promise<void> {
    const text = this.inputText.trim();

    if (!text || this.isLoading) {
      return;
    }

    this.inputText = '';
    this.hasError = '';

    this._rawMessages.push({ role: 'user', content: text });
    this.messages.push({ role: 'user', segments: [{ type: 'text', content: text }] });
    this._scrollToBottom();

    this.isLoading = true;

    try {
      const response = await this._chatService.sendMessage(this.sessionId, this._rawMessages);

      this._rawMessages.push({ role: 'assistant', content: response.text });

      const displayMessage: IDisplayMessage = {
        role: 'assistant',
        segments: [],
        isTyping: true
      };
      this.messages.push(displayMessage);
      this._scrollToBottom();

      await this._typeMessage(displayMessage, response.text);
    } catch {
      this.hasError = 'Failed to get a response. Please try again.';
      this._rawMessages.pop();
      this.messages.pop();
    } finally {
      this.isLoading = false;
    }
  }

  public onCitationClick(resourceId: string): void {
    this.citationClicked.emit(resourceId);
  }

  private async _loadSuggestions(): Promise<void> {
    if (!this.sessionId) {
      return;
    }

    try {
      this.suggestions = await this._chatService.getSuggestions(this.sessionId);
    } catch {
      this.suggestions = [
        'Which resource is best for my stage?',
        'How do I apply for these programs?',
        'Are there resources specific to my county?'
      ];
    }
  }

  private _parseSegments(text: string): IMessageSegment[] {
    const segments: IMessageSegment[] = [];
    const parts = text.split(/(\[RESOURCE:[^\]]+\])/g);

    for (const part of parts) {
      const citationMatch = part.match(/^\[RESOURCE:([^\]]+)\]$/);

      if (citationMatch) {
        segments.push({ type: 'citation', content: part, resourceId: citationMatch[1] });
      } else if (part) {
        segments.push({ type: 'text', content: part });
      }
    }

    return segments;
  }

  private async _typeMessage(message: IDisplayMessage, fullText: string): Promise<void> {
    const segments = this._parseSegments(fullText);
    let charIndex = 0;
    const totalChars = fullText.length;

    return new Promise((resolve) => {
      this._typingInterval = setInterval(() => {
        charIndex += 4;

        if (charIndex >= totalChars) {
          message.segments = segments;
          message.isTyping = false;
          this._clearTyping();
          this._scrollToBottom();
          resolve();

          return;
        }

        const visibleText = fullText.substring(0, charIndex);
        message.segments = this._parseSegments(visibleText);
        this._scrollToBottom();
      }, 16);
    });
  }

  private _clearTyping(): void {
    if (this._typingInterval) {
      clearInterval(this._typingInterval);
      this._typingInterval = undefined;
    }
  }

  private _scrollToBottom(): void {
    setTimeout(() => {
      if (this._messagesList?.nativeElement) {
        this._messagesList.nativeElement.scrollTop = this._messagesList.nativeElement.scrollHeight;
      }
    }, 0);
  }
}
