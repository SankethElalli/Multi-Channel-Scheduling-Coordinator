export const EmailChannel = {
  name: "email",
  format: (content: string, subject: string = "Meeting Inquiry") => {
    return `Subject: ${subject}\n\n${content}`;
  },
  extractAvailability: (content: string): string | null => {
    // Simple extraction: look for keywords and grab the sentence
    const lowerContent = content.toLowerCase();
    
    // If contains any availability keywords, return the whole message as availability
    if (
      lowerContent.includes("available") ||
      lowerContent.includes("free") ||
      lowerContent.includes("monday") ||
      lowerContent.includes("tuesday") ||
      lowerContent.includes("wednesday") ||
      lowerContent.includes("thursday") ||
      lowerContent.includes("friday") ||
      lowerContent.includes("saturday") ||
      lowerContent.includes("sunday")
    ) {
      // Return sentence that contains availability info
      const sentences = content.split(/[.!?]/);
      for (const sentence of sentences) {
        if (
          sentence.toLowerCase().includes("available") ||
          sentence.toLowerCase().includes("free") ||
          sentence.toLowerCase().includes("monday") ||
          sentence.toLowerCase().includes("tuesday") ||
          sentence.toLowerCase().includes("wednesday") ||
          sentence.toLowerCase().includes("thursday") ||
          sentence.toLowerCase().includes("friday")
        ) {
          return sentence.trim();
        }
      }
      return content.trim();
    }
    return null;
  },
};

export const SMSChannel = {
  name: "sms",
  format: (content: string) => {
    // SMS: keep it short, max 160 chars ideally
    return content.substring(0, 160);
  },
  extractAvailability: (content: string): string | null => {
    // Same extraction as email for simplicity
    const lowerContent = content.toLowerCase();
    
    if (
      lowerContent.includes("available") ||
      lowerContent.includes("free") ||
      lowerContent.includes("monday") ||
      lowerContent.includes("tuesday") ||
      lowerContent.includes("wednesday") ||
      lowerContent.includes("thursday") ||
      lowerContent.includes("friday") ||
      lowerContent.includes("saturday") ||
      lowerContent.includes("sunday")
    ) {
      const sentences = content.split(/[.!?]/);
      for (const sentence of sentences) {
        if (
          sentence.toLowerCase().includes("available") ||
          sentence.toLowerCase().includes("free") ||
          sentence.toLowerCase().includes("monday") ||
          sentence.toLowerCase().includes("tuesday") ||
          sentence.toLowerCase().includes("wednesday") ||
          sentence.toLowerCase().includes("thursday") ||
          sentence.toLowerCase().includes("friday")
        ) {
          return sentence.trim();
        }
      }
      return content.trim();
    }
    return null;
  },
};
