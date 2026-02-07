// Simple in-memory storage for threads and messages
export interface Message {
  role: "user" | "agent";
  content: string;
  timestamp: Date;
  sender?: string;
}

export interface Thread {
  id: string;
  channel: "email" | "sms";
  to: string;
  messages: Message[];
  createdAt: Date;
  metadata: Record<string, any>;
}

export interface AvailabilityInfo {
  person: string;
  availability: string;
  channel: string;
  threadId: string;
}

export class Memory {
  private threads: Map<string, Thread> = new Map();
  private availabilities: AvailabilityInfo[] = [];

  createThread(id: string, channel: "email" | "sms", to: string): Thread {
    const thread: Thread = {
      id,
      channel,
      to,
      messages: [],
      createdAt: new Date(),
      metadata: {},
    };
    this.threads.set(id, thread);
    return thread;
  }

  getThread(threadId: string): Thread | undefined {
    return this.threads.get(threadId);
  }

  getAllThreads(): Thread[] {
    return Array.from(this.threads.values());
  }

  addMessage(threadId: string, message: Message): void {
    const thread = this.threads.get(threadId);
    if (thread) {
      thread.messages.push(message);
    }
  }

  addAvailability(info: AvailabilityInfo): void {
    this.availabilities.push(info);
  }

  getAvailabilityForPerson(person: string): AvailabilityInfo[] {
    return this.availabilities.filter((a) => a.person === person);
  }

  getAllAvailabilities(): AvailabilityInfo[] {
    return this.availabilities;
  }

  // Simple retrieval: get all availabilities for context
  retrieveRelevantContext(query: string): string {
    if (query.toLowerCase().includes("availability") || query.toLowerCase().includes("schedule")) {
      const allAvail = this.getAllAvailabilities();
      if (allAvail.length === 0) return "";

      return allAvail
        .map((a) => `${a.person} (via ${a.channel}): ${a.availability}`)
        .join("\n");
    }
    return "";
  }
}
