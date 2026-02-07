# Multi-Channel Scheduling Coordinator

A TypeScript-based AI scheduling assistant that handles conversations across Email and SMS channels with cross-thread context retrieval, powered by Claude (Anthropic).

## Setup

```bash
# Install dependencies
npm install

# Build the project
npm run build
```

## Configuration

The project requires an Anthropic API key stored in a `.env` file:

```env
ANTHROPIC_API_KEY=your_key_here
```

The API key is loaded from the environment and is **never hardcoded** in the source code.

## Usage

### Start a new outbound thread (Email)
```bash
npx tsx src/index.ts --channel email --to bob@example.com "Ask Bob for his availability next week"
```

### Continue an existing thread
```bash
npx tsx src/index.ts --thread thread_1707298800000 --from bob@example.com "I'm free Monday 2-4pm and Wednesday all day"
```

### Start a new SMS thread
```bash
npx tsx src/index.ts --channel sms --to sarah@example.com "Ask Sarah when she can meet with Bob"
```

### List all threads
```bash
npx tsx src/index.ts --list
```

## Architecture

- **Memory**: Stores threads, messages, and availability information with persistence
- **Channels**: Email and SMS handlers with format-specific logic
- **Agent**: Uses Claude AI to generate dynamic, context-aware responses
- **Scheduler**: Orchestrates thread management and Claude integration

## Key Features

**Multi-channel support** (Email & SMS)  
**Cross-thread context retrieval** — Information from Thread A accessible in Thread C  
**Cross-channel context** — Email availability → SMS queries  
**Claude-powered responses** — Natural, dynamic scheduling coordination  
**Conflict detection** — Identifies and surfaces scheduling conflicts  
**Persistent storage** — Threads resume after restarts  
**No hardcoded values** — All configuration via environment variables  

## How It Works

1. **User initiates a thread** via Email or SMS
2. **Claude generates a dynamic, channel-appropriate response**
3. **Participant replies** with availability or information
4. **Claude extracts and stores availability** from the message
5. **When scheduling needed**, Claude retrieves context from ALL previous threads automatically
6. **Intelligent synthesis** — Claude identifies overlaps, conflicts, and suggests optimal times

## Example: Scenario 1 - Cross-Thread Availability Aggregation

```
Thread 1: Email to Bob
  User: "Ask Bob for his availability next week"
  Bob: "I'm available Monday 2-4pm and Wednesday all day"
  → Stored: bob → "Monday 2-4pm, Wednesday all day"

Thread 2: SMS to Sarah  
  User: "Ask Sarah when she can meet with Bob"
  Sarah: "Tuesday afternoon or Wednesday anytime"
  → Stored: sarah → "Tuesday afternoon, Wednesday anytime"

Thread 3: Email to Manager
  User: "Schedule meeting for Bob and Sarah"
  → Claude retrieves BOTH availabilities automatically
  → Identifies overlap: Wednesday
  → Generates professional response with recommendations
```

## Technologies

- **TypeScript** - Type-safe scheduling logic
- **Anthropic Claude** - AI-powered response generation and context understanding
- **Node.js** - Runtime environment
- **Persistent JSON** - Thread and availability storage

