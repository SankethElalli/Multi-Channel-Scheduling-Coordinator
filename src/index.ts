import { Scheduler } from "./scheduler";

const scheduler = new Scheduler();

function parseArgs(): Record<string, string> {
  const args: Record<string, string> = {};
  const argv = process.argv.slice(2);

  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith("--")) {
      const key = argv[i].substring(2);
      const value = argv[i + 1]?.startsWith("--") ? "true" : argv[i + 1];
      args[key] = value || "true";
      if (!argv[i + 1]?.startsWith("--")) i++;
    }
  }

  return args;
}

async function main() {
  const args = parseArgs();

  let message = "";
  for (let i = process.argv.length - 1; i >= 2; i--) {
    if (!process.argv[i].startsWith("--")) {
      message = process.argv[i];
      break;
    }
  }

  try {
    if (args.thread) {
      // Continue existing thread
      const threadId = args.thread;
      const from = args.from || "unknown";
      await scheduler.continueThread(threadId, from, message);
      console.log("OK. Message received and stored.");
    } else if (args.channel && args.to) {

      const channel = args.channel as "email" | "sms";
      const to = args.to;
      const threadId = await scheduler.startThread(channel, to, message);
      const info = scheduler.getThreadInfo(threadId);
      console.log(info);
    } else if (args.list) {

      console.log(scheduler.getAllThreadsInfo());
    } else {
      console.log(`Usage:
  npx tsx src/index.ts --channel <email|sms> --to <recipient> "<message>"
  npx tsx src/index.ts --thread <threadId> --from <sender> "<message>"
  npx tsx src/index.ts --list
    `);
    }
  } catch (error) {
    console.error("Error:", error instanceof Error ? error.message : error);
    process.exit(1);
  }
}

main();
