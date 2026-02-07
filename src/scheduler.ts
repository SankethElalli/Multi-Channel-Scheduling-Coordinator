import { Memory, Message, AvailabilityInfo } from "./memory";
import { Agent } from "./agent";
import * as fs from "fs";
import * as path from "path";

const DATA_FILE = "./threads.json";

interface StoredData {
  threads: any[];
  availabilities: AvailabilityInfo[];
}

export class Scheduler {
  private memory: Memory;
  private agent: Agent;

  constructor() {
    this.memory = new Memory();
    this.agent = new Agent(this.memory);
    this.loadData();
  }

  // Save data to persistent storage
  private saveData(): void {
    const threads = this.memory.getAllThreads();
    const availabilities = this.memory.getAllAvailabilities();

    const data: StoredData = {
      threads: threads.map((t) => ({
        ...t,
        messages: t.messages.map((m) => ({
          ...m,
          timestamp: m.timestamp.toISOString(),
        })),
        createdAt: t.createdAt.toISOString(),
      })),
      availabilities,
    };

    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
  }

  // Load data from persistent storage
  private loadData(): void {
    if (!fs.existsSync(DATA_FILE)) return;

    try {
      const data = JSON.parse(fs.readFileSync(DATA_FILE, "utf-8")) as StoredData;

      // Restore threads and messages
      data.threads.forEach((threadData) => {
        const thread = this.memory.createThread(threadData.id, threadData.channel, threadData.to);

        threadData.messages.forEach((msg: any) => {
          this.memory.addMessage(thread.id, {
            ...msg,
            timestamp: new Date(msg.timestamp),
          });
        });
      });

      // Restore availabilities
      data.availabilities.forEach((avail) => {
        this.memory.addAvailability(avail);
      });
    } catch (error) {
      console.error("Error loading data:", error);
    }
  }

  // Start a new outbound thread
  async startThread(
    channel: "email" | "sms",
    to: string,
    userMessage: string
  ): Promise<string> {
    const threadId = `thread_${Date.now()}`;
    this.memory.createThread(threadId, channel, to);

    // Add user message
    const userMsg: Message = {
      role: "user",
      content: userMessage,
      timestamp: new Date(),
    };
    this.memory.addMessage(threadId, userMsg);

    // Generate agent response using Claude
    const agentResponse = await this.agent.generateResponse(
      channel,
      userMessage,
      threadId
    );

    const agentMsg: Message = {
      role: "agent",
      content: agentResponse,
      timestamp: new Date(),
    };
    this.memory.addMessage(threadId, agentMsg);

    this.saveData();
    return threadId;
  }

  async continueThread(
    threadId: string,
    fromPerson: string,
    message: string
  ): Promise<void> {
    const thread = this.memory.getThread(threadId);
    if (!thread) {
      console.error("Thread not found");
      return;
    }

    // Add incoming message
    const userMsg: Message = {
      role: "user",
      content: message,
      sender: fromPerson,
      timestamp: new Date(),
    };
    this.memory.addMessage(threadId, userMsg);

    // Extract and store availability if present
    const availability = await this.agent.extractAvailabilityFromMessage(
      message,
      thread.channel
    );
    if (availability) {
      const personName = fromPerson.includes("@")
        ? fromPerson.split("@")[0]
        : fromPerson;
      this.memory.addAvailability({
        person: personName,
        availability,
        channel: thread.channel,
        threadId,
      });
    }

    // Generate agent response using Claude
    const agentResponse = await this.agent.generateResponse(
      thread.channel,
      message,
      threadId
    );

    const agentMsg: Message = {
      role: "agent",
      content: agentResponse,
      timestamp: new Date(),
    };
    this.memory.addMessage(threadId, agentMsg);

    this.saveData();
  }

  // Get thread details for display
  getThreadInfo(threadId: string): string {
    const thread = this.memory.getThread(threadId);
    if (!thread) return "Thread not found";

    let output = `\nOK\nChannel: ${thread.channel}\nTo: ${thread.to}\nThread ID: ${threadId}\n`;

    // Show last message (agent response)
    if (thread.messages.length > 0) {
      const lastMsg = thread.messages[thread.messages.length - 1];
      output += `\nMessage:\n${lastMsg.content}`;
    }

    return output;
  }

  // Get all threads (for debugging)
  getAllThreadsInfo(): string {
    const threads = this.memory.getAllThreads();
    if (threads.length === 0) return "No threads found";

    return threads.map((t) => `${t.id}: ${t.channel} to ${t.to} (${t.messages.length} messages)`).join("\n");
  }
}
