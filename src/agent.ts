import { Memory, Message, Thread } from "./memory";
import { EmailChannel, SMSChannel } from "./channels";
import Anthropic from "@anthropic-ai/sdk";
import * as dotenv from "dotenv";

dotenv.config();

export class Agent {
  private memory: Memory;
  private client: Anthropic;
  private channelFormatters = {
    email: EmailChannel,
    sms: SMSChannel,
  };

  constructor(memory: Memory) {
    this.memory = memory;
    this.client = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY,
    });
  }

  // Generate response using Claude
  async generateResponse(
    channel: "email" | "sms",
    userMessage: string,
    threadId: string
  ): Promise<string> {
    const thread = this.memory.getThread(threadId);
    if (!thread) return "Error: Thread not found";

    // Build context from cross-thread availabilities
    const context = this.memory.retrieveRelevantContext(userMessage);
    const conversationHistory = this.buildConversationHistory(thread);

    const systemMessage = `You are a helpful scheduling assistant. You help coordinate meetings across multiple channels (Email and SMS).

IMPORTANT INSTRUCTIONS:
1. When someone asks to schedule or coordinate a meeting, ALWAYS mention if you have gathered availability information from other conversations
2. If you find conflicting availability (e.g., one person can ONLY do Friday, another person CANNOT do Friday), point this out explicitly
3. Suggest solutions or ask about flexibility
4. Keep track of who is available when and highlight overlaps or conflicts`;

    const prompt = `${systemMessage}

Current Task: ${userMessage}

${context ? `\nKnown Availabilities from other conversations:\n${context}\n` : ""}

Conversation History:
${conversationHistory}

${channel === "email" ? `Format your response as a professional email.` : `Keep your response brief and suitable for SMS (under 160 characters when possible).`}

If you see a scheduling conflict, highlight it and ask how you should proceed.`;

    const response = await this.client.messages.create({
      model: "claude-opus-4-1-20250805",
      max_tokens: 500,
      messages: [
        {
          role: "user",
          content: prompt,
        },
      ],
    });

    const responseText =
      response.content[0].type === "text" ? response.content[0].text : "";

    // For email, add subject line
    if (channel === "email") {
      return this.formatEmailResponse(userMessage, responseText);
    } else {
      return this.formatSMSResponse(responseText);
    }
  }

  private buildConversationHistory(thread: Thread): string {
    return thread.messages
      .slice(-4) // Show last 4 messages for context
      .map((m) => {
        const sender = m.role === "user" ? (m.sender || "User") : "Agent";
        return `${sender}: ${m.content}`;
      })
      .join("\n");
  }

  private formatEmailResponse(userMessage: string, response: string): string {
    // If response already has "Subject:", don't add another one
    if (response.includes("Subject:")) {
      return response;
    }

    // Extract or generate subject
    let subject = "Response";
    if (
      userMessage.toLowerCase().includes("availability") ||
      userMessage.toLowerCase().includes("schedule") ||
      userMessage.toLowerCase().includes("meet")
    ) {
      subject = "Meeting Coordination";
    } else if (userMessage.toLowerCase().includes("confirm")) {
      subject = "Confirmation";
    }

    return `Subject: ${subject}\n\n${response}`;
  }

  private formatSMSResponse(response: string): string {
    // Keep under 160 chars for SMS
    if (response.length > 160) {
      return response.substring(0, 157) + "...";
    }
    return response;
  }

  // Extract availability from incoming message using Claude
  async extractAvailabilityFromMessage(
    content: string,
    channel: "email" | "sms"
  ): Promise<string | null> {
    // First try simple pattern matching
    const simpleExtraction =
      channel === "email"
        ? EmailChannel.extractAvailability(content)
        : SMSChannel.extractAvailability(content);

    if (simpleExtraction) {
      return simpleExtraction;
    }

    // If no simple match, use Claude to extract
    try {
      const response = await this.client.messages.create({
        model: "claude-opus-4-1-20250805",
        max_tokens: 200,
        messages: [
          {
            role: "user",
            content: `Extract availability information from this message. Only return the availability time/day information, nothing else. If no availability is mentioned, respond with "NONE".

Message: ${content}`,
          },
        ],
      });

      const result =
        response.content[0].type === "text" ? response.content[0].text : "";
      return result === "NONE" ? null : result;
    } catch (error) {
      console.error("Error extracting availability:", error);
      return simpleExtraction;
    }
  }

  // Simple conflict detection
  detectConflicts(
    availabilities: Array<{ person: string; availability: string }>
  ): boolean {
    if (availabilities.length < 2) return false;

    // Check for "Friday" in one person and "Friday" NOT in another
    const hasOnlyFriday = availabilities.some(
      (a) =>
        a.availability.toLowerCase().includes("friday") &&
        (a.availability.toLowerCase().includes("only") ||
          a.availability.toLowerCase().includes("can only"))
    );

    const hasFridayNotAvailable = availabilities.some(
      (a) =>
        (a.availability.toLowerCase().includes("conference friday") ||
          a.availability.toLowerCase().includes("not friday")) &&
        !a.availability.toLowerCase().includes("all day friday")
    );

    return hasOnlyFriday && hasFridayNotAvailable;
  }
}
